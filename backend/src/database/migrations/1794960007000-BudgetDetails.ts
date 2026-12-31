import { MigrationInterface, QueryRunner } from 'typeorm';
export class BudgetDetails1794960007000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(
      'ALTER TABLE [PlanningItems] ADD [CategoryId] bigint NULL, [Threshold] int NOT NULL CONSTRAINT [DF_PlanningItems_Threshold] DEFAULT 80',
    );
  }
  async down(runner: QueryRunner) {
    await runner.query('ALTER TABLE [PlanningItems] DROP CONSTRAINT [DF_PlanningItems_Threshold]');
    await runner.query('ALTER TABLE [PlanningItems] DROP COLUMN [CategoryId], [Threshold]');
  }
}
