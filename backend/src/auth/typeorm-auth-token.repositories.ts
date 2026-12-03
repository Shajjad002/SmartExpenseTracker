import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { RefreshTokenEntity, UserTokenEntity, UserTokenPurpose } from './auth-token.entities';
import {
  IRefreshTokenRepository,
  IUserTokenRepository,
  NewRefreshToken,
  NewUserToken,
} from './auth-token.repositories';

@Injectable()
export class TypeOrmRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(
    @InjectRepository(RefreshTokenEntity) private readonly repo: Repository<RefreshTokenEntity>,
  ) {}

  create(data: NewRefreshToken) {
    return this.repo.save(this.repo.create(data));
  }
  findByHash(tokenHash: string) {
    return this.repo.findOne({ where: { tokenHash } });
  }
  async revoke(id: string) {
    const r = await this.repo.update({ id, revokedAt: IsNull() }, { revokedAt: new Date() });
    return (r.affected ?? 0) > 0;
  }
  async revokeFamily(familyId: string) {
    await this.repo.update({ familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }
  async revokeAllForUser(userId: string) {
    await this.repo.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }
}

@Injectable()
export class TypeOrmUserTokenRepository implements IUserTokenRepository {
  constructor(
    @InjectRepository(UserTokenEntity) private readonly repo: Repository<UserTokenEntity>,
  ) {}

  create(data: NewUserToken) {
    return this.repo.save(this.repo.create(data));
  }
  findValid(tokenHash: string, purpose: UserTokenPurpose) {
    return this.repo.findOne({
      where: { tokenHash, purpose, usedAt: IsNull(), expiresAt: MoreThan(new Date()) },
    });
  }
  async consume(id: string) {
    const r = await this.repo.update({ id, usedAt: IsNull() }, { usedAt: new Date() });
    return (r.affected ?? 0) > 0;
  }
  async invalidateAll(userId: string, purpose: UserTokenPurpose) {
    await this.repo.update({ userId, purpose, usedAt: IsNull() }, { usedAt: new Date() });
  }
}
