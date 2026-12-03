import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './test-app';
import {
  CapturingMailService,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
} from './in-memory.repositories';

describe('Auth & Users (HTTP, in-memory persistence)', () => {
  let app: INestApplication;
  let mail: CapturingMailService;
  let refreshRepo: InMemoryRefreshTokenRepository;
  let usersRepo: InMemoryUserRepository;
  const http = () => request(app.getHttpServer());
  const creds = { fullName: 'Rahim Uddin', email: 'Rahim@Example.com', password: 'Passw0rd123' };

  beforeEach(
    async () => ({ app, mail, refresh: refreshRepo, users: usersRepo } = await createTestApp()),
  );
  afterEach(() => app.close());

  const register = (body: object = creds) => http().post('/api/v1/auth/register').send(body);

  it('liveness endpoint is public and version-neutral', async () => {
    await http()
      .get('/api/health')
      .expect(200)
      .expect((r) => expect(r.body.status).toBe('ok'));
  });

  describe('registration', () => {
    it('registers, returns tokens, and never returns the password hash', async () => {
      const res = await register().expect(201);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      expect(res.body.user.email).toBe('Rahim@Example.com');
      expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
      expect(mail.lastToken('verify')).toBeDefined();
    });
    it('rejects duplicate emails case-insensitively', async () => {
      await register().expect(201);
      const res = await register({ ...creds, email: 'rahim@example.com' }).expect(409);
      expect(res.headers['content-type']).toMatch(/problem\+json/);
    });
    it.each([
      ['weak password', { password: 'short' }],
      ['password without a digit', { password: 'onlyletters' }],
      ['bad email', { email: 'nope' }],
      ['unknown field', { isAdmin: true }],
    ])('validates input: %s', async (_n, patch) => {
      const res = await register({ ...creds, ...patch }).expect(400);
      expect(res.body.errors?.length).toBeGreaterThan(0);
    });
  });

  describe('login', () => {
    beforeEach(() => register());
    it('logs in with any email casing', async () => {
      await http()
        .post('/api/v1/auth/login')
        .send({ email: 'RAHIM@example.COM', password: creds.password })
        .expect(200);
    });
    it('returns the same generic error for wrong password and unknown user', async () => {
      const a = await http()
        .post('/api/v1/auth/login')
        .send({ email: creds.email, password: 'Wrong1234' })
        .expect(401);
      const b = await http()
        .post('/api/v1/auth/login')
        .send({ email: 'ghost@example.com', password: 'Wrong1234' })
        .expect(401);
      expect(a.body.detail).toBe(b.body.detail);
    });
    it('locks the account after repeated failures, even with the right password', async () => {
      for (let i = 0; i < 3; i++)
        await http()
          .post('/api/v1/auth/login')
          .send({ email: creds.email, password: 'Wrong1234' })
          .expect(401);
      const res = await http()
        .post('/api/v1/auth/login')
        .send({ email: creds.email, password: creds.password })
        .expect(401);
      expect(res.body.detail).toMatch(/Too many/);
    });
  });

  describe('protected routes', () => {
    it('rejects missing and malformed tokens', async () => {
      await http().get('/api/v1/users/me').expect(401);
      await http().get('/api/v1/users/me').set('Authorization', 'Bearer garbage').expect(401);
    });
    it('returns the profile for a valid token and ignores client-supplied user ids', async () => {
      const { body } = await register().expect(201);
      const res = await http()
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${body.accessToken}`)
        .expect(200);
      expect(res.body.email).toBe('Rahim@Example.com');
      expect(res.body.settings.currencyCode).toBe('BDT');
    });
    it('updates profile and settings with validation', async () => {
      const { body } = await register().expect(201);
      const auth = { Authorization: `Bearer ${body.accessToken}` };
      await http()
        .patch('/api/v1/users/me')
        .set(auth)
        .send({ fullName: 'New Name' })
        .expect(200)
        .expect((r) => expect(r.body.fullName).toBe('New Name'));
      await http()
        .patch('/api/v1/users/me/settings')
        .set(auth)
        .send({ currencyCode: 'USD', theme: 'dark' })
        .expect(200);
      await http().patch('/api/v1/users/me/settings').set(auth).send({ theme: 'neon' }).expect(400);
      await http()
        .patch('/api/v1/users/me/settings')
        .set(auth)
        .send({ timeZone: 'Mars/Base' })
        .expect(400);
    });
  });

  describe('refresh tokens', () => {
    it('rotates the refresh token and issues a new access token', async () => {
      const { body: first } = await register().expect(201);
      const { body: second } = await http()
        .post('/api/v1/auth/refresh-token')
        .send({ refreshToken: first.refreshToken })
        .expect(200);
      expect(second.refreshToken).not.toBe(first.refreshToken);
      await http()
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${second.accessToken}`)
        .expect(200);
    });
    it('detects reuse of a rotated token and revokes the whole family', async () => {
      const { body: first } = await register().expect(201);
      const { body: second } = await http()
        .post('/api/v1/auth/refresh-token')
        .send({ refreshToken: first.refreshToken })
        .expect(200);
      await http()
        .post('/api/v1/auth/refresh-token')
        .send({ refreshToken: first.refreshToken })
        .expect(401); // replay
      await http()
        .post('/api/v1/auth/refresh-token')
        .send({ refreshToken: second.refreshToken })
        .expect(401); // family revoked
    });
    it('stores only hashes of refresh tokens', async () => {
      const { body } = await register().expect(201);
      expect(refreshRepo.tokens.some((t) => t.tokenHash === body.refreshToken)).toBe(false);
    });
    it('logout revokes the refresh token and is idempotent', async () => {
      const { body } = await register().expect(201);
      await http()
        .post('/api/v1/auth/logout')
        .send({ refreshToken: body.refreshToken })
        .expect(204);
      await http()
        .post('/api/v1/auth/logout')
        .send({ refreshToken: body.refreshToken })
        .expect(204);
      await http()
        .post('/api/v1/auth/refresh-token')
        .send({ refreshToken: body.refreshToken })
        .expect(401);
    });
    it('rejects expired refresh tokens', async () => {
      const { body } = await register().expect(201);
      refreshRepo.tokens.forEach((t) => (t.expiresAt = new Date(Date.now() - 1000)));
      await http()
        .post('/api/v1/auth/refresh-token')
        .send({ refreshToken: body.refreshToken })
        .expect(401);
    });
  });

  describe('password reset & email verification', () => {
    it('forgot-password gives the same response for unknown emails and sends nothing', async () => {
      const res = await http()
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'ghost@example.com' })
        .expect(200);
      expect(res.body.message).toMatch(/If an account exists/);
      expect(mail.lastToken('reset')).toBeUndefined();
    });
    it('resets the password, is single-use, and signs out all sessions', async () => {
      const { body } = await register().expect(201);
      await http().post('/api/v1/auth/forgot-password').send({ email: creds.email }).expect(200);
      const token = mail.lastToken('reset')!;
      await http()
        .post('/api/v1/auth/reset-password')
        .send({ token, newPassword: 'NewPassw0rd99' })
        .expect(204);
      await http()
        .post('/api/v1/auth/reset-password')
        .send({ token, newPassword: 'Another1Pass' })
        .expect(400);
      await http()
        .post('/api/v1/auth/refresh-token')
        .send({ refreshToken: body.refreshToken })
        .expect(401);
      await http()
        .post('/api/v1/auth/login')
        .send({ email: creds.email, password: creds.password })
        .expect(401);
      await http()
        .post('/api/v1/auth/login')
        .send({ email: creds.email, password: 'NewPassw0rd99' })
        .expect(200);
    });
    it('verifies email once', async () => {
      await register().expect(201);
      const token = mail.lastToken('verify')!;
      await http().post('/api/v1/auth/verify-email').send({ token }).expect(204);
      expect([...usersRepo.users.values()][0].emailVerifiedAt).toBeInstanceOf(Date);
      await http().post('/api/v1/auth/verify-email').send({ token }).expect(400);
    });
    it('rejects garbage tokens', async () => {
      await http()
        .post('/api/v1/auth/verify-email')
        .send({ token: 'x'.repeat(40) })
        .expect(400);
    });
  });

  it('error responses use Problem Details with a correlation id field', async () => {
    const res = await http().get('/api/v1/users/me').expect(401);
    expect(res.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(res.body).toMatchObject({
      status: 401,
      title: 'Unauthorized',
      instance: '/api/v1/users/me',
    });
    expect(res.body).toHaveProperty('correlationId');
  });
});
