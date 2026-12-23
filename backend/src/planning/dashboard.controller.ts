import { AccountsService } from '../accounts/accounts.service';
import { Controller, Get, Inject, Query, BadRequestException } from '@nestjs/common';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { ITransactionRepository, TRANSACTION_REPOSITORY } from '../transactions/transaction.repository';
import { PLANNING_REPOSITORY, PlanningRepository } from '../planning/planning.repository';

function units(value: string | number): bigint {
  const [whole, fraction = ''] = String(value).split('.');
  return BigInt(whole) * 10000n + BigInt(fraction.padEnd(4, '0').slice(0, 4));
}
function amount(value: bigint): string {
  return (value / 10000n).toString() + '.' + (value % 10000n).toString().padStart(4, '0');
}
@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly accounts: AccountsService,
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: ITransactionRepository,
    @Inject(PLANNING_REPOSITORY) private readonly planning: PlanningRepository,
  ) {}
  @Get()
  async summary(@CurrentUser() user: AuthUser, @Query('month') month = new Date().toISOString().slice(0, 7)) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new BadRequestException('Invalid month.');
    const start = new Date(month + '-01T00:00:00.000Z');
    if (Number.isNaN(start.getTime())) throw new BadRequestException('Invalid month.');
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    const totals = new Map<string, { income: bigint; expense: bigint; categories: Map<string, bigint> }>();
    const recent: unknown[] = [];
    const trendStart = new Date(start);
    trendStart.setUTCMonth(trendStart.getUTCMonth() - 5);
    const trends = new Map<string, { month: string; currency: string; income: bigint; expense: bigint }>();
    let page = 1;
    while (true) {
      const result = await this.transactions.list(user.userId, {
        from: trendStart.toISOString(), to: new Date(end.getTime() - 86400000).toISOString(), page, pageSize: 100,
      });
      for (const tx of result.items) {
        const txMonth = new Date(tx.transactionDate).toISOString().slice(0, 7);
        if (txMonth === month && recent.length < 5) recent.push(tx);
        if (tx.status === 'Posted' && tx.transactionType !== 'Transfer') {
          const key = txMonth + ':' + tx.currencyCode;
          const trend = trends.get(key) ?? { month: txMonth, currency: tx.currencyCode, income: 0n, expense: 0n };
          if (tx.transactionType === 'Income') trend.income += units(tx.amount);
          else trend.expense += units(tx.amount);
          trends.set(key, trend);
        }
        if (txMonth !== month) continue;
        if (tx.status !== 'Posted' || tx.transactionType === 'Transfer') continue;
        const entry = totals.get(tx.currencyCode) ?? { income: 0n, expense: 0n, categories: new Map<string, bigint>() };
        const value = units(tx.amount);
        if (tx.transactionType === 'Income') entry.income += value;
        else {
          entry.expense += value;
          const key = tx.categoryId ?? 'uncategorized';
          entry.categories.set(key, (entry.categories.get(key) ?? 0n) + value);
        }
        totals.set(tx.currencyCode, entry);
      }
      if (page * result.pageSize >= result.total || result.items.length === 0) break;
      page++;
    }
    const budgets = (await this.planning.list(user.userId, 'budgets')).filter(b => b.month === month);
    const accounts = await this.accounts.list(user.userId, false);
    return {
      accounts, month, recent,
      trend: [...trends.values()].sort((a, b) => a.month.localeCompare(b.month)).map(t => ({ month: t.month, currency: t.currency, income: amount(t.income), expense: amount(t.expense) })),
      currencies: [...totals].map(([currency, t]) => ({
        currency, income: amount(t.income), expense: amount(t.expense),
        categories: [...t.categories].map(([categoryId, value]) => ({ categoryId, amount: amount(value) })),
      })),
      budgets: budgets.map(b => {
        const entry = totals.get(b.currency);
        const spent = b.categoryId ? entry?.categories.get(b.categoryId) ?? 0n : entry?.expense ?? 0n;
        return { ...b, spent: amount(spent), thresholdReached: spent * 100n >= units(b.target) * BigInt(b.threshold ?? 80) };
      }),
    };
  }
}




