import { randomUUID } from 'crypto';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage } from '@nestjs/throttler';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { CapturingMailService } from '../in-memory.repositories';

export const MONGO_URI = process.env.MONGO_TEST_URI;
export const ADMIN_EMAIL = 'admin@example.com';
const PASSWORD = 'Passw0rd!';

/** The real AppModule and Mongo repositories, on a throwaway database. */
export async function createMongoApp() {
  const receipts = await mkdtemp(join(tmpdir(), 'receipts-'));
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DB_TYPE: 'mongodb',
    MONGODB_URI: MONGO_URI,
    MONGODB_DB_NAME: `test_${randomUUID().slice(0, 8)}`,
    JWT_ACCESS_SECRET: 'test-secret-test-secret-test-secret-123',
    ADMIN_EMAILS: ADMIN_EMAIL,
    ATTACHMENT_STORAGE_DIR: receipts,
    BCRYPT_ROUNDS: '4',
    MAIL_PROVIDER: '',
    LOG_LEVEL: 'silent',
  });

  // Imported only now: AppModule reads DB_TYPE when it is first loaded.
  const { AppModule } = await import('../../src/app.module');
  const { configureApp } = await import('../../src/app.setup');
  const { MAIL_SERVICE } = await import('../../src/mail/mail.service');

  const mail = new CapturingMailService();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MAIL_SERVICE)
    .useValue(mail)
    .overrideProvider(ThrottlerStorage)
    .useValue({
      increment: async () => ({
        totalHits: 0,
        timeToExpire: 0,
        isBlocked: false,
        timeToBlockExpire: 0,
      }),
    })
    .compile();
  const app: INestApplication = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  const db = app.get<Connection>(getConnectionToken());
  // Unique indexes back idempotency and single-reversal guarantees; wait for them.
  await Promise.all(Object.values(db.models).map((m) => m.init()));

  const api = () => request(app.getHttpServer());

  async function signUp(email = `${randomUUID()}@example.com`, verify = false) {
    await api()
      .post('/api/v1/auth/register')
      .send({ fullName: 'Test User', email, password: PASSWORD })
      .expect(201);
    if (verify) {
      await api()
        .post('/api/v1/auth/verify-email')
        .send({ token: mail.lastToken('verify') })
        .expect((r) => expect(r.status).toBeLessThan(300));
    }
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    const auth = { Authorization: `Bearer ${res.body.accessToken}` };
    const me = await api().get('/api/v1/users/me').set(auth).expect(200);
    return {
      id: me.body.id as string,
      refreshToken: res.body.refreshToken as string,
      get: (path: string) => api().get(`/api/v1${path}`).set(auth),
      post: (path: string, body?: object) => api().post(`/api/v1${path}`).set(auth).send(body),
      patch: (path: string, body: object) => api().patch(`/api/v1${path}`).set(auth).send(body),
      upload: (path: string, file: Buffer, name: string) =>
        api().post(`/api/v1${path}`).set(auth).attach('file', file, name),
    };
  }

  async function close() {
    await db.dropDatabase();
    await app.close();
    await rm(receipts, { recursive: true, force: true });
  }

  return { api, signUp, close, db };
}

export type MongoApp = Awaited<ReturnType<typeof createMongoApp>>;
export type Client = Awaited<ReturnType<MongoApp['signUp']>>;
