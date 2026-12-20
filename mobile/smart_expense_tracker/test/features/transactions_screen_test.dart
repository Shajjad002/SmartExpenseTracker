import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/features/transactions/presentation/transactions_screen.dart';

void main() {
  Future<void> pump(WidgetTester t) =>
      t.pumpWidget(const MaterialApp(home: TransactionsScreen()));

  testWidgets('Income filter hides expenses', (t) async {
    await pump(t);
    expect(find.text('Restaurant'), findsOneWidget);
    await t.tap(find.widgetWithText(ChoiceChip, 'Income'));
    await t.pump();
    expect(find.text('Salary'), findsOneWidget);
    expect(find.text('Restaurant'), findsNothing);
  });

  testWidgets('search narrows the list and shows an empty state', (t) async {
    await pump(t);
    await t.enterText(find.byType(TextField), 'fuel');
    await t.pump();
    expect(find.text('Fuel'), findsOneWidget);
    expect(find.text('Rent'), findsNothing);
    await t.enterText(find.byType(TextField), 'zzz');
    await t.pump();
    expect(find.text('No transactions found'), findsOneWidget);
  });
}
