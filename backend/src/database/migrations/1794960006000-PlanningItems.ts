import { MigrationInterface, QueryRunner } from 'typeorm';

export class PlanningItems1794960006000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE [PlanningItems] (
      [Id] bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
      [UserId] bigint NOT NULL, [Kind] varchar(10) NOT NULL,
      [Name] nvarchar(100) NOT NULL, [Currency] varchar(3) NOT NULL,
      [Target] varchar(24) NOT NULL, [Saved] varchar(24) NOT NULL,
      [Month] varchar(7) NULL, [CreatedAt] datetime2 NOT NULL
    )`);
    await queryRunner.query(
      'CREATE INDEX [IX_PlanningItems_UserId_Kind] ON [PlanningItems] ([UserId], [Kind])',
    );
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE [PlanningItems]');
  }
}
