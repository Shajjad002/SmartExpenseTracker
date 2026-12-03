import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuthTokens1794960001000 implements MigrationInterface {
  name = 'AuthTokens1794960001000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE RefreshTokens (
        Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_RefreshTokens PRIMARY KEY,
        UserId BIGINT NOT NULL CONSTRAINT FK_RefreshTokens_Users REFERENCES Users(Id),
        TokenHash CHAR(64) NOT NULL,
        FamilyId VARCHAR(36) NOT NULL,
        ExpiresAt DATETIME2 NOT NULL,
        RevokedAt DATETIME2 NULL,
        CreatedByIp VARCHAR(64) NULL,
        UserAgent NVARCHAR(256) NULL,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_RefreshTokens_CreatedAt DEFAULT SYSUTCDATETIME()
      )`);
    await q.query(`CREATE UNIQUE INDEX UX_RefreshTokens_TokenHash ON RefreshTokens (TokenHash)`);
    await q.query(`CREATE INDEX IX_RefreshTokens_User ON RefreshTokens (UserId)`);
    await q.query(`CREATE INDEX IX_RefreshTokens_Family ON RefreshTokens (FamilyId)`);

    await q.query(`
      CREATE TABLE UserTokens (
        Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_UserTokens PRIMARY KEY,
        UserId BIGINT NOT NULL CONSTRAINT FK_UserTokens_Users REFERENCES Users(Id),
        Purpose VARCHAR(30) NOT NULL,
        TokenHash CHAR(64) NOT NULL,
        ExpiresAt DATETIME2 NOT NULL,
        UsedAt DATETIME2 NULL,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_UserTokens_CreatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT CK_UserTokens_Purpose CHECK (Purpose IN ('EmailVerification','PasswordReset'))
      )`);
    await q.query(`CREATE UNIQUE INDEX UX_UserTokens_TokenHash ON UserTokens (TokenHash)`);
    await q.query(`CREATE INDEX IX_UserTokens_User_Purpose ON UserTokens (UserId, Purpose)`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS UserTokens`);
    await q.query(`DROP TABLE IF EXISTS RefreshTokens`);
  }
}
