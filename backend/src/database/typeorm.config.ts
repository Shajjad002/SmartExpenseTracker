import { join } from 'path';
import { DataSourceOptions } from 'typeorm';
import { AccountEntity } from '../accounts/account.entity';
import { RefreshTokenEntity, UserTokenEntity } from '../auth/auth-token.entities';
import { CategoryEntity } from '../categories/category.entity';
import { PlanningEntity } from '../planning/planning.entity';
import type { AppConfig } from '../config/configuration';
import { LedgerEntryEntity } from '../transactions/ledger-entry.entity';
import { TransactionEntity } from '../transactions/transaction.entity';
import { UserEntity, UserSettingsEntity } from '../users/user.entity';
import { PascalColumnNamingStrategy } from './naming.strategy';

export const ENTITIES = [
  UserEntity,
  UserSettingsEntity,
  RefreshTokenEntity,
  UserTokenEntity,
  AccountEntity,
  CategoryEntity,
  PlanningEntity,
  TransactionEntity,
  LedgerEntryEntity,
];

export function buildTypeOrmOptions(db: AppConfig['db']): DataSourceOptions {
  return {
    type: 'mssql',
    host: db.host,
    port: db.port,
    username: db.username,
    password: db.password,
    database: db.database,
    options: { encrypt: db.encrypt, trustServerCertificate: db.trustServerCertificate },
    entities: ENTITIES,
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
    migrationsRun: db.migrationsRun,
    synchronize: false, // schema changes only through migrations
    namingStrategy: new PascalColumnNamingStrategy(),
  };
}
