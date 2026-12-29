import { MigrationInterface, QueryRunner } from 'typeorm';

export class GoalContributions1794960009000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE [PlanningItems] ADD [ContributionLog] nvarchar(max) NULL');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE [PlanningItems] DROP COLUMN [ContributionLog]');
  }
}
