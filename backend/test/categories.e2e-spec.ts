import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { InMemoryCategoryRepository } from './in-memory.catalog.repositories';
import { createTestApp } from './test-app';

describe('Categories (HTTP, in-memory persistence)', () => {
  let app: INestApplication;
  let repo: InMemoryCategoryRepository;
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
    http().post('/api/v1/categories').set(as(u)).send(body);
  const list = async (u: { token: string }, qs = '') =>
    (await http().get(`/api/v1/categories${qs}`).set(as(u)).expect(200)).body as {
      id: string;
      name: string;
      type: string;
      isSystem: boolean;
    }[];
  const pets = { name: 'Pets', type: 'Expense', icon: 'pets', color: '#FF7043' };

  beforeEach(async () => {
    ({ app, categories: repo } = await createTestApp());
    alice = await signUp('alice@example.com');
    bob = await signUp('bob@example.com');
  });
  afterEach(() => app.close());

  it('rejects unauthenticated requests', async () => {
    await http().get('/api/v1/categories').expect(401);
    await http().post('/api/v1/categories').send(pets).expect(401);
  });

  describe('list', () => {
    it('returns system categories plus only my own', async () => {
      await create(alice, pets).expect(201);
      await create(bob, { name: 'Bobs secret', type: 'Expense' }).expect(201);

      const mine = await list(alice);
      const names = mine.map((c) => c.name);
      expect(names).toEqual(expect.arrayContaining(['Food & Dining', 'Salary', 'Pets']));
      expect(names).not.toContain('Bobs secret');
      expect((await list(bob)).map((c) => c.name)).not.toContain('Pets');
    });

    it('filters by type and validates it', async () => {
      const income = await list(alice, '?type=Income');
      expect(income.length).toBeGreaterThan(0);
      expect(income.every((c) => c.type === 'Income')).toBe(true);
      await http().get('/api/v1/categories?type=Transfer').set(as(alice)).expect(400);
    });
  });

  describe('create', () => {
    it('creates a custom category owned by the caller', async () => {
      const res = await create(alice, pets).expect(201);
      expect(res.body).toMatchObject({ ...pets, isSystem: false, isActive: true });
      expect(res.body).not.toHaveProperty('userId');
    });

    it.each([
      ['empty name', { name: ' ' }],
      ['bad type', { type: 'Transfer' }],
      ['bad colour', { color: 'red' }],
      ['bad icon', { icon: 'Has Spaces!' }],
      ['client-supplied isSystem', { isSystem: true }],
      ['client-supplied owner', { userId: '1' }],
    ])('validates input: %s', async (_n, patch) => {
      const res = await create(alice, { ...pets, ...patch }).expect(400);
      expect(res.body.errors?.length).toBeGreaterThan(0);
    });

    it('rejects names that clash with a system or own category (case-insensitive, same type)', async () => {
      await create(alice, { name: 'food & dining', type: 'Expense' }).expect(409);
      await create(alice, pets).expect(201);
      await create(alice, { ...pets, name: 'PETS' }).expect(409);
      await create(alice, { ...pets, type: 'Income' }).expect(201); // same name, other type
      await create(bob, pets).expect(201); // other user
    });
  });

  describe('system categories are read-only', () => {
    it('is visible but cannot be changed, archived or deleted', async () => {
      const sys = (await list(alice)).find((c) => c.isSystem)!;
      const url = `/api/v1/categories/${sys.id}`;
      await http().get(url).set(as(alice)).expect(200);
      await http().patch(url).set(as(alice)).send({ name: 'Mine now' }).expect(403);
      await http().post(`${url}/archive`).set(as(alice)).expect(403);
      await http().delete(url).set(as(alice)).expect(403);
    });
  });

  describe('data isolation', () => {
    it("makes another user's category indistinguishable from a missing one", async () => {
      const { body } = await create(alice, pets).expect(201);
      const url = `/api/v1/categories/${body.id}`;
      await http().get(url).set(as(bob)).expect(404);
      await http().patch(url).set(as(bob)).send({ name: 'Hacked' }).expect(404);
      await http().post(`${url}/archive`).set(as(bob)).expect(404);
      await http().delete(url).set(as(bob)).expect(404);
      expect((await http().get(url).set(as(alice)).expect(200)).body.name).toBe('Pets');
    });

    it('rejects malformed ids with 400', async () => {
      await http().get('/api/v1/categories/abc').set(as(alice)).expect(400);
    });
  });

  describe('update', () => {
    it('edits name, icon and colour', async () => {
      const { body } = await create(alice, pets).expect(201);
      const res = await http()
        .patch(`/api/v1/categories/${body.id}`)
        .set(as(alice))
        .send({ name: 'Pet care', icon: 'cruelty_free', color: '#00ff00' })
        .expect(200);
      expect(res.body).toMatchObject({ name: 'Pet care', icon: 'cruelty_free', color: '#00ff00' });
    });

    it('does not allow changing the type', async () => {
      const { body } = await create(alice, pets).expect(201);
      await http()
        .patch(`/api/v1/categories/${body.id}`)
        .set(as(alice))
        .send({ type: 'Income' })
        .expect(400);
    });

    it('rejects renaming onto a system category', async () => {
      const { body } = await create(alice, pets).expect(201);
      await http()
        .patch(`/api/v1/categories/${body.id}`)
        .set(as(alice))
        .send({ name: 'Transport' })
        .expect(409);
    });
  });

  describe('archive, restore, delete', () => {
    it('archives out of the default list and restores', async () => {
      const { body } = await create(alice, pets).expect(201);
      const url = `/api/v1/categories/${body.id}`;
      const archived = await http().post(`${url}/archive`).set(as(alice)).expect(200);
      expect(archived.body.isActive).toBe(false);
      expect((await list(alice)).map((c) => c.name)).not.toContain('Pets');
      expect((await list(alice, '?includeArchived=true')).map((c) => c.name)).toContain('Pets');
      await http().post(`${url}/restore`).set(as(alice)).expect(200);
      expect((await list(alice)).map((c) => c.name)).toContain('Pets');
    });

    it('deletes an unused category', async () => {
      const { body } = await create(alice, pets).expect(201);
      await http().delete(`/api/v1/categories/${body.id}`).set(as(alice)).expect(204);
      await http().get(`/api/v1/categories/${body.id}`).set(as(alice)).expect(404);
    });

    it('refuses to delete a category used by transactions (archive instead)', async () => {
      const { body } = await create(alice, pets).expect(201);
      repo.used.add(body.id);
      const res = await http().delete(`/api/v1/categories/${body.id}`).set(as(alice)).expect(409);
      expect(res.body.detail).toMatch(/archive/i);
      await http().get(`/api/v1/categories/${body.id}`).set(as(alice)).expect(200);
    });
  });
});
