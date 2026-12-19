import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { InMemoryTransactionRepository } from './in-memory.transaction.repository';
import { createTestApp } from './test-app';

describe('Transactions (HTTP, in-memory persistence)', () => {
  let app: INestApplication;
  let repo: InMemoryTransactionRepository;
  let alice: { token: string; id: string };
  let bob: { token: string; id: string };
  let aliceAccountId: string;
  let bobAccountId: string;
  let expenseCategoryId: string;
  let incomeCategoryId: string;
  const http = () => request(app.getHttpServer());
  const as = (user: { token: string }) => ({ Authorization: `Bearer ${user.token}` });

  async function signUp(email: string) {
    const res = await http().post('/api/v1/auth/register')
      .send({ fullName: 'Test User', email, password: 'Passw0rd123' }).expect(201);
    return { token: res.body.accessToken as string, id: res.body.user.id as string };
  }

  const create = (user: { token: string }, patch: object = {}) =>
    http().post('/api/v1/transactions').set(as(user)).send({
      transactionType: 'Expense', accountId: aliceAccountId, categoryId: expenseCategoryId,
      amount: '12.50', currencyCode: 'BDT', transactionDate: '2026-06-12T12:00:00.000Z',
      description: 'Coffee shop', referenceNumber: 'COFFEE-1', ...patch,
    });

  beforeEach(async () => {
    ({ app, transactions: repo } = await createTestApp());
    alice = await signUp('alice@example.com');
    bob = await signUp('bob@example.com');
    const aliceAccount = await http().post('/api/v1/accounts').set(as(alice))
      .send({ accountName: 'Alice cash', accountType: 'Cash' }).expect(201);
    const bobAccount = await http().post('/api/v1/accounts').set(as(bob))
      .send({ accountName: 'Bob cash', accountType: 'Cash' }).expect(201);
    aliceAccountId = aliceAccount.body.id;
    bobAccountId = bobAccount.body.id;
    const categories = await http().get('/api/v1/categories').set(as(alice)).expect(200);
    expenseCategoryId = categories.body.find((item: { type: string }) => item.type === 'Expense').id;
    incomeCategoryId = categories.body.find((item: { type: string }) => item.type === 'Income').id;
  });

  afterEach(() => app.close());

  it('requires authentication for core endpoints', async () => {
    await http().get('/api/v1/transactions').expect(401);
    await http().post('/api/v1/transactions').send({}).expect(401);
  });

  describe('create, get, list and filters', () => {
    it('creates and returns a transaction with its owner identifier', async () => {
      const { body } = await create(alice).expect(201);
      expect(body).toMatchObject({
        transactionType: 'Expense', accountId: aliceAccountId, categoryId: expenseCategoryId,
        amount: '12.5000', currencyCode: 'BDT', description: 'Coffee shop',
        status: 'Posted', rowVersion: 1,
      });
      expect(body.userId).toBe(alice.id);
      const fetched = await http().get(`/api/v1/transactions/${body.id}`).set(as(alice)).expect(200);
      expect(fetched.body).toMatchObject({ id: body.id, description: 'Coffee shop', ledgerEntries: [] });
    });

    it('lists with type, account, category, search, date and pagination filters', async () => {
      const expense = await create(alice).expect(201);
      await create(alice, {
        transactionType: 'Income', accountId: aliceAccountId, categoryId: incomeCategoryId,
        description: 'Monthly salary', transactionDate: '2026-06-10T12:00:00.000Z',
      }).expect(201);
      await create(alice, { description: 'Later groceries', transactionDate: '2026-06-15T12:00:00.000Z' }).expect(201);

      const list = await http().get('/api/v1/transactions?transactionType=Expense&accountId=' + aliceAccountId + '&categoryId=' + expenseCategoryId + '&search=coffee&from=2026-06-12&to=2026-06-12&page=1&pageSize=1').set(as(alice)).expect(200);
      expect(list.body).toMatchObject({ page: 1, pageSize: 1, total: 1 });
      expect(list.body.items.map((item: { id: string }) => item.id)).toEqual([expense.body.id]);
      await http().get('/api/v1/transactions?transactionType=invalid').set(as(alice)).expect(400);
      await http().get('/api/v1/transactions?page=0').set(as(alice)).expect(400);
    });
  });

  describe('validation', () => {
    it.each([
      ['invalid transaction type', { transactionType: 'Refund' }],
      ['malformed account id', { accountId: 'nope' }],
      ['malformed amount', { amount: 'not-money' }],
      ['too many decimal places', { amount: '1.12345' }],
      ['invalid currency format', { currencyCode: 'bdt' }],
      ['invalid transaction date', { transactionDate: 'yesterday' }],
      ['unexpected owner field', { userId: '1' }],
    ])('rejects %s', async (_label, patch) => {
      const response = await create(alice, patch).expect(400);
      expect(response.body.errors?.length).toBeGreaterThan(0);
    });

    it('rejects business-invalid categories and accounts', async () => {
      await create(alice, { accountId: bobAccountId }).expect(400);
      await create(alice, { transactionType: 'Income', categoryId: expenseCategoryId }).expect(400);
      await create(alice, { transactionType: 'Transfer', categoryId: undefined }).expect(400);
    });
  });

  describe('update and void', () => {
    it('updates by replacing the prior record and rejects editing the voided original', async () => {
      const { body: original } = await create(alice).expect(201);
      const replacement = await http().patch(`/api/v1/transactions/${original.id}`).set(as(alice)).send({
        transactionType: 'Expense', accountId: aliceAccountId, categoryId: expenseCategoryId,
        amount: '20.00', currencyCode: 'BDT', transactionDate: '2026-06-12T12:00:00.000Z',
        description: 'Updated coffee', rowVersion: 1,
      }).expect(200);
      expect(replacement.body).toMatchObject({ description: 'Updated coffee', amount: '20.0000', supersedesTransactionId: original.id });
      expect((await http().get(`/api/v1/transactions/${original.id}`).set(as(alice)).expect(200)).body.status).toBe('Voided');
      await http().patch(`/api/v1/transactions/${original.id}`).set(as(alice)).send({
        transactionType: 'Expense', accountId: aliceAccountId, categoryId: expenseCategoryId,
        amount: '21.00', currencyCode: 'BDT', transactionDate: '2026-06-12T12:00:00.000Z', rowVersion: 1,
      }).expect(409);
    });

    it('voids idempotently and excludes voided transactions only by status, not removal', async () => {
      const { body } = await create(alice).expect(201);
      const url = `/api/v1/transactions/${body.id}`;
      await http().post(`${url}/void`).set(as(alice)).expect(200).expect(({ body: result }) => expect(result.status).toBe('Voided'));
      await http().post(`${url}/void`).set(as(alice)).expect(200);
      expect((await http().get(url).set(as(alice)).expect(200)).body.status).toBe('Voided');
      expect((await http().get('/api/v1/transactions').set(as(alice)).expect(200).then((r) => r.body.items)).map((item: { id: string }) => item.id)).toContain(body.id);
    });
  });

  describe('cross-user isolation', () => {
    it("does not reveal or permit mutation of another user's transaction", async () => {
      const { body } = await create(alice).expect(201);
      const url = `/api/v1/transactions/${body.id}`;
      await http().get(url).set(as(bob)).expect(404);
      await http().patch(url).set(as(bob)).send({
        transactionType: 'Expense', accountId: bobAccountId, categoryId: expenseCategoryId,
        amount: '9', currencyCode: 'BDT', transactionDate: '2026-06-12T12:00:00.000Z', rowVersion: 1,
      }).expect(404);
      await http().post(`${url}/void`).set(as(bob)).expect(404);
      const bobList = await http().get('/api/v1/transactions').set(as(bob)).expect(200);
      expect(bobList.body.items).toEqual([]);
      expect((await http().get(url).set(as(alice)).expect(200)).body.status).toBe('Posted');
    });

    it('rejects malformed transaction ids', async () => {
      await http().get('/api/v1/transactions/not-an-id').set(as(alice)).expect(400);
    });
  });
});
