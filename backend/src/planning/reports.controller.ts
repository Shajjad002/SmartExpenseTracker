import { BadRequestException, Controller, Get, Inject, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, Matches } from 'class-validator';
import type { Response } from 'express';
import { CategoriesService } from '../categories/categories.service';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import { fromScaled, toScaled } from '../common/decimal.util';
import {
  ITransactionRepository,
  TRANSACTION_REPOSITORY,
} from '../transactions/transaction.repository';
import type { TransactionEntity } from '../transactions/transaction.entity';

type Period = 'day' | 'month' | 'year';

export class ReportQuery {
  @Matches(/^\d{4}-\d{2}-\d{2}$/) from: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) to: string;
  @IsIn(['day', 'month', 'year']) period: Period;
}

export function reportRange(from: string, to: string) {
  const parse = (value: string) => {
    const date = new Date(value + 'T00:00:00.000Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value)
      throw new BadRequestException('Invalid report date.');
    return date;
  };
  const start = parse(from);
  const last = parse(to);
  if (last < start || last.getTime() - start.getTime() > 1830 * 86400000)
    throw new BadRequestException('Report range must be ordered and at most 1831 days.');
  return { start, last, end: new Date(last.getTime() + 86400000) };
}

export function aggregateReport(
  transactions: TransactionEntity[],
  period: Period,
  categories: Map<string, string>,
) {
  const groups = new Map<
    string,
    {
      period: string;
      currency: string;
      income: bigint;
      expense: bigint;
      categories: Map<string, { name: string; type: 'Income' | 'Expense'; amount: bigint }>;
    }
  >();
  for (const tx of transactions) {
    if (tx.status !== 'Posted' || tx.transactionType === 'Transfer' || tx.isDeleted) continue;
    const day = new Date(tx.transactionDate).toISOString();
    const bucket = day.slice(0, period === 'day' ? 10 : period === 'month' ? 7 : 4);
    const key = bucket + ':' + tx.currencyCode;
    const group = groups.get(key) ?? {
      period: bucket,
      currency: tx.currencyCode,
      income: 0n,
      expense: 0n,
      categories: new Map(),
    };
    const value = toScaled(String(tx.amount));
    if (tx.transactionType === 'Income') group.income += value;
    else group.expense += value;
    const categoryKey = tx.transactionType + ':' + (tx.categoryId ?? '');
    const category = group.categories.get(categoryKey) ?? {
      name: categories.get(String(tx.categoryId)) ?? 'Uncategorized',
      type: tx.transactionType,
      amount: 0n,
    };
    category.amount += value;
    group.categories.set(categoryKey, category);
    groups.set(key, group);
  }
  return [...groups.values()]
    .sort((a, b) => a.period.localeCompare(b.period) || a.currency.localeCompare(b.currency))
    .map((g) => ({
      period: g.period,
      currency: g.currency,
      income: fromScaled(g.income),
      expense: fromScaled(g.expense),
      net: fromScaled(g.income - g.expense),
      categories: [...g.categories.values()].map((c) => ({ ...c, amount: fromScaled(c.amount) })),
    }));
}

export function reportCsv(rows: ReturnType<typeof aggregateReport>) {
  const cell = (value: string) => {
    // Prevent spreadsheet applications from interpreting category names as formulas.
    const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? "'" + value : value;
    return '"' + safe.replace(/"/g, '""') + '"';
  };
  return [
    ['Period', 'Currency', 'Type', 'Category', 'Amount'].map(cell).join(','),
    ...rows.flatMap((row) =>
      row.categories.map((c) =>
        [row.period, row.currency, c.type, c.name, c.amount].map(cell).join(','),
      ),
    ),
  ].join('\r\n');
}

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: ITransactionRepository,
    private readonly categories: CategoriesService,
  ) {}

  private async build(userId: string, query: ReportQuery) {
    const { start, last, end } = reportRange(query.from, query.to);
    const items: TransactionEntity[] = [];
    let page = 1;
    while (true) {
      const result = await this.transactions.list(userId, {
        from: start.toISOString(),
        to: last.toISOString(),
        page,
        pageSize: 100,
      });
      items.push(
        ...result.items.filter((tx) => {
          const date = new Date(tx.transactionDate);
          return date >= start && date < end;
        }),
      );
      if (page * result.pageSize >= result.total || !result.items.length) break;
      page++;
    }
    const categories = await this.categories.list(userId, { includeArchived: true });
    return {
      from: query.from,
      to: query.to,
      period: query.period,
      rows: aggregateReport(
        items,
        query.period,
        new Map(categories.map((c) => [String(c.id), c.name])),
      ),
    };
  }

  @Get()
  report(@CurrentUser() user: AuthUser, @Query() query: ReportQuery) {
    return this.build(user.userId, query);
  }

  @Get('export')
  async export(
    @CurrentUser() user: AuthUser,
    @Query() query: ReportQuery,
    @Res({ passthrough: true }) response: Response,
  ) {
    const report = await this.build(user.userId, query);
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    response.setHeader('Content-Disposition', 'attachment; filename="expense-report.csv"');
    return reportCsv(report.rows);
  }
}
