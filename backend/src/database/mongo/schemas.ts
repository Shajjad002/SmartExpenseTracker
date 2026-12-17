import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { AccountType } from '../../accounts/account.entity';
import type { UserTokenPurpose } from '../../auth/auth-token.entities';
import type { CategoryType } from '../../categories/category.entity';
import type { EntrySide } from '../../transactions/ledger-entry.entity';
import type { TransactionStatus, TransactionType } from '../../transactions/transaction.entity';

@Schema({ collection: 'users', versionKey: false })
export class UserDoc {
  @Prop({ required: true, maxlength: 200 }) fullName: string;
  @Prop({ required: true, maxlength: 320 }) email: string;
  @Prop({ required: true, maxlength: 320 }) normalizedEmail: string;
  @Prop({ required: true, maxlength: 100 }) passwordHash: string;
  @Prop({ default: true }) isActive: boolean;
  @Prop({ type: Date, default: null }) emailVerifiedAt: Date | null;
  @Prop({ default: 0 }) failedLoginCount: number;
  @Prop({ type: Date, default: null }) lockoutEndAt: Date | null;
  @Prop({ type: Date, default: () => new Date() }) createdAt: Date;
  @Prop({ type: Date, default: null }) updatedAt: Date | null;
  @Prop({ default: false }) isDeleted: boolean;
}
export type UserDocument = HydratedDocument<UserDoc>;
export const UserSchema = SchemaFactory.createForClass(UserDoc);
UserSchema.index(
  { normalizedEmail: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);

@Schema({ collection: 'user_settings', versionKey: false })
export class UserSettingsDoc {
  @Prop({ type: Types.ObjectId, required: true, unique: true }) userId: Types.ObjectId;
  @Prop({ default: 'BDT', maxlength: 3 }) currencyCode: string;
  @Prop({ default: 'en-BD', maxlength: 10 }) locale: string;
  @Prop({ default: 'en', maxlength: 10 }) language: string;
  @Prop({ default: 'system', maxlength: 10 }) theme: string;
  @Prop({ default: 'Asia/Dhaka', maxlength: 64 }) timeZone: string;
  @Prop({ type: Date, default: () => new Date() }) createdAt: Date;
  @Prop({ type: Date, default: null }) updatedAt: Date | null;
}
export type UserSettingsDocument = HydratedDocument<UserSettingsDoc>;
export const UserSettingsSchema = SchemaFactory.createForClass(UserSettingsDoc);

@Schema({ collection: 'refresh_tokens', versionKey: false })
export class RefreshTokenDoc {
  @Prop({ type: Types.ObjectId, required: true, index: true }) userId: Types.ObjectId;
  @Prop({ required: true, unique: true, maxlength: 64 }) tokenHash: string;
  @Prop({ required: true, index: true, maxlength: 36 }) familyId: string;
  @Prop({ type: Date, required: true }) expiresAt: Date;
  @Prop({ type: Date, default: null }) revokedAt: Date | null;
  @Prop({ type: String, default: null, maxlength: 64 }) createdByIp: string | null;
  @Prop({ type: String, default: null, maxlength: 256 }) userAgent: string | null;
  @Prop({ type: Date, default: () => new Date() }) createdAt: Date;
}
export type RefreshTokenDocument = HydratedDocument<RefreshTokenDoc>;
export const RefreshTokenSchema = SchemaFactory.createForClass(RefreshTokenDoc);

@Schema({ collection: 'user_tokens', versionKey: false })
export class UserTokenDoc {
  @Prop({ type: Types.ObjectId, required: true }) userId: Types.ObjectId;
  @Prop({ type: String, required: true, maxlength: 30 }) purpose: UserTokenPurpose;
  @Prop({ required: true, unique: true, maxlength: 64 }) tokenHash: string;
  @Prop({ type: Date, required: true }) expiresAt: Date;
  @Prop({ type: Date, default: null }) usedAt: Date | null;
  @Prop({ type: Date, default: () => new Date() }) createdAt: Date;
}
export type UserTokenDocument = HydratedDocument<UserTokenDoc>;
export const UserTokenSchema = SchemaFactory.createForClass(UserTokenDoc);
UserTokenSchema.index({ userId: 1, purpose: 1 });

@Schema({ collection: 'accounts', versionKey: false })
export class AccountDoc {
  @Prop({ type: Types.ObjectId, required: true }) userId: Types.ObjectId;
  @Prop({ required: true, maxlength: 120 }) accountName: string;
  @Prop({ type: String, required: true, maxlength: 20 }) accountType: AccountType;
  @Prop({ required: true, maxlength: 3 }) currencyCode: string;
  @Prop({ default: '0.0000' }) openingBalance: string;
  @Prop({ default: true }) isActive: boolean;
  @Prop({ type: Date, default: () => new Date() }) createdAt: Date;
  @Prop({ type: Types.ObjectId, default: null }) createdBy: Types.ObjectId | null;
  @Prop({ type: Date, default: null }) updatedAt: Date | null;
  @Prop({ type: Types.ObjectId, default: null }) updatedBy: Types.ObjectId | null;
  @Prop({ default: false }) isDeleted: boolean;
  @Prop({ default: 1 }) rowVersion: number;
}
export type AccountDocument = HydratedDocument<AccountDoc>;
export const AccountSchema = SchemaFactory.createForClass(AccountDoc);
AccountSchema.index(
  { userId: 1, accountName: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
    collation: { locale: 'en', strength: 2 },
  },
);

@Schema({ collection: 'categories', versionKey: false })
export class CategoryDoc {
  @Prop({ type: Types.ObjectId, default: null }) userId: Types.ObjectId | null;
  @Prop({ required: true, maxlength: 100 }) name: string;
  @Prop({ type: String, required: true, maxlength: 10 }) type: CategoryType;
  @Prop({ type: String, default: null, maxlength: 50 }) icon: string | null;
  @Prop({ type: String, default: null, maxlength: 9 }) color: string | null;
  @Prop({ default: false }) isSystem: boolean;
  @Prop({ default: true }) isActive: boolean;
  @Prop({ type: Date, default: () => new Date() }) createdAt: Date;
  @Prop({ type: Date, default: null }) updatedAt: Date | null;
}
export type CategoryDocument = HydratedDocument<CategoryDoc>;
export const CategorySchema = SchemaFactory.createForClass(CategoryDoc);
CategorySchema.index(
  { userId: 1, type: 1, name: 1 },
  {
    unique: true,
    partialFilterExpression: { isSystem: false },
    collation: { locale: 'en', strength: 2 },
  },
);
CategorySchema.index(
  { type: 1, name: 1 },
  {
    unique: true,
    partialFilterExpression: { isSystem: true },
    collation: { locale: 'en', strength: 2 },
  },
);

@Schema({ collection: 'transactions', versionKey: false })
export class TransactionDoc {
  @Prop({ type: Types.ObjectId, required: true }) userId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) accountId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, default: null }) destinationAccountId: Types.ObjectId | null;
  @Prop({ type: Types.ObjectId, default: null }) categoryId: Types.ObjectId | null;
  @Prop({ type: String, required: true, maxlength: 10 }) transactionType: TransactionType;
  @Prop({ required: true }) amount: string;
  @Prop({ required: true, maxlength: 3 }) currencyCode: string;
  @Prop({ type: String, default: null }) destinationAmount: string | null;
  @Prop({ type: String, default: null }) exchangeRate: string | null;
  @Prop({ type: Date, default: null }) exchangeRateAt: Date | null;
  @Prop({ type: Date, required: true }) transactionDate: Date;
  @Prop({ type: String, default: null, maxlength: 500 }) description: string | null;
  @Prop({ type: String, default: null, maxlength: 100 }) referenceNumber: string | null;
  @Prop({ type: String, default: null, maxlength: 64 }) receiptStorageKey: string | null;
  @Prop({ type: String, default: null, maxlength: 20 }) receiptContentType: string | null;
  @Prop({ type: String, default: null, maxlength: 160 }) receiptFileName: string | null;
  @Prop({ type: String, default: 'Posted', maxlength: 10 }) status: TransactionStatus;
  @Prop({ type: String, default: null, maxlength: 100 }) idempotencyKey: string | null;
  @Prop({ type: Date, default: () => new Date() }) createdAt: Date;
  @Prop({ type: Types.ObjectId, default: null }) createdBy: Types.ObjectId | null;
  @Prop({ type: Date, default: null }) updatedAt: Date | null;
  @Prop({ type: Types.ObjectId, default: null }) updatedBy: Types.ObjectId | null;
  @Prop({ default: false }) isDeleted: boolean;
  @Prop({ default: 1 }) rowVersion: number;
}
export type TransactionDocument = HydratedDocument<TransactionDoc>;
export const TransactionSchema = SchemaFactory.createForClass(TransactionDoc);
TransactionSchema.index(
  { userId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
);
TransactionSchema.index({ userId: 1, status: 1, transactionDate: -1, _id: -1 });
TransactionSchema.index({ userId: 1, destinationAccountId: 1 });

@Schema({ collection: 'ledger_entries', versionKey: false })
export class LedgerEntryDoc {
  @Prop({ type: Types.ObjectId, required: true }) userId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) transactionId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) accountId: Types.ObjectId;
  @Prop({ type: String, required: true, maxlength: 6 }) entrySide: EntrySide;
  @Prop({ required: true }) amount: string;
  @Prop({ required: true, maxlength: 3 }) currencyCode: string;
  @Prop({ type: Date, default: () => new Date() }) postedAt: Date;
  @Prop({ type: Types.ObjectId, default: null }) reversalOfEntryId: Types.ObjectId | null;
  @Prop({ required: true, maxlength: 100 }) idempotencyKey: string;
}
export type LedgerEntryDocument = HydratedDocument<LedgerEntryDoc>;
export const LedgerEntrySchema = SchemaFactory.createForClass(LedgerEntryDoc);
LedgerEntrySchema.index({ userId: 1, transactionId: 1 });
LedgerEntrySchema.index({ userId: 1, accountId: 1 });
LedgerEntrySchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
LedgerEntrySchema.index(
  { userId: 1, reversalOfEntryId: 1 },
  { unique: true, partialFilterExpression: { reversalOfEntryId: { $type: 'objectId' } } },
);
