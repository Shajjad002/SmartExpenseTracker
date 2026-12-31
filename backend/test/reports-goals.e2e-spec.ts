import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'crypto';
import request from 'supertest';
import type { TransactionEntity } from '../src/transactions/transaction.entity';
import { createTestApp } from './test-app';

describe('Reports and savings goals (HTTP acceptance)', () => {
  let app: INestApplication;
  let fixtures: Awaited<ReturnType<typeof createTestApp>>;
  let alice: { id: string; token: string };
  let bob: { id: string; token: string };
  const http = () => request(app.getHttpServer());
  const auth = (user: { token: string }) => ({ Authorization: 'Bearer ' + user.token });

  async function register(email: string) {
    const { body } = await http()
      .post('/api/v1/auth/register')
      .send({ fullName: 'Test User', email, password: 'Passw0rd123' })
      .expect(201);
    return { id: body.user.id as string, token: body.accessToken as string };
  }

  beforeAll(async () => {
    fixtures = await createTestApp();
    app = fixtures.app;
    alice = await register('alice@example.com');
    bob = await register('bob@example.com');
  });
  afterAll(async () => app.close());

  it('protects report and goal routes', async () => {
    await http().get('/api/v1/reports?from=2026-02-01&to=2026-02-28&period=day').expect(401);
    await http().get('/api/v1/planning/goals').expect(401);
  });

  it('reconciles inclusive dates, currencies and CSV without exposing another user', async () => {
    const tx = (
      userId: string,
      amount: string,
      currencyCode: string,
      transactionType: string,
      status = 'Posted',
      date = '2026-02-28T23:59:59.999Z',
    ) =>
      ({
        userId,
        amount,
        currencyCode,
        transactionType,
        status,
        transactionDate: new Date(date),
        categoryId: null,
        isDeleted: false,
      }) as TransactionEntity;
    fixtures.reportTransactions.push(
      tx(alice.id, '0.1001', 'USD', 'Expense'),
      tx(alice.id, '0.2002', 'USD', 'Expense'),
      tx(alice.id, '10', 'USD', 'Income'),
      tx(alice.id, '5', 'BDT', 'Expense'),
      tx(alice.id, '999', 'USD', 'Transfer'),
      tx(alice.id, '999', 'USD', 'Expense', 'Voided'),
      tx(alice.id, '999', 'USD', 'Expense', 'Posted', '2026-03-01T00:00:00Z'),
      tx(bob.id, '999', 'USD', 'Expense'),
    );
    const query = '?from=2026-02-01&to=2026-02-28&period=month';
    const report = await http()
      .get('/api/v1/reports' + query)
      .set(auth(alice))
      .expect(200);
    expect(report.body.rows).toMatchObject([
      { period: '2026-02', currency: 'BDT', expense: '5.0000' },
      { period: '2026-02', currency: 'USD', income: '10.0000', expense: '0.3003', net: '9.6997' },
    ]);
    const csv = await http()
      .get('/api/v1/reports/export' + query)
      .set(auth(alice))
      .expect(200);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.headers['content-disposition']).toContain('attachment');
    expect(csv.text).toContain('0.3003');
    expect(csv.text).not.toContain('999');
  });

  it('rejects invalid report dates and unsupported periods', async () => {
    for (const query of [
      'from=2026-02-30&to=2026-03-01&period=day',
      'from=2026-03-01&to=2026-02-01&period=month',
      'from=2026-01-01&to=2026-02-01&period=week',
    ])
      await http()
        .get('/api/v1/reports?' + query)
        .set(auth(alice))
        .expect(400);
  });

  it('tracks contributions once, rejects conflicting retries and isolates goals', async () => {
    const { body: goal } = await http()
      .post('/api/v1/planning/goals')
      .set(auth(alice))
      .send({ name: 'Emergency fund', currency: 'USD', target: '100' })
      .expect(201);
    const path = '/api/v1/planning/goals/' + goal.id + '/contributions';
    const entry = { id: randomUUID(), amount: '12.3456' };
    await http().post(path).set(auth(bob)).send(entry).expect(404);
    const first = await http().post(path).set(auth(alice)).send(entry).expect(201);
    expect(first.body.saved).toBe('12.3456');
    const retry = await http().post(path).set(auth(alice)).send(entry).expect(201);
    expect(retry.body.contributions).toHaveLength(1);
    expect(retry.body.saved).toBe('12.3456');
    await http()
      .post(path)
      .set(auth(alice))
      .send({ ...entry, amount: '1' })
      .expect(409);
    await http().post(path).set(auth(alice)).send({ id: randomUUID(), amount: '0' }).expect(400);
    await http()
      .patch('/api/v1/planning/goals/' + goal.id)
      .set(auth(alice))
      .send({ saved: '100' })
      .expect(400);
    const others = await http().get('/api/v1/planning/goals').set(auth(bob)).expect(200);
    expect(others.body).toEqual([]);
  });
});
