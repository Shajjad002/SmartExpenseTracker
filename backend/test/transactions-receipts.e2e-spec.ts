import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { InMemoryReceiptTransactionRepository } from './in-memory.receipt-transaction.repository';
import { createReceiptTestApp } from './receipt-test-app';

describe('Transaction receipts (HTTP, filesystem persistence)', () => {
  let app: INestApplication;
  let repo: InMemoryReceiptTransactionRepository;
  let storageDir: string;
  let cleanup: () => Promise<void>;
  let alice: { token: string; id: string };
  let bob: { token: string; id: string };
  let transactionId: string;
  const http = () => request(app.getHttpServer());
  const as = (user: { token: string }) => ({ Authorization: `Bearer ${user.token}` });
  const pdf = (body = 'receipt one') => Buffer.from(`%PDF-1.7\n${body}`);

  async function signUp(email: string) {
    const res = await http()
      .post('/api/v1/auth/register')
      .send({ fullName: 'Test User', email, password: 'Passw0rd123' })
      .expect(201);
    return { token: res.body.accessToken as string, id: res.body.user.id as string };
  }

  const upload = (user: { token: string }, filename: string, content = pdf()) =>
    http()
      .post(`/api/v1/transactions/${transactionId}/receipt`)
      .set(as(user))
      .attach('file', content, { filename, contentType: 'application/pdf' });

  beforeEach(async () => {
    ({ app, transactions: repo, storageDir, cleanup } = await createReceiptTestApp());
    alice = await signUp('alice@example.com');
    bob = await signUp('bob@example.com');
    transactionId = repo.seed(alice.id).id;
  });

  afterEach(async () => cleanup());

  it('rejects unauthenticated receipt uploads and downloads', async () => {
    await http().post(`/api/v1/transactions/${transactionId}/receipt`).expect(401);
    await http().get(`/api/v1/transactions/${transactionId}/receipt`).expect(401);
  });

  it('uploads and downloads the receipt with persisted bytes and safe response metadata', async () => {
    const body = pdf('durable receipt bytes');
    const uploaded = await upload(alice, 'invoice one.pdf', body).expect(201);
    expect(uploaded.body).toMatchObject({
      transactionId,
      fileName: 'invoice one.pdf',
      contentType: 'application/pdf',
    });

    const metadata = repo.rows.get(transactionId)!;
    expect(metadata.receiptStorageKey).toMatch(/^[a-f\d-]{36}\.pdf$/i);
    expect(await readdir(storageDir)).toEqual([metadata.receiptStorageKey]);

    const downloaded = await http()
      .get(`/api/v1/transactions/${transactionId}/receipt`)
      .set(as(alice))
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200)
      .expect('Content-Type', 'application/pdf');
    expect(downloaded.headers['content-disposition']).toContain(
      "attachment; filename*=UTF-8''invoice%20one.pdf",
    );
    expect(downloaded.body).toEqual(body);

    const downloadedAgain = await http()
      .get(`/api/v1/transactions/${transactionId}/receipt`)
      .set(as(alice))
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(downloadedAgain.body).toEqual(body);
  });

  it('isolates upload and download across transaction owners', async () => {
    await upload(bob, 'intruder.pdf').expect(404);
    expect(await readdir(storageDir)).toEqual([]);
    await upload(alice, 'owner.pdf').expect(201);
    await http().get(`/api/v1/transactions/${transactionId}/receipt`).set(as(bob)).expect(404);
    expect(await readdir(storageDir)).toHaveLength(1);
    await http().get(`/api/v1/transactions/${transactionId}/receipt`).set(as(alice)).expect(200);
  });

  it('rejects unsupported and missing files without changing stored receipt data', async () => {
    await http()
      .post(`/api/v1/transactions/${transactionId}/receipt`)
      .set(as(alice))
      .attach('file', Buffer.from('not a supported receipt'), {
        filename: 'receipt.txt',
        contentType: 'text/plain',
      })
      .expect(400);
    await http().post(`/api/v1/transactions/${transactionId}/receipt`).set(as(alice)).expect(400);
    expect(repo.rows.get(transactionId)?.receiptStorageKey).toBeNull();
    expect(await readdir(storageDir)).toEqual([]);

    await upload(alice, 'valid.pdf').expect(201);
    const previous = repo.rows.get(transactionId)!.receiptStorageKey;
    await http()
      .post(`/api/v1/transactions/${transactionId}/receipt`)
      .set(as(alice))
      .attach('file', Buffer.alloc(5 * 1024 * 1024 + 1, 1), {
        filename: 'oversized.pdf',
        contentType: 'application/pdf',
      })
      .expect(413);
    expect(repo.rows.get(transactionId)?.receiptStorageKey).toBe(previous);
    expect(await readdir(storageDir)).toEqual([previous]);
  });

  it('returns not found for absent metadata and missing files on disk', async () => {
    await http().get(`/api/v1/transactions/${transactionId}/receipt`).set(as(alice)).expect(404);

    await upload(alice, 'will-disappear.pdf').expect(201);
    const key = repo.rows.get(transactionId)!.receiptStorageKey!;
    await rm(join(storageDir, key));
    await http().get(`/api/v1/transactions/${transactionId}/receipt`).set(as(alice)).expect(404);
  });

  it('replaces an existing receipt and removes the previous stored file', async () => {
    await upload(alice, 'first.pdf', pdf('first')).expect(201);
    const firstKey = repo.rows.get(transactionId)!.receiptStorageKey!;
    await upload(alice, 'second.pdf', pdf('second')).expect(201);
    const secondKey = repo.rows.get(transactionId)!.receiptStorageKey!;

    expect(secondKey).not.toBe(firstKey);
    expect(await readdir(storageDir)).toEqual([secondKey]);
    expect(repo.rows.get(transactionId)?.receiptFileName).toBe('second.pdf');
    const downloaded = await http()
      .get(`/api/v1/transactions/${transactionId}/receipt`)
      .set(as(alice))
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(downloaded.body).toEqual(pdf('second'));
  });
});
