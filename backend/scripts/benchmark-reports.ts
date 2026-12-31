import { performance } from 'node:perf_hooks';
import { aggregateReport } from '../src/planning/reports.controller';
import type { TransactionEntity } from '../src/transactions/transaction.entity';

const count = 25000;
const transactions = Array.from({ length: count }, (_, index) => ({
  transactionDate: new Date(Date.UTC(2026, 0, 1 + (index % 365))),
  transactionType: index % 5 === 0 ? 'Transfer' : index % 3 === 0 ? 'Income' : 'Expense',
  status: index % 11 === 0 ? 'Voided' : 'Posted',
  currencyCode: index % 2 === 0 ? 'USD' : 'BDT',
  amount: '12.3456',
  categoryId: String(index % 10),
  isDeleted: false,
})) as TransactionEntity[];
const categories = new Map(Array.from({ length: 10 }, (_, i) => [String(i), 'Category ' + i]));

aggregateReport(transactions, 'month', categories);
const times: number[] = [];
let rowCount = 0;
for (let i = 0; i < 5; i++) {
  const start = performance.now();
  rowCount = aggregateReport(transactions, 'month', categories).length;
  times.push(performance.now() - start);
}
times.sort((a, b) => a - b);
console.log(
  JSON.stringify(
    {
      transactions: count,
      reportRows: rowCount,
      medianAggregationMs: Math.round(times[2]),
      scope: 'In-memory aggregation only; excludes database and network time',
    },
    null,
    2,
  ),
);
