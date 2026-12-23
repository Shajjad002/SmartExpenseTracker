import { AccountsService } from '../accounts/accounts.service';
import { DashboardController } from './dashboard.controller';
import { ITransactionRepository } from '../transactions/transaction.repository';
import { PlanningRepository } from './planning.repository';

describe('Dashboard summary', () => {
  it('separates currencies, excludes transfers and voids, and calculates budget thresholds', async () => {
    const items = [
      { transactionDate: new Date('2026-05-10Z'), status: 'Posted', transactionType: 'Expense', currencyCode: 'BDT', amount: '80.0000', categoryId: '1' },
      { transactionDate: new Date('2026-05-11Z'), status: 'Posted', transactionType: 'Income', currencyCode: 'USD', amount: '12.0000' },
      { transactionDate: new Date('2026-05-12Z'), status: 'Posted', transactionType: 'Transfer', currencyCode: 'BDT', amount: '50.0000' },
      { transactionDate: new Date('2026-05-13Z'), status: 'Voided', transactionType: 'Expense', currencyCode: 'BDT', amount: '20.0000' },
    ];
    const transactions = { list: jest.fn().mockResolvedValue({ items, total: 4, pageSize: 100 }) };
    const planning = { list: jest.fn().mockResolvedValue([{ id: '1', month: '2026-05', currency: 'BDT', target: '100', categoryId: '1', threshold: 80 }]) };
    const controller = new DashboardController({ list: jest.fn().mockResolvedValue([]) } as unknown as AccountsService, transactions as unknown as ITransactionRepository, planning as unknown as PlanningRepository);
    const result = await controller.summary({ userId: '7' } as never, '2026-05');
    expect(result.currencies).toEqual(expect.arrayContaining([
      expect.objectContaining({ currency: 'BDT', income: '0.0000', expense: '80.0000' }),
      expect.objectContaining({ currency: 'USD', income: '12.0000', expense: '0.0000' }),
    ]));
    expect(result.budgets[0]).toMatchObject({ spent: '80.0000', thresholdReached: true });
    expect(transactions.list).toHaveBeenCalledWith('7', expect.any(Object));
  });
});

