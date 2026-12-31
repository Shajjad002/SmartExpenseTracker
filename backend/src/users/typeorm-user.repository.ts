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

  async listForAdmin(search: string, page: number, pageSize: number) {
    const query = this.users
      .createQueryBuilder('user')
      .where('user.isDeleted = :deleted', { deleted: false });
    if (search)
      query.andWhere('(user.fullName LIKE :search OR user.email LIKE :search)', {
        search: `%${search.replace(/[\u005B\u005D%_]/g, (c) => `[${c}]`)}%`,
      });
    const [rows, total] = await query
      .orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return {
      total,
      items: rows.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        emailVerified: !!user.emailVerifiedAt,
        isActive: user.isActive,
        createdAt: user.createdAt,
      })),
    };
  }

  async adminUserCounts() {
    const base = this.users
      .createQueryBuilder('user')
      .where('user.isDeleted = :deleted', { deleted: false });
    const [total, active, verified] = await Promise.all([
      base.clone().getCount(),
      base.clone().andWhere('user.isActive = :active', { active: true }).getCount(),
      base.clone().andWhere('user.emailVerifiedAt IS NOT NULL').getCount(),
    ]);
    return { total, active, verified };
  }
}
