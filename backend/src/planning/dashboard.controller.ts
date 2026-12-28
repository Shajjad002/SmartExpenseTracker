import { ParseIdPipe } from '../common/id-param.pipe';
import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  Query,
  Patch,
  Param,
  NotFoundException,
} from '@nestjs/common';
import { AccountsService } from '../accounts/accounts.service';
import { CategoriesService } from '../categories/categories.service';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import {
  ITransactionRepository,
  TRANSACTION_REPOSITORY,
} from '../transactions/transaction.repository';
import { PLANNING_REPOSITORY, PlanningRepository } from './planning.repository';

type CategoryInfo = { name: string; icon: string | null; color: string | null };
type MonthTotals = {
  income: bigint;
  expense: bigint;
  incomeCategories: Map<string, bigint>;
  expenseCategories: Map<string, bigint>;
};
type TrendTotals = { month: string; currency: string; income: bigint; expense: bigint };

const UNCATEGORIZED = 'uncategorized';
const TREND_MONTHS = 6;

/** Converts an API decimal string (possibly negative, e.g. a credit-card balance) to 4-decimal units. */
function units(value: string | number): bigint {
  const raw = String(value).trim();
  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [whole = '0', fraction = ''] = unsigned.split('.');
  const scaled = BigInt(whole || '0') * 10000n + BigInt(fraction.padEnd(4, '0').slice(0, 4) || '0');
  return negative ? -scaled : scaled;
}

function amount(value: bigint): string {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  return `${negative ? '-' : ''}${abs / 10000n}.${(abs % 10000n).toString().padStart(4, '0')}`;
}

function breakdown(byCategory: Map<string, bigint>, categories: Map<string, CategoryInfo>) {
  return [...byCategory.entries()]
    .sort(([, a], [, b]) => (a === b ? 0 : a > b ? -1 : 1))
    .map(([categoryId, value]) => {
      const isUncategorized = categoryId === UNCATEGORIZED;
      const category = isUncategorized ? undefined : categories.get(categoryId);
      return {
        categoryId: isUncategorized ? null : categoryId,
        name: category?.name ?? 'Uncategorized',
        icon: category?.icon ?? null,
        color: category?.color ?? null,
        amount: amount(value),
      };
    });
}

