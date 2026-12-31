import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { InMemoryAccountRepository } from './in-memory.catalog.repositories';
import { createTestApp } from './test-app';

describe('Accounts (HTTP, in-memory persistence)', () => {
  let app: INestApplication;
  let repo: InMemoryAccountRepository;
  let alice: { token: string; id: string };
  let bob: { token: string; id: string };
  const http = () => request(app.getHttpServer());

  async function signUp(email: string) {
    const res = await http()
      .post('/api/v1/auth/register')
      .send({ fullName: 'Test User', email, password: 'Passw0rd123' })
      .expect(201);
    return { token: res.body.accessToken as string, id: res.body.user.id as string };
  }
  const as = (u: { token: string }) => ({ Authorization: `Bearer ${u.token}` });
  const create = (u: { token: string }, body: object) =>
    http().post('/api/v1/accounts').set(as(u)).send(body);
  const wallet = { accountName: 'Wallet', accountType: 'Cash' };

  beforeEach(async () => {
    ({ app, accounts: repo } = await createTestApp());
    alice = await signUp('alice@example.com');
    bob = await signUp('bob@example.com');
  });
  afterEach(() => app.close());

  it('rejects unauthenticated requests', async () => {
    await http().get('/api/v1/accounts').expect(401);
    await http().post('/api/v1/accounts').send(wallet).expect(401);
  });

  describe('create', () => {
    it("creates an account owned by the caller, defaulting to the user's currency", async () => {
      const res = await create(alice, wallet).expect(201);
      expect(res.body).toMatchObject({
        accountName: 'Wallet',
        accountType: 'Cash',
        currencyCode: 'BDT',
        openingBalance: '0.0000',
        currentBalance: '0.0000',
        isActive: true,
        rowVersion: 1,
      });
      expect(res.body).not.toHaveProperty('userId');
    });

    it('stores money as an exact decimal, accepting a JSON number or a string', async () => {
      const a = await create(alice, { ...wallet, accountName: 'A', openingBalance: 1500.5 }).expect(
        201,
      );
      const b = await create(alice, { ...wallet, accountName: 'B', openingBalance: '0.1' }).expect(
        201,
      );
      expect(a.body.openingBalance).toBe('1500.5000');
      expect(b.body.currentBalance).toBe('0.1000');
    });

    it('allows a negative opening balance only for credit cards', async () => {
      await create(alice, { ...wallet, openingBalance: '-10' }).expect(400);
      const card = await create(alice, {
        accountName: 'Visa',
        accountType: 'CreditCard',
        openingBalance: '-250.75',
      }).expect(201);
      expect(card.body.currentBalance).toBe('-250.7500');
    });

    it.each([
      ['empty name', { accountName: '   ' }],
      ['unknown type', { accountType: 'Crypto' }],
      ['lowercase currency', { currencyCode: 'bdt' }],
      ['unsupported currency', { currencyCode: 'ZZZ' }],
      ['too many decimals', { openingBalance: '1.23456' }],
      ['float noise', { openingBalance: 0.1 + 0.2 }],
      ['exponent notation', { openingBalance: '1e3' }],
      ['client-supplied owner', { userId: '999' }],
      ['client-supplied balance', { currentBalance: '1000000' }],
    ])('validates input: %s', async (_name, patch) => {
      const res = await create(alice, { ...wallet, ...patch }).expect(400);
      expect(res.body.errors?.length).toBeGreaterThan(0);
    });

    it('rejects duplicate names case-insensitively, per user', async () => {
      await create(alice, wallet).expect(201);
      await create(alice, { ...wallet, accountName: ' wallet ' }).expect(409);
      await create(bob, wallet).expect(201); // another user may reuse the name
    });
  });

  describe('list & balances', () => {
    it('lists only my accounts, hides archived by default', async () => {
      const a = await create(alice, { ...wallet, accountName: 'Zeta' }).expect(201);
      await create(alice, { ...wallet, accountName: 'Alpha' }).expect(201);
      await create(bob, { ...wallet, accountName: 'Bobs' }).expect(201);
      await http().post(`/api/v1/accounts/${a.body.id}/archive`).set(as(alice)).expect(200);

      const active = await http().get('/api/v1/accounts').set(as(alice)).expect(200);
      expect(active.body.map((x: { accountName: string }) => x.accountName)).toEqual(['Alpha']);
      const all = await http()
        .get('/api/v1/accounts?includeArchived=true')
        .set(as(alice))
        .expect(200);
      expect(all.body.map((x: { accountName: string }) => x.accountName)).toEqual([
        'Alpha',
        'Zeta',
      ]);
    });

    it('derives currentBalance from the ledger: opening + credits - debits', async () => {
      const res = await create(alice, { ...wallet, openingBalance: '1000' }).expect(201);
      repo.post(alice.id, res.body.id, 'Credit', '500.50');
      repo.post(alice.id, res.body.id, 'Debit', '200.25');
      repo.post(alice.id, res.body.id, 'Debit', '0.10');

      const one = await http().get(`/api/v1/accounts/${res.body.id}`).set(as(alice)).expect(200);
      expect(one.body.currentBalance).toBe('1300.1500');
      const list = await http().get('/api/v1/accounts').set(as(alice)).expect(200);
      expect(list.body[0].currentBalance).toBe('1300.1500');
      expect(one.body.openingBalance).toBe('1000.0000'); // opening balance is untouched
    });

    it("ignores another user's ledger postings", async () => {
      const res = await create(alice, wallet).expect(201);
      repo.post(bob.id, res.body.id, 'Credit', '999');
      const one = await http().get(`/api/v1/accounts/${res.body.id}`).set(as(alice)).expect(200);
      expect(one.body.currentBalance).toBe('0.0000');
    });
  });

  describe('data isolation', () => {
    it("makes another user's account indistinguishable from a missing one", async () => {
      const res = await create(alice, wallet).expect(201);
      const url = `/api/v1/accounts/${res.body.id}`;
      await http().get(url).set(as(bob)).expect(404);
      await http().patch(url).set(as(bob)).send({ accountName: 'Hacked' }).expect(404);
      await http().post(`${url}/archive`).set(as(bob)).expect(404);
      await http().post(`${url}/restore`).set(as(bob)).expect(404);
      await http().delete(url).set(as(bob)).expect(404);

      const intact = await http().get(url).set(as(alice)).expect(200);
      expect(intact.body.accountName).toBe('Wallet');
      expect(intact.body.isActive).toBe(true);
    });

    it('rejects malformed ids with 400', async () => {
      await http().get('/api/v1/accounts/abc').set(as(alice)).expect(400);
      await http().get('/api/v1/accounts/1;DROP').set(as(alice)).expect(400);
      await http().get('/api/v1/accounts/99999999999999999999').set(as(alice)).expect(400);
    });
  });

  describe('update', () => {
    it('renames, bumps rowVersion, and ignores no-op patches', async () => {
      const { body } = await create(alice, wallet).expect(201);
      const renamed = await http()
        .patch(`/api/v1/accounts/${body.id}`)
        .set(as(alice))
        .send({ accountName: 'Pocket', accountType: 'Wallet' })
        .expect(200);
      expect(renamed.body).toMatchObject({
        accountName: 'Pocket',
        accountType: 'Wallet',
        rowVersion: 2,
      });

      const noop = await http()
        .patch(`/api/v1/accounts/${body.id}`)
        .set(as(alice))
        .send({ accountName: 'Pocket' })
        .expect(200);
      expect(noop.body.rowVersion).toBe(2);
    });

    it('returns 409 on a stale rowVersion (lost-update guard)', async () => {
      const { body } = await create(alice, wallet).expect(201);
      const url = `/api/v1/accounts/${body.id}`;
      await http()
        .patch(url)
        .set(as(alice))
        .send({ accountName: 'One', rowVersion: 1 })
        .expect(200);
      await http()
        .patch(url)
        .set(as(alice))
        .send({ accountName: 'Two', rowVersion: 1 })
        .expect(409);
      const now = await http().get(url).set(as(alice)).expect(200);
      expect(now.body.accountName).toBe('One');
    });

    it('rejects renaming onto another of my accounts', async () => {
      await create(alice, wallet).expect(201);
      const other = await create(alice, { ...wallet, accountName: 'Bank' }).expect(201);
      await http()
        .patch(`/api/v1/accounts/${other.body.id}`)
        .set(as(alice))
        .send({ accountName: 'WALLET' })
        .expect(409);
    });

    it('allows changing currency/opening balance only before the account has transactions', async () => {
      const { body } = await create(alice, wallet).expect(201);
      const url = `/api/v1/accounts/${body.id}`;
      const free = await http()
        .patch(url)
        .set(as(alice))
        .send({ currencyCode: 'USD', openingBalance: '50' })
        .expect(200);
      expect(free.body).toMatchObject({ currencyCode: 'USD', openingBalance: '50.0000' });

      repo.post(alice.id, body.id, 'Credit', '10');
      await http().patch(url).set(as(alice)).send({ currencyCode: 'EUR' }).expect(409);
      await http().patch(url).set(as(alice)).send({ openingBalance: '75' }).expect(409);
      // Re-sending the current values is harmless, and other fields remain editable.
      await http()
        .patch(url)
        .set(as(alice))
        .send({ currencyCode: 'USD', openingBalance: '50', accountName: 'Renamed' })
        .expect(200);
    });

    it('re-checks the negative-balance rule when the type changes', async () => {
      const { body } = await create(alice, {
        accountName: 'Visa',
        accountType: 'CreditCard',
        openingBalance: '-100',
      }).expect(201);
      await http()
        .patch(`/api/v1/accounts/${body.id}`)
        .set(as(alice))
        .send({ accountType: 'Bank' })
        .expect(400);
    });
  });

  describe('archive, restore, delete', () => {
    it('archives and restores idempotently', async () => {
      const { body } = await create(alice, wallet).expect(201);
      const url = `/api/v1/accounts/${body.id}`;
      const a1 = await http().post(`${url}/archive`).set(as(alice)).expect(200);
      const a2 = await http().post(`${url}/archive`).set(as(alice)).expect(200);
      expect(a1.body.isActive).toBe(false);
      expect(a2.body.rowVersion).toBe(a1.body.rowVersion);
      const r = await http().post(`${url}/restore`).set(as(alice)).expect(200);
      expect(r.body.isActive).toBe(true);
    });

    it('deletes an unused account, frees its name, and then 404s', async () => {
      const { body } = await create(alice, wallet).expect(201);
      const url = `/api/v1/accounts/${body.id}`;
      await http().delete(url).set(as(alice)).expect(204);
      await http().get(url).set(as(alice)).expect(404);
      await http().delete(url).set(as(alice)).expect(404);
      await create(alice, wallet).expect(201);
    });

    it('refuses to delete an account that has transactions (archive instead)', async () => {
      const { body } = await create(alice, wallet).expect(201);
      repo.post(alice.id, body.id, 'Debit', '5');
      const res = await http().delete(`/api/v1/accounts/${body.id}`).set(as(alice)).expect(409);
      expect(res.body.detail).toMatch(/archive/i);
      await http().get(`/api/v1/accounts/${body.id}`).set(as(alice)).expect(200);
    });
  });
});
