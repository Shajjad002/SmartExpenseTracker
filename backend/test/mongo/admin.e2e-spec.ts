import { ADMIN_EMAIL, Client, createMongoApp, MONGO_URI, MongoApp } from './mongo-app';

const suite = MONGO_URI ? describe : describe.skip;

suite('Admin (MongoDB)', () => {
  let app: MongoApp;
  let admin: Client;
  let user: Client;

  beforeAll(async () => {
    app = await createMongoApp();
    admin = await app.signUp(ADMIN_EMAIL, true);
    user = await app.signUp('member@example.com');
  }, 60_000);
  afterAll(() => app?.close());

  it('is closed to anonymous and ordinary users', async () => {
    await app.api().get('/api/v1/admin/users').expect(401);
    await user.get('/admin/users').expect(403);
    await user.get('/admin/dashboard/summary').expect(403);
    await user.patch(`/admin/users/${admin.id}/status`, { isActive: false }).expect(403);
  });

  it('lists and counts users without exposing password hashes', async () => {
    const list = (await admin.get('/admin/users?search=member').expect(200)).body;
    expect(list.total).toBe(1);
    expect(list.items[0].id).toBe(user.id);
    expect(JSON.stringify(list)).not.toMatch(/passwordHash/);
    const summary = (await admin.get('/admin/dashboard/summary').expect(200)).body;
    expect(summary).toMatchObject({ total: 2, active: 2, verified: 1, transactions: 0 });
  });

  it('will not let an administrator disable their own account', async () => {
    await admin.patch(`/admin/users/${admin.id}/status`, { isActive: false }).expect(400);
    await admin
      .patch(`/admin/users/${admin.id.toUpperCase()}/status`, { isActive: false })
      .expect(400);
  });

  it('deactivating a user revokes their refresh token', async () => {
    await admin.patch(`/admin/users/${user.id}/status`, { isActive: false }).expect(200);
    await app
      .api()
      .post('/api/v1/auth/refresh-token')
      .send({ refreshToken: user.refreshToken })
      .expect(401);
  });
});
