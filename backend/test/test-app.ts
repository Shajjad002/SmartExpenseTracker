import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AccountsController } from '../src/accounts/accounts.controller';
import { ACCOUNT_REPOSITORY } from '../src/accounts/account.repository';
import { AccountsService } from '../src/accounts/accounts.service';
import { configureApp } from '../src/app.setup';
import { CategoriesController } from '../src/categories/categories.controller';
import { CATEGORY_REPOSITORY } from '../src/categories/category.repository';
import { CategoriesService } from '../src/categories/categories.service';
import { TransactionsController } from '../src/transactions/transactions.controller';
import { TransactionsService } from '../src/transactions/transactions.service';
import { TRANSACTION_REPOSITORY } from '../src/transactions/transaction.repository';
import { ReceiptStorageService } from '../src/transactions/receipt-storage.service';
import { InMemoryTransactionRepository } from './in-memory.transaction.repository';
import {
  REFRESH_TOKEN_REPOSITORY,
  USER_TOKEN_REPOSITORY,
} from '../src/auth/auth-token.repositories';
import { AuthController } from '../src/auth/auth.controller';
import { jwtModuleOptions } from '../src/auth/auth.module';
import { AuthService } from '../src/auth/auth.service';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { JwtStrategy } from '../src/auth/jwt.strategy';
import { HealthController } from '../src/health/health.controller';
import { MAIL_SERVICE } from '../src/mail/mail.service';
import { UsersController } from '../src/users/users.controller';
import { UsersService } from '../src/users/users.service';
import { USER_REPOSITORY } from '../src/users/user.repository';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import {
  InMemoryAccountRepository,
  InMemoryCategoryRepository,
} from './in-memory.catalog.repositories';
import {
  CapturingMailService,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
  InMemoryUserTokenRepository,
} from './in-memory.repositories';

export const testConfig = () => ({
  env: 'test',
  appBaseUrl: 'http://app.test',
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

/** Real controllers, guards, pipes and filters, with in-memory persistence (no SQL Server needed). */
export async function createTestApp() {
  const mail = new CapturingMailService();
  const users = new InMemoryUserRepository();
  const refresh = new InMemoryRefreshTokenRepository();
  const accounts = new InMemoryAccountRepository();
  const categories = new InMemoryCategoryRepository();
  const transactions = new InMemoryTransactionRepository(accounts, categories);
  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [testConfig] }),
      ThrottlerModule.forRoot([{ ttl: 60_000, limit: 1000 }]),
      PassportModule,
      JwtModule.registerAsync(jwtModuleOptions),
    ],
    controllers: [
      AuthController,
      UsersController,
      HealthController,
      AccountsController,
      CategoriesController,
      TransactionsController,
    ],
    providers: [
      AuthService,
      UsersService,
      AccountsService,
      CategoriesService,
      TransactionsService,
      ReceiptStorageService,
      JwtStrategy,
      { provide: APP_GUARD, useClass: ThrottlerGuard },
      { provide: APP_GUARD, useClass: JwtAuthGuard },
      { provide: USER_REPOSITORY, useValue: users },
      { provide: REFRESH_TOKEN_REPOSITORY, useValue: refresh },
      { provide: USER_TOKEN_REPOSITORY, useValue: new InMemoryUserTokenRepository() },
      { provide: ACCOUNT_REPOSITORY, useValue: accounts },
      { provide: CATEGORY_REPOSITORY, useValue: categories },
      { provide: TRANSACTION_REPOSITORY, useValue: transactions },
      { provide: MAIL_SERVICE, useValue: mail },
    ],
  })
    // The readiness probe needs a database; liveness does not.
    .useMocker(() => ({}))
    .compile();

  const app: INestApplication = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return { app, mail, users, refresh, accounts, categories, transactions };
}
