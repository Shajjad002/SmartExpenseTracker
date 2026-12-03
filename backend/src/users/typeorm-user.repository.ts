import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import {
  DuplicateEmailError,
  IUserRepository,
  NewUser,
  SettingsPatch,
  UserPatch,
} from './user.repository';
import { UserEntity, UserSettingsEntity } from './user.entity';

const SQL_SERVER_UNIQUE_VIOLATIONS = [2601, 2627];

@Injectable()
export class TypeOrmUserRepository implements IUserRepository {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(UserSettingsEntity) private readonly settings: Repository<UserSettingsEntity>,
    private readonly dataSource: DataSource,
  ) {}

  findById(id: string) {
    return this.users.findOne({ where: { id, isDeleted: false } });
  }

  findByNormalizedEmail(normalizedEmail: string) {
    return this.users.findOne({ where: { normalizedEmail, isDeleted: false } });
  }

  async createWithSettings(data: NewUser): Promise<UserEntity> {
    try {
      return await this.dataSource.transaction(async (m) => {
        const user = await m.save(UserEntity, m.create(UserEntity, data));
        await m.save(UserSettingsEntity, m.create(UserSettingsEntity, { userId: user.id }));
        return user;
      });
    } catch (e) {
      const num = (e as { driverError?: { number?: number } }).driverError?.number;
      if (
        e instanceof QueryFailedError &&
        num !== undefined &&
        SQL_SERVER_UNIQUE_VIOLATIONS.includes(num)
      ) {
        throw new DuplicateEmailError();
      }
      throw e;
    }
  }

  async update(id: string, patch: UserPatch): Promise<void> {
    await this.users.update({ id }, { ...patch, updatedAt: new Date() });
  }

  getSettings(userId: string) {
    return this.settings.findOne({ where: { userId } });
  }

  async updateSettings(userId: string, patch: SettingsPatch) {
    if (Object.keys(patch).length)
      await this.settings.update({ userId }, { ...patch, updatedAt: new Date() });
    return this.getSettings(userId);
  }
}