@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly accounts: AccountsService,
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: ITransactionRepository,
    @Inject(PLANNING_REPOSITORY) private readonly planning: PlanningRepository,
    private readonly categories: CategoriesService,
  ) {}

  @Get()
  async summary(
    @CurrentUser() user: AuthUser,
    @Query('month') month = new Date().toISOString().slice(0, 7),
  ) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new BadRequestException('Invalid month.');
    const start = new Date(`${month}-01T00:00:00.000Z`);
    if (Number.isNaN(start.getTime())) throw new BadRequestException('Invalid month.');
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const trendStart = new Date(start);
    trendStart.setUTCMonth(trendStart.getUTCMonth() - (TREND_MONTHS - 1));
    const months: string[] = [];
    for (let i = 0; i < TREND_MONTHS; i++) {
      const m = new Date(trendStart);
      m.setUTCMonth(m.getUTCMonth() + i);
      months.push(m.toISOString().slice(0, 7));
    }

    const totals = new Map<string, MonthTotals>();
    const trends = new Map<string, TrendTotals>();
    const recent: unknown[] = [];

    let page = 1;
    while (true) {
      const result = await this.transactions.list(user.userId, {
        from: trendStart.toISOString(),
        to: new Date(end.getTime() - 86400000).toISOString(),
        page,
        pageSize: 100,
      });
      for (const tx of result.items) {
        const txMonth = new Date(tx.transactionDate).toISOString().slice(0, 7);
        if (txMonth === month && recent.length < 5) recent.push(tx);

        // Only posted income/expense transactions affect totals and trend charts.
        // Transfers move money between accounts and must never count as income or expense.
        if (tx.status !== 'Posted' || tx.transactionType === 'Transfer') continue;
        const value = units(tx.amount);

        const trendKey = `${txMonth}:${tx.currencyCode}`;
        const trend = trends.get(trendKey) ?? {
          month: txMonth,
          currency: tx.currencyCode,
          income: 0n,
          expense: 0n,
        };
        if (tx.transactionType === 'Income') trend.income += value;
        else trend.expense += value;
        trends.set(trendKey, trend);

        if (txMonth !== month) continue;
        const entry = totals.get(tx.currencyCode) ?? {
          income: 0n,
          expense: 0n,
          incomeCategories: new Map<string, bigint>(),
          expenseCategories: new Map<string, bigint>(),
        };
        const categoryKey = tx.categoryId ?? UNCATEGORIZED;
        if (tx.transactionType === 'Income') {
          entry.income += value;
          entry.incomeCategories.set(
            categoryKey,
            (entry.incomeCategories.get(categoryKey) ?? 0n) + value,
          );
        } else {
          entry.expense += value;
          entry.expenseCategories.set(
            categoryKey,
            (entry.expenseCategories.get(categoryKey) ?? 0n) + value,
          );
        }
        totals.set(tx.currencyCode, entry);
      }
      if (page * result.pageSize >= result.total || result.items.length === 0) break;
      page++;
    }

    const [budgetItems, accounts, categoryRows] = await Promise.all([
      this.planning.list(user.userId, 'budgets'),
      this.accounts.list(user.userId, false),
      this.categories.list(user.userId, { includeArchived: true }),
    ]);
    const categoriesById = new Map<string, CategoryInfo>(
      categoryRows.map((c) => [String(c.id), { name: c.name, icon: c.icon, color: c.color }]),
    );

    // Continuous series: every month for every currency that has non-transfer activity.
    const trendCurrencies = [...new Set([...trends.values()].map((t) => t.currency))].sort();
    const trend = trendCurrencies.flatMap((currency) =>
      months.map((m) => {
        const t = trends.get(`${m}:${currency}`);
        const income = t?.income ?? 0n;
        const expense = t?.expense ?? 0n;
        return {
          month: m,
          currency,
          income: amount(income),
          expense: amount(expense),
          netCashFlow: amount(income - expense),
        };
      }),
    );

    // Account balances stay per currency; no cross-currency conversion is implied.
    const balances = new Map<string, bigint>();
    for (const account of accounts) {
      balances.set(
        account.currencyCode,
        (balances.get(account.currencyCode) ?? 0n) + units(account.currentBalance),
      );
    }
    const budgets = budgetItems.filter((b) => b.month === month);
    const computedBudgets = budgets.map((b) => {
      const entry = totals.get(b.currency);
      const spent = b.categoryId
        ? (entry?.expenseCategories.get(b.categoryId) ?? 0n)
        : (entry?.expense ?? 0n);
      return {
        ...b,
        spent: amount(spent),
        thresholdReached: spent * 100n >= units(b.target) * BigInt(b.threshold ?? 80),
      };
    });
    await Promise.all(
      computedBudgets
        .filter((b) => b.thresholdReached && !b.alertTriggeredAt)
        .map((b) => this.planning.claimAlert(user.userId, b.id)),
    );

    return {
      accounts,
      balances: [...balances.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([currency, balance]) => ({ currency, balance: amount(balance) })),
      month,
      recent,
      trend,
      currencies: [...totals.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([currency, total]) => ({
          currency,
          income: amount(total.income),
          expense: amount(total.expense),
          netCashFlow: amount(total.income - total.expense),
          categories: breakdown(total.expenseCategories, categoriesById),
          incomeCategories: breakdown(total.incomeCategories, categoriesById),
        })),
      budgets: computedBudgets,
    };
  }

  @Get('alerts')
  async alerts(@CurrentUser() user: AuthUser) {
    // Evaluate the current month when the inbox is opened, then return persisted alerts.
    await this.summary(user);
    return (await this.planning.list(user.userId, 'budgets'))
      .filter((b) => b.alertTriggeredAt)
      .map((b) => ({
        id: b.id,
        name: b.name,
        month: b.month,
        currency: b.currency,
        threshold: b.threshold ?? 80,
        triggeredAt: b.alertTriggeredAt,
        read: Boolean(b.alertReadAt),
      }));
  }

  @Patch('alerts/:id/read')
  async readAlert(@CurrentUser() user: AuthUser, @Param('id', ParseIdPipe) id: string) {
    if (!(await this.planning.readAlert(user.userId, id)))
      throw new NotFoundException('Unread alert not found.');
    return { read: true };
  }
}
