import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type UserTokenPurpose = 'EmailVerification' | 'PasswordReset';

@Entity('RefreshTokens')
export class RefreshTokenEntity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ type: 'bigint' }) userId: string;
  /** SHA-256 of the opaque token; the raw token is never stored. */
  @Column({ type: 'char', length: 64 }) tokenHash: string;
  /** All tokens rotated from one login share a family, so reuse can revoke the whole chain. */
  @Column({ type: 'varchar', length: 36 }) familyId: string;
  @Column({ type: 'datetime2' }) expiresAt: Date;
  @Column({ type: 'datetime2', nullable: true }) revokedAt: Date | null;
  @Column({ type: 'varchar', length: 64, nullable: true }) createdByIp: string | null;
  @Column({ type: 'nvarchar', length: 256, nullable: true }) userAgent: string | null;
  @Column({ type: 'datetime2', default: () => 'SYSUTCDATETIME()', update: false }) createdAt: Date;
}

@Entity('UserTokens')
export class UserTokenEntity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ type: 'bigint' }) userId: string;
  @Column({ type: 'varchar', length: 30 }) purpose: UserTokenPurpose;
  @Column({ type: 'char', length: 64 }) tokenHash: string;
  @Column({ type: 'datetime2' }) expiresAt: Date;
  @Column({ type: 'datetime2', nullable: true }) usedAt: Date | null;
  @Column({ type: 'datetime2', default: () => 'SYSUTCDATETIME()', update: false }) createdAt: Date;
}
