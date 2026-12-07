import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type {
  RefreshTokenEntity,
  UserTokenEntity,
  UserTokenPurpose,
} from '../../auth/auth-token.entities';
import {
  IRefreshTokenRepository,
  IUserTokenRepository,
  NewRefreshToken,
  NewUserToken,
} from '../../auth/auth-token.repositories';
import { toRefreshToken, toUserToken } from './mappers';
import { toObjectId } from './mongo.util';
import { RefreshTokenDoc, RefreshTokenDocument, UserTokenDoc, UserTokenDocument } from './schemas';

@Injectable()
export class MongoRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(
    @InjectModel(RefreshTokenDoc.name) private readonly repo: Model<RefreshTokenDocument>,
  ) {}

  async create(data: NewRefreshToken): Promise<RefreshTokenEntity> {
    const userId = toObjectId(data.userId);
    if (!userId) throw new Error('Invalid userId');
    const created = await this.repo.create({ ...data, userId, createdAt: new Date() });
    return toRefreshToken(created.toObject());
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenEntity | null> {
    const doc = await this.repo.findOne({ tokenHash }).lean().exec();
    return doc ? toRefreshToken(doc) : null;
  }

  async revoke(id: string): Promise<boolean> {
    const oid = toObjectId(id);
    if (!oid) return false;
    const res = await this.repo
      .updateOne({ _id: oid, revokedAt: null }, { $set: { revokedAt: new Date() } })
      .exec();
    return res.modifiedCount > 0;
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.repo
      .updateMany({ familyId, revokedAt: null }, { $set: { revokedAt: new Date() } })
      .exec();
  }

  async revokeAllForUser(userId: string): Promise<void> {
    const oid = toObjectId(userId);
    if (!oid) return;
    await this.repo
      .updateMany({ userId: oid, revokedAt: null }, { $set: { revokedAt: new Date() } })
      .exec();
  }
}

@Injectable()
export class MongoUserTokenRepository implements IUserTokenRepository {
  constructor(@InjectModel(UserTokenDoc.name) private readonly repo: Model<UserTokenDocument>) {}

  async create(data: NewUserToken): Promise<UserTokenEntity> {
    const userId = toObjectId(data.userId);
    if (!userId) throw new Error('Invalid userId');
    const created = await this.repo.create({ ...data, userId, createdAt: new Date() });
    return toUserToken(created.toObject());
  }

  async findValid(tokenHash: string, purpose: UserTokenPurpose): Promise<UserTokenEntity | null> {
    const doc = await this.repo
      .findOne({ tokenHash, purpose, usedAt: null, expiresAt: { $gt: new Date() } })
      .lean()
      .exec();
    return doc ? toUserToken(doc) : null;
  }

  async consume(id: string): Promise<boolean> {
    const oid = toObjectId(id);
    if (!oid) return false;
    const res = await this.repo
      .updateOne({ _id: oid, usedAt: null }, { $set: { usedAt: new Date() } })
      .exec();
    return res.modifiedCount > 0;
  }

  async invalidateAll(userId: string, purpose: UserTokenPurpose): Promise<void> {
    const oid = toObjectId(userId);
    if (!oid) return;
    await this.repo
      .updateMany({ userId: oid, purpose, usedAt: null }, { $set: { usedAt: new Date() } })
      .exec();
  }
}
