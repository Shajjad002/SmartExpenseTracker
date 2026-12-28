import { AccountsService } from '../accounts/accounts.service';
import { CategoriesService } from '../categories/categories.service';
import { DashboardController } from './dashboard.controller';
import { ITransactionRepository } from '../transactions/transaction.repository';
import { PlanningRepository } from './planning.repository';

describe('Dashboard summary', () => {
  const createController = () => {
    const items = [
      {
        transactionDate: new Date('2026-05-10Z'),
        status: 'Posted',
        transactionType: 'Expense',
        currencyCode: 'BDT',
        amount: '80.0000',
        categoryId: '1',
      },
      {
        transactionDate: new Date('2026-05-11Z'),
        status: 'Posted',
        transactionType: 'Income',
        currencyCode: 'USD',
        amount: '12.0000',
        categoryId: '2',
      },
      {
        transactionDate: new Date('2026-05-12Z'),
        status: 'Posted',
        transactionType: 'Transfer',
        currencyCode: 'BDT',
        amount: '50.0000',
        categoryId: null,
      },
      {
        transactionDate: new Date('2026-05-13Z'),
        status: 'Voided',
        transactionType: 'Expense',
        currencyCode: 'BDT',
        amount: '20.0000',
        categoryId: '1',
      },
      {
        transactionDate: new Date('2026-05-14Z'),
        status: 'Posted',
        transactionType: 'Expense',
        currencyCode: 'BDT',
        amount: '5.0000',
        categoryId: null,
      },
      {
        transactionDate: new Date('2026-04-10Z'),
        status: 'Posted',
        transactionType: 'Income',
        currencyCode: 'BDT',
        amount: '100.0000',
        categoryId: '2',
      },
      {
        transactionDate: new Date('2026-03-05Z'),
        status: 'Posted',
        transactionType: 'Expense',
        currencyCode: 'BDT',
        amount: '20.0000',
        categoryId: '1',
      },
    ];
    const transactions = {
      list: jest.fn().mockResolvedValue({ items, total: items.length, pageSize: 100 }),
    };
    const planning = {
      claimAlert: jest.fn().mockResolvedValue(undefined),
      readAlert: jest.fn().mockResolvedValue(true),
      list: jest.fn().mockResolvedValue([
        {
          id: '1',
          month: '2026-05',
          currency: 'BDT',
          target: '100',
          categoryId: '1',
          threshold: 80,
        },
      ]),
    };
    const accounts = {
      list: jest.fn().mockResolvedValue([
        { accountName: 'Wallet', currencyCode: 'BDT', currentBalance: '100.5000' },
        { accountName: 'Card', currencyCode: 'BDT', currentBalance: '-50.2500' },
        { accountName: 'Dollar wallet', currencyCode: 'USD', currentBalance: '12.3400' },
      ]),
    };
    const categories = {
      list: jest.fn().mockResolvedValue([
        { id: '1', name: 'Food', icon: 'restaurant', color: '#FF8A1F' },
        { id: '2', name: 'Salary', icon: 'payments', color: '#0E9F6E' },
      ]),
    };
    const controller = new DashboardController(
      accounts as unknown as AccountsService,
      transactions as unknown as ITransactionRepository,
      planning as unknown as PlanningRepository,
      categories as unknown as CategoriesService,
    );
    return { controller, transactions, accounts, categories };
  };

  it('separates currencies, excludes transfers and voids, and calculates budget thresholds', async () => {
    const { controller, transactions } = createController();
    const result = await controller.summary({ userId: '7' } as never, '2026-05');

    expect(result.currencies).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          currency: 'BDT',
          income: '0.0000',
          expense: '85.0000',
          netCashFlow: '-85.0000',
        }),
        expect.objectContaining({
          currency: 'USD',
          income: '12.0000',
          expense: '0.0000',
          netCashFlow: '12.0000',
        }),
      ]),
    );
    // The budget targets category "1" (Food only), so the uncategorised 5 is not counted.
    expect(result.budgets[0]).toMatchObject({ spent: '80.0000', thresholdReached: true });
    expect(transactions.list).toHaveBeenCalledWith('7', expect.any(Object));
  });

  it('claims a threshold alert once and exposes read state', async () => {
    const { controller } = createController();
    const result = await controller.summary({ userId: '7' } as never, '2026-05');
    expect(result.budgets[0].thresholdReached).toBe(true);
    const planning = (controller as unknown as { planning: PlanningRepository }).planning;
    expect(planning.claimAlert).toHaveBeenCalledWith('7', '1');
    await controller.readAlert({ userId: '7' } as never, '1');
    expect(planning.readAlert).toHaveBeenCalledWith('7', '1');
  });

  it('resolves category names and keeps income and expense breakdowns separate', async () => {
    const { controller, categories } = createController();
    const result = await controller.summary({ userId: '7' } as never, '2026-05');

    const bdt = result.currencies.find((c) => c.currency === 'BDT')!;
    expect(bdt.categories).toEqual([
      {
        categoryId: '1',
        name: 'Food',
        icon: 'restaurant',
        color: '#FF8A1F',
        amount: '80.0000',
      },
      { categoryId: null, name: 'Uncategorized', icon: null, color: null, amount: '5.0000' },
    ]);
    expect(bdt.incomeCategories).toEqual([]);

    const usd = result.currencies.find((c) => c.currency === 'USD')!;
    expect(usd.categories).toEqual([]);
    expect(usd.incomeCategories[0]).toMatchObject({ categoryId: '2', name: 'Salary' });
    expect(categories.list).toHaveBeenCalledWith('7', { includeArchived: true });
  });

  it('returns one balance per currency without converting between currencies', async () => {
    const { controller } = createController();
    const result = await controller.summary({ userId: '7' } as never, '2026-05');

    expect(result.balances).toEqual([
      { currency: 'BDT', balance: '50.2500' },
      { currency: 'USD', balance: '12.3400' },
    ]);
  });

  it('builds a continuous six-month trend per active currency', async () => {
    const { controller } = createController();
    const result = await controller.summary({ userId: '7' } as never, '2026-05');

    const bdtTrend = result.trend.filter((t) => t.currency === 'BDT');
    expect(bdtTrend.map((t) => t.month)).toEqual([
      '2025-12',
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
    ]);
    expect(bdtTrend.find((t) => t.month === '2026-05')).toMatchObject({
      income: '0.0000',
      expense: '85.0000',
      netCashFlow: '-85.0000',
    });
    expect(bdtTrend.find((t) => t.month === '2026-04')).toMatchObject({
      income: '100.0000',
      expense: '0.0000',
      netCashFlow: '100.0000',
    });
    expect(bdtTrend.find((t) => t.month === '2026-01')).toMatchObject({
      income: '0.0000',
      expense: '0.0000',
      netCashFlow: '0.0000',
    });
    expect(result.trend.filter((t) => t.currency === 'USD')).toHaveLength(6);
  });

  it('rejects an invalid month', async () => {
    const { controller } = createController();
    await expect(controller.summary({ userId: '7' } as never, '2026-13')).rejects.toThrow(
      'Invalid month.',
    );
  });
});
