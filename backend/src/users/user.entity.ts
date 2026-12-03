import { Column, Entity, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';

@Entity('Users')
export class UserEntity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ type: 'nvarchar', length: 200 }) fullName: string;
  @Column({ type: 'nvarchar', length: 320 }) email: string;
  @Column({ type: 'nvarchar', length: 320 }) normalizedEmail: string;
  @Column({ type: 'nvarchar', length: 100 }) passwordHash: string;
  @Column({ type: 'bit', default: true }) isActive: boolean;
  @Column({ type: 'datetime2', nullable: true }) emailVerifiedAt: Date | null;
  @Column({ type: 'int', default: 0 }) failedLoginCount: number;
  @Column({ type: 'datetime2', nullable: true }) lockoutEndAt: Date | null;
  @Column({ type: 'datetime2', default: () => 'SYSUTCDATETIME()', update: false }) createdAt: Date;
  @Column({ type: 'datetime2', nullable: true }) updatedAt: Date | null;
  @Column({ type: 'bit', default: false }) isDeleted: boolean;
}

@Entity('UserSettings')
export class UserSettingsEntity {
  @PrimaryColumn({ type: 'bigint' }) userId: string;
  @Column({ type: 'char', length: 3, default: 'BDT' }) currencyCode: string;
  @Column({ type: 'nvarchar', length: 10, default: 'en-BD' }) locale: string;
  @Column({ type: 'nvarchar', length: 10, default: 'en' }) language: string;
  @Column({ type: 'nvarchar', length: 10, default: 'system' }) theme: string;
  @Column({ type: 'nvarchar', length: 64, default: 'Asia/Dhaka' }) timeZone: string;
  @Column({ type: 'datetime2', default: () => 'SYSUTCDATETIME()', update: false }) createdAt: Date;
  @Column({ type: 'datetime2', nullable: true }) updatedAt: Date | null;
}
