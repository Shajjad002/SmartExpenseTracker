import 'dotenv/config';
import { randomUUID } from 'crypto';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import { AppLinksController } from './app-links/app-links.controller';
import { AccountsModule } from './accounts/accounts.module';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { AnalyticsMiddleware } from './common/analytics.middleware';
import configuration, { AppConfig } from './config/configuration';
import { validateEnv } from './config/env.validation';
import { PersistenceModule } from './database/persistence.module';
import { buildTypeOrmOptions } from './database/typeorm.config';
import { HealthModule } from './health/health.module';
import { MailModule } from './mail/mail.module';
import { TransactionsModule } from './transactions/transactions.module';
import { PlanningModule } from './planning/planning.module';
import { UsersModule } from './users/users.module';

function databaseModule() {
  if ((process.env.DB_TYPE ?? 'mssql').toLowerCase() === 'mongodb') {
    return MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const mongo = config.getOrThrow<AppConfig['mongodb']>('mongodb');
        return { uri: mongo.uri, dbName: mongo.dbName };
      },
    });
  }
  return TypeOrmModule.forRootAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) =>
      buildTypeOrmOptions(config.getOrThrow<AppConfig['db']>('db')),
  });
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration], validate: validateEnv }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        genReqId: (req, res) => {
          const id = (req.headers['x-correlation-id'] as string) || randomUUID();
          res.setHeader('x-correlation-id', id);
          return id;
        },
        redact: ['req.headers.authorization', 'req.headers.cookie'],
        autoLogging: { ignore: (req) => (req.url ?? '').startsWith('/api/health') },
      },
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    databaseModule(),
    PersistenceModule.register(),
    MailModule,
    HealthModule,
    AuthModule,
    AdminModule,
    UsersModule,
    AccountsModule,
    CategoriesModule,
    TransactionsModule,
    PlanningModule,
  ],
  controllers: [AppLinksController],
  // Order matters: throttle first, then authenticate (AuthModule registers its own JwtAuthGuard).
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply analytics middleware to all routes
    consumer.apply(AnalyticsMiddleware).forRoutes('*');
  }
}
