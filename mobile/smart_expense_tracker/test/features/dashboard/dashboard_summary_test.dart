import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/core/utils/month.dart';
import 'package:smart_expense_tracker/features/dashboard/domain/dashboard_summary.dart';

void main() {
  group('month helpers', () {
    test('labels and shifts months across year boundaries', () {
      expect(monthLabel('2026-11'), 'Nov 2026');
      expect(monthShort('2026-01'), 'Jan');
      expect(shiftMonth('2026-01', -1), '2025-12');
      expect(shiftMonth('2026-12', 1), '2027-01');
      expect(monthLabel('bad'), 'bad');
    });
  });

  group('DashboardSummary', () {
    test('parses per-currency totals, category names and balances', () {
      final summary = DashboardSummary.fromJson({
        'month': '2026-11',
        'accounts': [
          {
            'id': '1',
            'accountName': 'Wallet',
            'accountType': 'Cash',
            'currencyCode': 'BDT',
            'currentBalance': '100.5000',
            'isActive': true,
          },
          {
            'id': '2',
            'accountName': 'Card',
            'accountType': 'CreditCard',
            'currencyCode': 'BDT',
            'currentBalance': '-50.2500',
            'isActive': true,
          },
          {
            'id': '3',
            'accountName': 'Dollar',
            'accountType': 'Bank',
            'currencyCode': 'USD',
            'currentBalance': '12.3400',
            'isActive': true,
          },
        ],
        'balances': [
          {'currency': 'BDT', 'balance': '50.2500'},
          {'currency': 'USD', 'balance': '12.3400'},
        ],
        'currencies': [
          {
            'currency': 'BDT',
            'income': '0',
            'expense': '85',
            'netCashFlow': '-85',
            'categories': [
              {
                'categoryId': '1',
                'name': 'Food',
                'icon': 'restaurant',
                'color': '#FF8A1F',
                'amount': '85',
              },
            ],
            'incomeCategories': [],
          },
          {
            'currency': 'USD',
            'income': '12',
            'expense': '0',
            'netCashFlow': '12',
            'categories': [],
            'incomeCategories': [
              {
                'categoryId': '2',
                'name': 'Salary',
                'icon': 'payments',
                'color': '#0E9F6E',
                'amount': '12',
              },
            ],
          },
        ],
        'trend': [
          {
            'month': '2026-10',
            'currency': 'BDT',
            'income': '100',
            'expense': '0',
            'netCashFlow': '100',
          },
          {
            'month': '2026-11',
            'currency': 'BDT',
            'income': '0',
            'expense': '85',
            'netCashFlow': '-85',
          },
        ],
        'budgets': [
          {
            'id': '5',
            'name': 'Food budget',
            'currency': 'BDT',
            'month': '2026-11',
            'categoryId': '1',
            'threshold': 80,
            'thresholdReached': true,
            'target': '100',
            'spent': '85',
          },
        ],
        'recent': [
          {
            'id': '10',
            'transactionType': 'Expense',
            'amount': '85.0000',
            'currencyCode': 'BDT',
            'transactionDate': '2026-11-10T12:00:00.000Z',
            'description': 'Lunch',
            'status': 'Posted',
            'accountId': '1',
            'categoryId': '1',
            'rowVersion': 2,
          },
        ],
      });

      expect(summary.month, '2026-11');
      expect(summary.balances, hasLength(2));
      expect(summary.balances.first.balanceMinor, 5025);
      final bdt = summary.totalsFor('BDT')!;
      expect(bdt.incomeMinor, 0);
      expect(bdt.expenseMinor, 8500);
      expect(bdt.netMinor, -8500);
      expect(bdt.expenses.single.name, 'Food');
      expect(summary.totalsFor('USD')!.incomes.single.name, 'Salary');
      expect(summary.activityCurrencies, ['BDT', 'USD']);
      expect(summary.trendFor('BDT'), hasLength(2));
      expect(summary.budgets.single.targetMinor, 10000);
      expect(summary.budgets.single.spentMinor, 8500);
      expect(summary.budgets.single.thresholdReached, isTrue);
      expect(summary.recent.single.description, 'Lunch');
      expect(summary.recent.single.amountMinor, 8500);
      expect(summary.hasActivity, isTrue);
    });

    test('derives balances per currency when balances are absent', () {
      final summary = DashboardSummary.fromJson({
        'month': '2026-11',
        'accounts': [
          {
            'id': '1',
            'accountName': 'Wallet',
            'accountType': 'Cash',
            'currencyCode': 'BDT',
            'currentBalance': '100.5000',
          },
          {
            'id': '2',
            'accountName': 'Card',
            'accountType': 'CreditCard',
            'currencyCode': 'BDT',
            'currentBalance': '-50.2500',
          },
          {
            'id': '3',
            'accountName': 'Dollar',
            'accountType': 'Bank',
            'currencyCode': 'USD',
            'currentBalance': '12.3400',
          },
        ],
      });

      expect(summary.balances, hasLength(2));
      expect(summary.balances.first.currency, 'BDT');
      expect(summary.balances.first.balanceMinor, 5025);
      expect(summary.balances.last.currency, 'USD');
      expect(summary.balances.last.balanceMinor, 1234);
      expect(summary.hasActivity, isFalse);
    });
  });
}
