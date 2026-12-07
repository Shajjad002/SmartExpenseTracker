import { DynamicModule, Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountEntity } from '../accounts/account.entity';
import { ACCOUNT_REPOSITORY } from '../accounts/account.repository';
import { TypeOrmAccountRepository } from '../accounts/typeorm-account.repository';
import { RefreshTokenEntity, UserTokenEntity } from '../auth/auth-token.entities';
import { REFRESH_TOKEN_REPOSITORY, USER_TOKEN_REPOSITORY } from '../auth/auth-token.repositories';
import {
  TypeOrmRefreshTokenRepository,
  TypeOrmUserTokenRepository,
} from '../auth/typeorm-auth-token.repositories';
import { CategoryEntity } from '../categories/category.entity';
import { CATEGORY_REPOSITORY } from '../categories/category.repository';
import { TypeOrmCategoryRepository } from '../categories/typeorm-category.repository';
import { LedgerEntryEntity } from '../transactions/ledger-entry.entity';
import { TRANSACTION_REPOSITORY } from '../transactions/transaction.repository';
import { TypeOrmTransactionRepository } from '../transactions/typeorm-transaction.repository';
import { TypeOrmUserRepository } from '../users/typeorm-user.repository';
import { UserEntity, UserSettingsEntity } from '../users/user.entity';
import { USER_REPOSITORY } from '../users/user.repository';
import { MongoAccountRepository } from './mongo/mongo-account.repository';
import {
  MongoRefreshTokenRepository,
  MongoUserTokenRepository,
} from './mongo/mongo-auth-token.repositories';
import { MongoCategorySeederService } from './mongo/mongo-category-seeder.service';
import { MongoCategoryRepository } from './mongo/mongo-category.repository';
import { MongoTransactionRepository } from './mongo/mongo-transaction.repository';
import { MongoUserRepository } from './mongo/mongo-user.repository';
import {
  AccountDoc,
  AccountSchema,
  CategoryDoc,
  CategorySchema,
  LedgerEntryDoc,
  LedgerEntrySchema,
  RefreshTokenDoc,
  RefreshTokenSchema,
  TransactionDoc,
  TransactionSchema,
  UserDoc,
  UserSchema,
  UserSettingsDoc,
  UserSettingsSchema,
  UserTokenDoc,
  UserTokenSchema,
} from './mongo/schemas';

/** Binds repository ports to TypeORM (mssql) or Mongoose (mongodb) based on DB_TYPE. */
@Global()
@Module({})
export class PersistenceModule {
  static register(): DynamicModule {
    const dbType = (process.env.DB_TYPE ?? 'mssql').toLowerCase();
    const exports = [
      USER_REPOSITORY,
      REFRESH_TOKEN_REPOSITORY,
      USER_TOKEN_REPOSITORY,
      ACCOUNT_REPOSITORY,
      CATEGORY_REPOSITORY,
      TRANSACTION_REPOSITORY,
    ];

    if (dbType === 'mongodb') {
      return {
        module: PersistenceModule,
        imports: [
          MongooseModule.forFeature([
            { name: UserDoc.name, schema: UserSchema },
            { name: UserSettingsDoc.name, schema: UserSettingsSchema },
            { name: RefreshTokenDoc.name, schema: RefreshTokenSchema },
            { name: UserTokenDoc.name, schema: UserTokenSchema },
            { name: AccountDoc.name, schema: AccountSchema },
            { name: CategoryDoc.name, schema: CategorySchema },
            { name: TransactionDoc.name, schema: TransactionSchema },
            { name: LedgerEntryDoc.name, schema: LedgerEntrySchema },
          ]),
        ],
        providers: [
          MongoCategorySeederService,
          { provide: USER_REPOSITORY, useClass: MongoUserRepository },
          { provide: REFRESH_TOKEN_REPOSITORY, useClass: MongoRefreshTokenRepository },
          { provide: USER_TOKEN_REPOSITORY, useClass: MongoUserTokenRepository },
          { provide: ACCOUNT_REPOSITORY, useClass: MongoAccountRepository },
          { provide: CATEGORY_REPOSITORY, useClass: MongoCategoryRepository },
          { provide: TRANSACTION_REPOSITORY, useClass: MongoTransactionRepository },
        ],
        exports,
      };
    }

    return {
      module: PersistenceModule,
      imports: [
        TypeOrmModule.forFeature([
          UserEntity,
          UserSettingsEntity,
          RefreshTokenEntity,
          UserTokenEntity,
          AccountEntity,
          CategoryEntity,
          LedgerEntryEntity,
        ]),
      ],
      providers: [
        { provide: USER_REPOSITORY, useClass: TypeOrmUserRepository },
        { provide: REFRESH_TOKEN_REPOSITORY, useClass: TypeOrmRefreshTokenRepository },
        { provide: USER_TOKEN_REPOSITORY, useClass: TypeOrmUserTokenRepository },
        { provide: ACCOUNT_REPOSITORY, useClass: TypeOrmAccountRepository },
        { provide: CATEGORY_REPOSITORY, useClass: TypeOrmCategoryRepository },
        { provide: TRANSACTION_REPOSITORY, useClass: TypeOrmTransactionRepository },
      ],
      exports,
    };
  }
}
