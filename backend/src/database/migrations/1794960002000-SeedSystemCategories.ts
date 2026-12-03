import { MigrationInterface, QueryRunner } from 'typeorm';

const EXPENSE: [string, string, string][] = [
  ['Food & Dining', 'restaurant', '#FF7043'],
  ['Transport', 'directions_bus', '#42A5F5'],
  ['Shopping', 'shopping_bag', '#AB47BC'],
  ['Bills & Utilities', 'receipt_long', '#26A69A'],
  ['Housing', 'home', '#8D6E63'],
  ['Health', 'local_hospital', '#EF5350'],
  ['Education', 'school', '#5C6BC0'],
  ['Entertainment', 'movie', '#FFCA28'],
  ['Travel', 'flight', '#29B6F6'],
  ['Other Expense', 'category', '#78909C'],
];
const INCOME: [string, string, string][] = [
  ['Salary', 'payments', '#66BB6A'],
  ['Business', 'storefront', '#26C6DA'],
  ['Investment', 'trending_up', '#9CCC65'],
  ['Gift', 'card_giftcard', '#EC407A'],
  ['Other Income', 'category', '#78909C'],
];

export class SeedSystemCategories1794960002000 implements MigrationInterface {
  name = 'SeedSystemCategories1794960002000';

  public async up(q: QueryRunner): Promise<void> {
    const rows = [...EXPENSE.map((r) => ['Expense', ...r]), ...INCOME.map((r) => ['Income', ...r])];
    for (const [type, name, icon, color] of rows) {
      await q.query(
        `IF NOT EXISTS (SELECT 1 FROM Categories WHERE IsSystem = 1 AND Name = @0 AND Type = @1)
           INSERT INTO Categories (UserId, Name, Type, Icon, Color, IsSystem) VALUES (NULL, @0, @1, @2, @3, 1)`,
        [name, type, icon, color],
      );
    }
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DELETE FROM Categories WHERE IsSystem = 1`);
  }
}
