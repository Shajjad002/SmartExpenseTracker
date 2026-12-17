import { MigrationInterface, QueryRunner } from 'typeorm';

export class TransactionReceipts1794960005000 implements MigrationInterface {
  name = 'TransactionReceipts1794960005000';
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE [Transactions] ADD [ReceiptStorageKey] varchar(64) NULL, [ReceiptContentType] varchar(20) NULL, [ReceiptFileName] nvarchar(160) NULL`,
    );
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE [Transactions] DROP COLUMN [ReceiptStorageKey], [ReceiptContentType], [ReceiptFileName]`,
    );
  }
}
