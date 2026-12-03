import { Global, Module } from '@nestjs/common';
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
import { TypeOrmUserRepository } from '../users/typeorm-user.repository';
import { UserEntity, UserSettingsEntity } from '../users/user.entity';
import { USER_REPOSITORY } from '../users/user.repository';

/** Binds repository ports to their TypeORM adapters. Swap this module to change persistence. */
@Global()
@Module({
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
  ],
  exports: [
    USER_REPOSITORY,
    REFRESH_TOKEN_REPOSITORY,
    USER_TOKEN_REPOSITORY,
    ACCOUNT_REPOSITORY,
    CATEGORY_REPOSITORY,
  ],
})
export class PersistenceModule {}
