import { BadRequestException } from '@nestjs/common';
import type { TransactionEntity } from '../transactions/transaction.entity';
import type { ITransactionRepository } from '../transactions/transaction.repository';
import type { CategoriesService } from '../categories/categories.service';
import { aggregateReport, reportCsv, reportRange, ReportsController } from './reports.controller';

function transaction(overrides: Partial<TransactionEntity> = {}): TransactionEntity {
  return {
    transactionDate: new Date('2026-02-28T23:59:59.999Z'),
    transactionType: 'Expense',
    status: 'Posted',
    currencyCode: 'USD',
    amount: '10.1234',
    categoryId: '1',
    isDeleted: false,
    ...overrides,
  } as TransactionEntity;
}

describe('period reports', () => {
  it('loads all pages for the authenticated owner and includes the final day', async () => {
    const list = jest
      .fn()
      .mockResolvedValueOnce({ items: [transaction()], pageSize: 100, total: 101 })
      .mockResolvedValueOnce({
        items: [transaction({ transactionDate: new Date('2026-03-01T00:00:00Z') })],
        pageSize: 100,
        total: 101,
      });
    const categories = { list: jest.fn().mockResolvedValue([{ id: '1', name: 'Food' }]) };
    const controller = new ReportsController(
      { list } as unknown as ITransactionRepository,
      categories as unknown as CategoriesService,
    );
    const report = await controller.report(
      { userId: '42' } as Parameters<ReportsController['report']>[0],
      { from: '2026-02-01', to: '2026-02-28', period: 'day' },
    );
    expect(list).toHaveBeenCalledTimes(2);
    expect(list.mock.calls[0][0]).toBe('42');
    expect(report.rows).toHaveLength(1);
    expect(report.rows[0].period).toBe('2026-02-28');
  });
  it('validates real dates, leap days, ordering and range limits', () => {
    expect(reportRange('2024-02-29', '2024-03-01').end.toISOString()).toBe(
      '2024-03-02T00:00:00.000Z',
    );
    expect(() => reportRange('2025-02-29', '2025-03-01')).toThrow(BadRequestException);
    expect(() => reportRange('2026-03-01', '2026-02-28')).toThrow(BadRequestException);
    expect(() => reportRange('2020-01-01', '2026-01-01')).toThrow(BadRequestException);
  });

  it('separates currencies and periods and excludes transfers, voids and deleted records', () => {
    const rows = aggregateReport(
      [
        transaction(),
        transaction({ transactionType: 'Income', amount: '20.0001' }),
        transaction({ currencyCode: 'BDT', amount: '3' }),
        transaction({ transactionDate: new Date('2026-03-01T00:00:00Z'), amount: '2' }),
        transaction({ transactionType: 'Transfer' }),
        transaction({ status: 'Voided' }),
        transaction({ isDeleted: true }),
      ],
      'month',
      new Map([['1', 'Food']]),
    );
    expect(rows.map((r) => [r.period, r.currency])).toEqual([
      ['2026-02', 'BDT'],
      ['2026-02', 'USD'],
      ['2026-03', 'USD'],
    ]);
    expect(rows[1]).toMatchObject({
      income: '20.0001',
      expense: '10.1234',
      net: '9.8767',
      categories: [
        { name: 'Food', type: 'Expense', amount: '10.1234' },
        { name: 'Food', type: 'Income', amount: '20.0001' },
      ],
    });
    expect(aggregateReport([transaction()], 'day', new Map())[0].period).toBe('2026-02-28');
    expect(aggregateReport([transaction()], 'year', new Map())[0].period).toBe('2026');
  });

  it('escapes CSV quotes and spreadsheet formulas', () => {
    const rows = aggregateReport([transaction()], 'day', new Map([['1', '=SUM("x")']]));
    expect(reportCsv(rows)).toContain('=SUM');
    expect(reportCsv(rows)).toContain(String.fromCharCode(34, 39));
  });
});
