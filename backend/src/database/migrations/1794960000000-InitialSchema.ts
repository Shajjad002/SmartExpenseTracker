import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1794960000000 implements MigrationInterface {
  name = 'InitialSchema1794960000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE Users (
        Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
        FullName NVARCHAR(200) NOT NULL,
        Email NVARCHAR(320) NOT NULL,
        NormalizedEmail NVARCHAR(320) NOT NULL,
        PasswordHash NVARCHAR(100) NOT NULL,
        IsActive BIT NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT 1,
        EmailVerifiedAt DATETIME2 NULL,
        FailedLoginCount INT NOT NULL CONSTRAINT DF_Users_Failed DEFAULT 0,
        LockoutEndAt DATETIME2 NULL,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL,
        IsDeleted BIT NOT NULL CONSTRAINT DF_Users_IsDeleted DEFAULT 0
      )`);
    await q.query(`CREATE UNIQUE INDEX UX_Users_NormalizedEmail ON Users (NormalizedEmail)`);

    await q.query(`
      CREATE TABLE UserSettings (
        UserId BIGINT NOT NULL CONSTRAINT PK_UserSettings PRIMARY KEY
          CONSTRAINT FK_UserSettings_Users REFERENCES Users(Id),
        CurrencyCode CHAR(3) NOT NULL CONSTRAINT DF_UserSettings_Cur DEFAULT 'BDT',
        Locale NVARCHAR(10) NOT NULL CONSTRAINT DF_UserSettings_Locale DEFAULT 'en-BD',
        Language NVARCHAR(10) NOT NULL CONSTRAINT DF_UserSettings_Lang DEFAULT 'en',
        Theme NVARCHAR(10) NOT NULL CONSTRAINT DF_UserSettings_Theme DEFAULT 'system',
        TimeZone NVARCHAR(64) NOT NULL CONSTRAINT DF_UserSettings_Tz DEFAULT 'Asia/Dhaka',
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_UserSettings_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT CK_UserSettings_Theme CHECK (Theme IN ('light','dark','system'))
      )`);

    await q.query(`
      CREATE TABLE Accounts (
        Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Accounts PRIMARY KEY,
        UserId BIGINT NOT NULL CONSTRAINT FK_Accounts_Users REFERENCES Users(Id),
        AccountName NVARCHAR(120) NOT NULL,
        AccountType VARCHAR(20) NOT NULL,
        CurrencyCode CHAR(3) NOT NULL,
        OpeningBalance DECIMAL(19,4) NOT NULL CONSTRAINT DF_Accounts_Opening DEFAULT 0,
        IsActive BIT NOT NULL CONSTRAINT DF_Accounts_IsActive DEFAULT 1,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Accounts_CreatedAt DEFAULT SYSUTCDATETIME(),
        CreatedBy BIGINT NULL,
        UpdatedAt DATETIME2 NULL,
        UpdatedBy BIGINT NULL,
        IsDeleted BIT NOT NULL CONSTRAINT DF_Accounts_IsDeleted DEFAULT 0,
        RowVersion INT NOT NULL CONSTRAINT DF_Accounts_RowVersion DEFAULT 1,
        CONSTRAINT CK_Accounts_Type CHECK (AccountType IN ('Cash','Bank','Wallet','CreditCard'))
      )`);
    await q.query(`CREATE INDEX IX_Accounts_UserId ON Accounts (UserId)`);

    await q.query(`
      CREATE TABLE Categories (
        Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Categories PRIMARY KEY,
        UserId BIGINT NULL CONSTRAINT FK_Categories_Users REFERENCES Users(Id),
        Name NVARCHAR(100) NOT NULL,
        Type VARCHAR(10) NOT NULL,
        Icon NVARCHAR(50) NULL,
        Color VARCHAR(9) NULL,
        IsSystem BIT NOT NULL CONSTRAINT DF_Categories_IsSystem DEFAULT 0,
        IsActive BIT NOT NULL CONSTRAINT DF_Categories_IsActive DEFAULT 1,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Categories_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT CK_Categories_Type CHECK (Type IN ('Income','Expense')),
        CONSTRAINT CK_Categories_Owner CHECK ((IsSystem = 1 AND UserId IS NULL) OR (IsSystem = 0 AND UserId IS NOT NULL))
      )`);
    await q.query(`CREATE INDEX IX_Categories_UserId ON Categories (UserId)`);

    await q.query(`
      CREATE TABLE Transactions (
        Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Transactions PRIMARY KEY,
        UserId BIGINT NOT NULL CONSTRAINT FK_Transactions_Users REFERENCES Users(Id),
        AccountId BIGINT NOT NULL CONSTRAINT FK_Transactions_Accounts REFERENCES Accounts(Id),
        DestinationAccountId BIGINT NULL CONSTRAINT FK_Transactions_DestAccounts REFERENCES Accounts(Id),
        CategoryId BIGINT NULL CONSTRAINT FK_Transactions_Categories REFERENCES Categories(Id),
        TransactionType VARCHAR(10) NOT NULL,
        Amount DECIMAL(19,4) NOT NULL,
        CurrencyCode CHAR(3) NOT NULL,
        DestinationAmount DECIMAL(19,4) NULL,
        ExchangeRate DECIMAL(19,8) NULL,
        ExchangeRateAt DATETIME2 NULL,
        TransactionDate DATETIME2 NOT NULL,
        Description NVARCHAR(500) NULL,
        ReferenceNumber NVARCHAR(100) NULL,
        Status VARCHAR(10) NOT NULL CONSTRAINT DF_Transactions_Status DEFAULT 'Posted',
        IdempotencyKey NVARCHAR(100) NULL,
        CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Transactions_CreatedAt DEFAULT SYSUTCDATETIME(),
        CreatedBy BIGINT NULL,
        UpdatedAt DATETIME2 NULL,
        UpdatedBy BIGINT NULL,
        IsDeleted BIT NOT NULL CONSTRAINT DF_Transactions_IsDeleted DEFAULT 0,
        RowVersion INT NOT NULL CONSTRAINT DF_Transactions_RowVersion DEFAULT 1,
        CONSTRAINT CK_Transactions_Type CHECK (TransactionType IN ('Income','Expense','Transfer')),
        CONSTRAINT CK_Transactions_Status CHECK (Status IN ('Posted','Voided')),
        CONSTRAINT CK_Transactions_Amount CHECK (Amount > 0),
        CONSTRAINT CK_Transactions_Transfer CHECK (
          TransactionType <> 'Transfer' OR (DestinationAccountId IS NOT NULL AND DestinationAccountId <> AccountId))
      )`);
    await q.query(
      `CREATE INDEX IX_Transactions_User_Date ON Transactions (UserId, TransactionDate)`,
    );
    await q.query(
      `CREATE INDEX IX_Transactions_User_Account_Date ON Transactions (UserId, AccountId, TransactionDate)`,
    );
    await q.query(
      `CREATE INDEX IX_Transactions_User_Category_Date ON Transactions (UserId, CategoryId, TransactionDate)`,
    );
    await q.query(
      `CREATE UNIQUE INDEX UX_Transactions_User_Idempotency ON Transactions (UserId, IdempotencyKey) WHERE IdempotencyKey IS NOT NULL`,
    );

    await q.query(`
      CREATE TABLE LedgerEntries (
        Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LedgerEntries PRIMARY KEY,
        UserId BIGINT NOT NULL CONSTRAINT FK_Ledger_Users REFERENCES Users(Id),
        TransactionId BIGINT NOT NULL CONSTRAINT FK_Ledger_Transactions REFERENCES Transactions(Id),
        AccountId BIGINT NOT NULL CONSTRAINT FK_Ledger_Accounts REFERENCES Accounts(Id),
        EntrySide VARCHAR(6) NOT NULL,
        Amount DECIMAL(19,4) NOT NULL,
        CurrencyCode CHAR(3) NOT NULL,
        PostedAt DATETIME2 NOT NULL CONSTRAINT DF_Ledger_PostedAt DEFAULT SYSUTCDATETIME(),
        ReversalOfEntryId BIGINT NULL CONSTRAINT FK_Ledger_Reversal REFERENCES LedgerEntries(Id),
        IdempotencyKey NVARCHAR(100) NOT NULL,
        CONSTRAINT CK_Ledger_Side CHECK (EntrySide IN ('Debit','Credit')),
        CONSTRAINT CK_Ledger_Amount CHECK (Amount > 0)
      )`);
    await q.query(
      `CREATE INDEX IX_Ledger_User_Account_PostedAt ON LedgerEntries (UserId, AccountId, PostedAt)`,
    );
    await q.query(`CREATE INDEX IX_Ledger_TransactionId ON LedgerEntries (TransactionId)`);
    await q.query(
      `CREATE UNIQUE INDEX UX_Ledger_User_Idempotency ON LedgerEntries (UserId, IdempotencyKey)`,
    );
    // The ledger is append-only: corrections are reversal entries, never edits.
    await q.query(`
      CREATE TRIGGER TR_LedgerEntries_Immutable ON LedgerEntries INSTEAD OF UPDATE, DELETE AS
      BEGIN
        THROW 50001, 'LedgerEntries are immutable. Post a reversal entry instead.', 1;
      END`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TRIGGER IF EXISTS TR_LedgerEntries_Immutable`);
    for (const t of [
      'LedgerEntries',
      'Transactions',
      'Categories',
      'Accounts',
      'UserSettings',
      'Users',
    ]) {
      await q.query(`DROP TABLE IF EXISTS ${t}`);
    }
  }
}
