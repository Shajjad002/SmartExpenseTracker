import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model } from 'mongoose';
import { isUniqueViolation } from '../../common/persistence-errors';
import type { UserEntity, UserSettingsEntity } from '../../users/user.entity';
import {
  DuplicateEmailError,
  IUserRepository,
  NewUser,
  SettingsPatch,
  UserPatch,
} from '../../users/user.repository';
import { toUser, toUserSettings } from './mappers';
import { toObjectId } from './mongo.util';
import { UserDoc, UserDocument, UserSettingsDoc, UserSettingsDocument } from './schemas';

@Injectable()
export class MongoUserRepository implements IUserRepository {
  constructor(
    @InjectModel(UserDoc.name) private readonly users: Model<UserDocument>,
    @InjectModel(UserSettingsDoc.name) private readonly settings: Model<UserSettingsDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async findById(id: string): Promise<UserEntity | null> {
    const oid = toObjectId(id);
    if (!oid) return null;
    const doc = await this.users.findOne({ _id: oid, isDeleted: false }).lean().exec();
    return doc ? toUser(doc) : null;
  }

  async findByNormalizedEmail(normalizedEmail: string): Promise<UserEntity | null> {
    const doc = await this.users.findOne({ normalizedEmail, isDeleted: false }).lean().exec();
    return doc ? toUser(doc) : null;
  }

  async createWithSettings(data: NewUser): Promise<UserEntity> {
    const session = await this.connection.startSession();
    try {
      let created: UserEntity | null = null;
      await session.withTransaction(async () => {
        const [user] = await this.users.create([{ ...data, createdAt: new Date() }], { session });
        await this.settings.create([{ userId: user._id, createdAt: new Date() }], { session });
        created = toUser(user.toObject());
      });
      return created!;
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateEmailError();
      throw e;
    } finally {
      await session.endSession();
    }
  }

  async update(id: string, patch: UserPatch): Promise<void> {
    const oid = toObjectId(id);
    if (!oid) return;
    await this.users.updateOne({ _id: oid }, { $set: { ...patch, updatedAt: new Date() } }).exec();
  }

  async getSettings(userId: string): Promise<UserSettingsEntity | null> {
    const oid = toObjectId(userId);
    if (!oid) return null;
    const doc = await this.settings.findOne({ userId: oid }).lean().exec();
    return doc ? toUserSettings(doc) : null;
  }

  async updateSettings(userId: string, patch: SettingsPatch): Promise<UserSettingsEntity | null> {
    const oid = toObjectId(userId);
    if (!oid) return null;
    if (Object.keys(patch).length) {
      await this.settings
        .updateOne({ userId: oid }, { $set: { ...patch, updatedAt: new Date() } })
        .exec();
    }
    return this.getSettings(userId);
  }

  async listForAdmin(search: string, page: number, pageSize: number) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = {
      isDeleted: false,
      ...(search
        ? {
            $or: [
              { fullName: { $regex: escaped, $options: 'i' } },
              { email: { $regex: escaped, $options: 'i' } },
            ],
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.users
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean()
        .exec(),
      this.users.countDocuments(filter).exec(),
    ]);
    return {
      total,
      items: rows.map((user) => ({
        id: String(user._id),
        fullName: user.fullName,
        email: user.email,
        emailVerified: !!user.emailVerifiedAt,
        isActive: user.isActive,
        createdAt: user.createdAt,
      })),
    };
  }

  async adminUserCounts() {
    const [total, active, verified] = await Promise.all([
      this.users.countDocuments({ isDeleted: false }).exec(),
      this.users.countDocuments({ isDeleted: false, isActive: true }).exec(),
      this.users.countDocuments({ isDeleted: false, emailVerifiedAt: { $ne: null } }).exec(),
    ]);
    return { total, active, verified };
  }
}
