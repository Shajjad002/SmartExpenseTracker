import { MigrationInterface, QueryRunner } from 'typeorm';
export class BudgetAlerts1794960008000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(
      'ALTER TABLE [PlanningItems] ADD [AlertTriggeredAt] datetime2 NULL, [AlertReadAt] datetime2 NULL',
    );
  }
  async down(runner: QueryRunner) {
    await runner.query('ALTER TABLE [PlanningItems] DROP COLUMN [AlertTriggeredAt], [AlertReadAt]');
  }
}
