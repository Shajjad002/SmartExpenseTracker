import { Client, createMongoApp, MONGO_URI, MongoApp } from './mongo-app';

const suite = MONGO_URI ? describe : describe.skip;

suite('Transactions (MongoDB)', () => {
  let app: MongoApp;
  let user: Client;
  let cash: string;
  let bank: string;
  let usd: string;
  let income: string;
  let expense: string;

  const account = async (name: string, currencyCode = 'BDT', openingBalance = '1000') =>
    (
      await user
        .post('/accounts', { accountName: name, accountType: 'Bank', currencyCode, openingBalance })
        .expect(201)
    ).body.id as string;
  const balance = async (id: string) =>
    (await user.get(`/accounts/${id}`).expect(200)).body.currentBalance as string;
  const tx = (over: object = {}) => ({
    transactionType: 'Expense',
    accountId: cash,
    categoryId: expense,
    amount: '100',
    currencyCode: 'BDT',
    transactionDate: '2026-12-01T10:00:00Z',
    ...over,
  });
  const transfer = (over: object = {}) =>
    tx({
      transactionType: 'Transfer',
      categoryId: undefined,
      destinationAccountId: bank,
      ...over,
    });
  const count = async () => (await user.get('/transactions').expect(200)).body.total as number;

  beforeAll(async () => {
    app = await createMongoApp();
  }, 60_000);
  afterAll(() => app?.close());

  beforeEach(async () => {
    user = await app.signUp();
    cash = await account('Cash');
    bank = await account('Bank');
    usd = await account('Dollars', 'USD', '0');
    const categories = (await user.get('/categories').expect(200)).body as {
      id: string;
      type: string;
    }[];
    income = categories.find((c) => c.type === 'Income')!.id;
    expense = categories.find((c) => c.type === 'Expense')!.id;
  });

  it('posts income, expense and transfer to the right balances', async () => {
    await user
      .post('/transactions', tx({ transactionType: 'Income', categoryId: income, amount: '50.5' }))
      .expect(201);
    await user.post('/transactions', tx({ amount: '0.0001' })).expect(201);
    await user.post('/transactions', transfer({ amount: '200' })).expect(201);
    expect(await balance(cash)).toBe('850.4999');
    expect(await balance(bank)).toBe('1200.0000');
    const list = (await user.get('/accounts').expect(200)).body as {
      id: string;
      currentBalance: string;
    }[];
    expect(list.find((a) => a.id === cash)!.currentBalance).toBe('850.4999');
    expect(list.find((a) => a.id === usd)!.currentBalance).toBe('0.0000');
  });

  it('sums large amounts without losing precision', async () => {
    const big = tx({
      transactionType: 'Income',
      categoryId: income,
      amount: '99999999999999.9999',
    });
    await user.post('/transactions', big).expect(201);
    await user.post('/transactions', big).expect(201);
    expect(await balance(cash)).toBe('200000000000999.9998');
  });

  it('checks cross-currency rounding', async () => {
    const body = { destinationAccountId: usd, amount: '100', exchangeRate: '0.00812345' };
    await user
      .post('/transactions', transfer({ ...body, destinationAmount: '0.8124' }))
      .expect(400);
    await user
      .post('/transactions', transfer({ ...body, destinationAmount: '0.8123' }))
      .expect(201);
    expect(await balance(usd)).toBe('0.8123');
    expect(await balance(cash)).toBe('900.0000');
  });

  it('rejects invalid postings without writing anything', async () => {
    await user.post('/transactions', tx({ amount: '0' })).expect(400);
    await user.post('/transactions', tx({ amount: '-5' })).expect(400);
    await user.post('/transactions', tx({ categoryId: income })).expect(400);
    await user.post('/transactions', tx({ currencyCode: 'USD' })).expect(400);
    await user.post('/transactions', transfer({ destinationAccountId: cash })).expect(400);
    await user.post('/transactions', transfer({ categoryId: expense })).expect(400);
    expect(await count()).toBe(0);
    expect(await balance(cash)).toBe('1000.0000');
  });

  it('does not double-post a repeated or concurrent idempotency key', async () => {
    const body = tx({ idempotencyKey: 'client-key-0001' });
    const results = await Promise.all([1, 2, 3, 4].map(() => user.post('/transactions', body)));
    const again = await user.post('/transactions', body).expect(201);
    for (const r of results) expect([r.status, r.body.id]).toEqual([201, again.body.id]);
    expect(await count()).toBe(1);
    expect(await balance(cash)).toBe('900.0000');
  });

  it('edits by reversing and replacing, and refuses a stale version', async () => {
    const first = (await user.post('/transactions', tx()).expect(201)).body;
    const edit = { ...tx({ amount: '30' }), rowVersion: first.rowVersion };
    const next = (await user.patch(`/transactions/${first.id}`, edit).expect(200)).body;
    expect(next.id).not.toBe(first.id);
    expect(next.supersedesTransactionId).toBe(first.id);
    await user.patch(`/transactions/${first.id}`, edit).expect(409);
    await user.patch(`/transactions/${next.id}`, { ...edit, rowVersion: 99 }).expect(409);
    const old = (await user.get(`/transactions/${first.id}`).expect(200)).body;
    expect(old.status).toBe('Voided');
    expect(old.ledgerEntries).toHaveLength(2);
    expect(await balance(cash)).toBe('970.0000');
  });

  it('rolls the whole edit back when the replacement is invalid', async () => {
    const first = (await user.post('/transactions', tx()).expect(201)).body;
    const bad = { ...tx({ categoryId: income }), rowVersion: first.rowVersion };
    await user.patch(`/transactions/${first.id}`, bad).expect(400);
    const after = (await user.get(`/transactions/${first.id}`).expect(200)).body;
    expect(after.status).toBe('Posted');
    expect(after.ledgerEntries).toHaveLength(1);
    expect(await balance(cash)).toBe('900.0000');
  });

  it('reverses only once when voided concurrently', async () => {
    const t = (await user.post('/transactions', transfer()).expect(201)).body;
    await Promise.all([1, 2, 3].map(() => user.post(`/transactions/${t.id}/void`)));
    await user.post(`/transactions/${t.id}/void`).expect(200);
    const after = (await user.get(`/transactions/${t.id}`).expect(200)).body;
    expect(after.ledgerEntries).toHaveLength(4);
    expect(await balance(cash)).toBe('1000.0000');
    expect(await balance(bank)).toBe('1000.0000');
  });

  it('keeps users isolated from each other', async () => {
    const mine = (await user.post('/transactions', tx()).expect(201)).body;
    const other = await app.signUp();
    await other.get(`/transactions/${mine.id}`).expect(404);
    await other.post(`/transactions/${mine.id}/void`).expect(404);
    await other.patch(`/transactions/${mine.id}`, { ...tx(), rowVersion: 1 }).expect(404);
    await other.post('/transactions', tx()).expect(400);
    expect((await other.get('/transactions').expect(200)).body.total).toBe(0);
    expect(await balance(cash)).toBe('900.0000');
  });

  it('stores receipts privately and rejects disguised files', async () => {
    const t = (await user.post('/transactions', tx()).expect(201)).body;
    const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
    await user
      .upload(`/transactions/${t.id}/receipt`, Buffer.from('<script>'), 'a.png')
      .expect(400);
    await user.upload(`/transactions/${t.id}/receipt`, png, 'a.png').expect(201);
    const got = await user.get(`/transactions/${t.id}/receipt`).expect(200);
    expect(got.headers['content-disposition']).toMatch(/^attachment/);
    expect(Buffer.from(got.body).equals(png)).toBe(true);
    const other = await app.signUp();
    await other.get(`/transactions/${t.id}/receipt`).expect(404);
    await other.upload(`/transactions/${t.id}/receipt`, png, 'a.png').expect(404);
  });
});
