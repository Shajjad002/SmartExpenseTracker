import type { AccountEntity } from '../../accounts/account.entity';
import type { RefreshTokenEntity, UserTokenEntity } from '../../auth/auth-token.entities';
import type { CategoryEntity } from '../../categories/category.entity';
import type { LedgerEntryEntity } from '../../transactions/ledger-entry.entity';
import type { TransactionEntity } from '../../transactions/transaction.entity';
import type { UserEntity, UserSettingsEntity } from '../../users/user.entity';
import { idString, optionalIdString } from './mongo.util';
import type {
  AccountDoc,
  CategoryDoc,
  LedgerEntryDoc,
  RefreshTokenDoc,
  TransactionDoc,
  UserDoc,
  UserSettingsDoc,
  UserTokenDoc,
} from './schemas';

type WithId<T> = T & { _id: unknown };

export function toUser(doc: WithId<UserDoc>): UserEntity {
  return {
    id: idString(doc._id),
    fullName: doc.fullName,
    email: doc.email,
    normalizedEmail: doc.normalizedEmail,
    passwordHash: doc.passwordHash,
    isActive: doc.isActive,
    emailVerifiedAt: doc.emailVerifiedAt ?? null,
    failedLoginCount: doc.failedLoginCount,
    lockoutEndAt: doc.lockoutEndAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? null,
    isDeleted: doc.isDeleted,
  };
}

export function toUserSettings(doc: UserSettingsDoc): UserSettingsEntity {
  return {
    userId: idString(doc.userId),
    currencyCode: doc.currencyCode,
    locale: doc.locale,
    language: doc.language,
    theme: doc.theme,
    timeZone: doc.timeZone,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? null,
  };
}

export function toRefreshToken(doc: WithId<RefreshTokenDoc>): RefreshTokenEntity {
  return {
    id: idString(doc._id),
    userId: idString(doc.userId),
    tokenHash: doc.tokenHash,
    familyId: doc.familyId,
    expiresAt: doc.expiresAt,
    revokedAt: doc.revokedAt ?? null,
    createdByIp: doc.createdByIp ?? null,
    userAgent: doc.userAgent ?? null,
    createdAt: doc.createdAt,
  };
}

export function toUserToken(doc: WithId<UserTokenDoc>): UserTokenEntity {
  return {
    id: idString(doc._id),
    userId: idString(doc.userId),
    purpose: doc.purpose,
    tokenHash: doc.tokenHash,
    expiresAt: doc.expiresAt,
    usedAt: doc.usedAt ?? null,
    createdAt: doc.createdAt,
  };
}

export function toAccount(doc: WithId<AccountDoc>): AccountEntity {
  return {
    id: idString(doc._id),
    userId: idString(doc.userId),
    accountName: doc.accountName,
    accountType: doc.accountType,
    currencyCode: doc.currencyCode,
    openingBalance: doc.openingBalance,
    isActive: doc.isActive,
    createdAt: doc.createdAt,
    createdBy: optionalIdString(doc.createdBy),
    updatedAt: doc.updatedAt ?? null,
    updatedBy: optionalIdString(doc.updatedBy),
    isDeleted: doc.isDeleted,
    rowVersion: doc.rowVersion,
  };
}

export function toCategory(doc: WithId<CategoryDoc>): CategoryEntity {
  return {
    id: idString(doc._id),
    userId: optionalIdString(doc.userId),
    name: doc.name,
    type: doc.type,
    icon: doc.icon ?? null,
    color: doc.color ?? null,
    isSystem: doc.isSystem,
    isActive: doc.isActive,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? null,
  };
}

export function toTransaction(doc: WithId<TransactionDoc>): TransactionEntity {
  return {
    id: idString(doc._id),
    userId: idString(doc.userId),
    accountId: idString(doc.accountId),
    destinationAccountId: optionalIdString(doc.destinationAccountId),
    categoryId: optionalIdString(doc.categoryId),
    transactionType: doc.transactionType,
    amount: doc.amount,
    currencyCode: doc.currencyCode,
    destinationAmount: doc.destinationAmount ?? null,
    exchangeRate: doc.exchangeRate ?? null,
    exchangeRateAt: doc.exchangeRateAt ?? null,
    transactionDate: doc.transactionDate,
    description: doc.description ?? null,
    referenceNumber: doc.referenceNumber ?? null,
    receiptStorageKey: doc.receiptStorageKey ?? null,
    receiptContentType: doc.receiptContentType ?? null,
    receiptFileName: doc.receiptFileName ?? null,
    status: doc.status,
    idempotencyKey: doc.idempotencyKey ?? null,
    createdAt: doc.createdAt,
    createdBy: optionalIdString(doc.createdBy),
    updatedAt: doc.updatedAt ?? null,
    updatedBy: optionalIdString(doc.updatedBy),
    isDeleted: doc.isDeleted,
    rowVersion: doc.rowVersion,
  };
}

export function toLedgerEntry(doc: WithId<LedgerEntryDoc>): LedgerEntryEntity {
  return {
    id: idString(doc._id),
    userId: idString(doc.userId),
    transactionId: idString(doc.transactionId),
    accountId: idString(doc.accountId),
    entrySide: doc.entrySide,
    amount: doc.amount,
    currencyCode: doc.currencyCode,
    postedAt: doc.postedAt,
    reversalOfEntryId: optionalIdString(doc.reversalOfEntryId),
    idempotencyKey: doc.idempotencyKey,
  };
}
