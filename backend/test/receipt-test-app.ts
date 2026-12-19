import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from '../src/auth/auth.controller';
import {
  REFRESH_TOKEN_REPOSITORY,
  USER_TOKEN_REPOSITORY,
} from '../src/auth/auth-token.repositories';
import { jwtModuleOptions } from '../src/auth/auth.module';
import { AuthService } from '../src/auth/auth.service';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { JwtStrategy } from '../src/auth/jwt.strategy';
import { configureApp } from '../src/app.setup';
import { MAIL_SERVICE } from '../src/mail/mail.service';
import { UsersController } from '../src/users/users.controller';
import { UsersService } from '../src/users/users.service';
import { USER_REPOSITORY } from '../src/users/user.repository';
import { ReceiptStorageService } from '../src/transactions/receipt-storage.service';
import { TransactionsController } from '../src/transactions/transactions.controller';
import { TransactionsService } from '../src/transactions/transactions.service';
import { TRANSACTION_REPOSITORY } from '../src/transactions/transaction.repository';
import {
  ReceiptTestMailService,
  ReceiptTestRefreshTokenRepository,
  ReceiptTestUserRepository,
  ReceiptTestUserTokenRepository,
} from './receipt-test-auth-doubles';
import { InMemoryReceiptTransactionRepository } from './in-memory.receipt-transaction.repository';

const testConfig = (attachmentStorageDir: string) => ({
  env: 'test',
  appBaseUrl: 'http://app.test',
  attachmentStorageDir,
  auth: {
    accessSecret: 'test-secret-test-secret-test-secret-123',
    accessTtlSeconds: 900,
    refreshTtlDays: 30,
    bcryptRounds: 4,
    maxFailedLogins: 3,
    lockoutMinutes: 15,
    emailTokenTtlHours: 24,
    resetTokenTtlMinutes: 60,
    issuer: 'smart-expense-tracker',
  },
});

export async function createReceiptTestApp() {
  const storageDir = await mkdtemp(join(tmpdir(), 'receipt-e2e-'));
  const mail = new ReceiptTestMailService();
  const users = new ReceiptTestUserRepository();
  const refresh = new ReceiptTestRefreshTokenRepository();
  const transactions = new InMemoryReceiptTransactionRepository();
  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        load: [() => testConfig(storageDir)],
      }),
      ThrottlerModule.forRoot([{ ttl: 60_000, limit: 1000 }]),
      PassportModule,
      JwtModule.registerAsync(jwtModuleOptions),
    ],
    controllers: [AuthController, UsersController, TransactionsController],
    providers: [
      AuthService,
      UsersService,
      TransactionsService,
      ReceiptStorageService,
      JwtStrategy,
      { provide: APP_GUARD, useClass: ThrottlerGuard },
      { provide: APP_GUARD, useClass: JwtAuthGuard },
      { provide: USER_REPOSITORY, useValue: users },
      { provide: REFRESH_TOKEN_REPOSITORY, useValue: refresh },
      { provide: USER_TOKEN_REPOSITORY, useValue: new ReceiptTestUserTokenRepository() },
      { provide: MAIL_SERVICE, useValue: mail },
      { provide: TRANSACTION_REPOSITORY, useValue: transactions },
    ],
  })
    .useMocker(() => ({}))
    .compile();

  const app: INestApplication = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return {
    app,
    transactions,
    storageDir,
    cleanup: async () => {
      await app.close();
      await rm(storageDir, { recursive: true, force: true });
    },
  };
}
