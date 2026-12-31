import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/features/transactions/domain/transaction.dart';
import 'package:smart_expense_tracker/features/transactions/presentation/transaction_controller.dart';
import 'package:smart_expense_tracker/features/transactions/presentation/transactions_screen.dart';

class _TestTransactions extends TransactionsNotifier {
  @override
  Future<List<FinancialTransaction>> build() async => [
        for (final item in [
          ('Restaurant', TransactionType.expense),
          ('Salary', TransactionType.income),
          ('Fuel', TransactionType.expense),
          ('Rent', TransactionType.expense),
        ])
          FinancialTransaction(
            id: item.$1,
            type: item.$2,
            amountMinor: 1000,
            currencyCode: 'USD',
            date: DateTime.utc(2026, 2, 1),
            description: item.$1,
            status: 'Posted',
            accountId: '1',
            rowVersion: 1,
          ),
      ];
}

void main() {
  Future<void> pump(WidgetTester tester) async {
    await tester.pumpWidget(ProviderScope(
      overrides: [transactionsProvider.overrideWith(_TestTransactions.new)],
      child: const MaterialApp(home: TransactionsScreen()),
    ));
    await tester.pumpAndSettle();
  }

  testWidgets('Income filter hides expenses', (t) async {
    await pump(t);
    expect(find.text('Restaurant'), findsOneWidget);
    await t.tap(find.widgetWithText(ChoiceChip, 'Income'));
    await t.pumpAndSettle();
    expect(find.text('Salary'), findsOneWidget);
    expect(find.text('Restaurant'), findsNothing);
  });

  testWidgets('search narrows the list and shows an empty state', (t) async {
    await pump(t);
    await t.enterText(find.byType(TextField), 'fuel');
    await t.pumpAndSettle();
    expect(find.text('Fuel'), findsOneWidget);
    expect(find.text('Rent'), findsNothing);
    await t.enterText(find.byType(TextField), 'zzz');
    await t.pumpAndSettle();
    expect(find.text('No transactions found'), findsOneWidget);
  });
}
