import { randomUUID } from 'crypto';
import { Client, createMongoApp, MONGO_URI, MongoApp } from './mongo-app';

const suite = MONGO_URI ? describe : describe.skip;

suite('Reports and goals (MongoDB)', () => {
  let app: MongoApp;
  let alice: Client;
  let bob: Client;

  beforeAll(async () => {
    app = await createMongoApp();
    alice = await app.signUp();
    bob = await app.signUp();
  }, 60000);
  afterAll(() => app?.close());

  it('persists idempotent concurrent contributions for the owner only', async () => {
    const { body } = await alice
      .post('/planning/goals', {
        name: 'Emergency fund',
        currency: 'USD',
        target: '100',
      })
      .expect(201);
    const path = '/planning/goals/' + body.id + '/contributions';
    const first = { id: randomUUID(), amount: '0.1001' };
    const second = { id: randomUUID(), amount: '0.2002' };
    await bob.post(path, first).expect(404);
    await Promise.all([
      alice.post(path, first).expect(201),
      alice.post(path, second).expect(201),
      alice.post(path, first).expect(201),
    ]);
    const goals = (await alice.get('/planning/goals').expect(200)).body as {
      id: string;
      saved: string;
      contributions: unknown[];
    }[];
    const goal = goals.find((g) => g.id === body.id);
    expect(goal?.saved).toBe('0.3003');
    expect(goal?.contributions).toHaveLength(2);
    await alice.post(path, { ...first, amount: '1' }).expect(409);
  });

  it('reconciles reports after a transaction is voided', async () => {
    const account = (
      await alice
        .post('/accounts', {
          accountName: 'Report wallet',
          accountType: 'Cash',
          currencyCode: 'USD',
        })
        .expect(201)
    ).body;
    const categories = (await alice.get('/categories').expect(200)).body as {
      id: string;
      type: string;
    }[];
    const category = categories.find((c) => c.type === 'Expense')!;
    const tx = (
      await alice
        .post('/transactions', {
          transactionType: 'Expense',
          accountId: account.id,
          categoryId: category.id,
          amount: '12.3456',
          currencyCode: 'USD',
          transactionDate: '2026-02-28T23:59:59Z',
        })
        .expect(201)
    ).body;
    const query = '/reports?from=2026-02-01&to=2026-02-28&period=month';
    const report = (await alice.get(query).expect(200)).body;
    expect(report.rows).toMatchObject([{ currency: 'USD', expense: '12.3456' }]);
    expect((await bob.get(query).expect(200)).body.rows).toEqual([]);
    await alice.post('/transactions/' + tx.id + '/void').expect(200);
    expect((await alice.get(query).expect(200)).body.rows).toEqual([]);
  });
});
