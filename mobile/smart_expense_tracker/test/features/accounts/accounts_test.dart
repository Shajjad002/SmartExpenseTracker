import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/core/errors/app_exception.dart';
import 'package:smart_expense_tracker/features/accounts/domain/account.dart';
import 'package:smart_expense_tracker/features/accounts/domain/account_repository.dart';
import 'package:smart_expense_tracker/features/accounts/presentation/account_form_screen.dart';
import 'package:smart_expense_tracker/features/accounts/presentation/accounts_controller.dart';
import 'package:smart_expense_tracker/features/accounts/presentation/accounts_screen.dart';
import 'package:smart_expense_tracker/features/authentication/presentation/auth_controller.dart';

Account _acc(String id, String name, int balance,
        {String cur = 'BDT',
        AccountType type = AccountType.cash,
        bool active = true}) =>
    Account(
      id: id,
      name: name,
      type: type,
      currencyCode: cur,
      openingBalanceMinor: 0,
      currentBalanceMinor: balance,
      isActive: active,
      rowVersion: 1,
    );

class FakeAccountRepository implements AccountRepository {
  FakeAccountRepository(this.accounts);

  List<Account> accounts;
  final created = <Map<String, Object?>>[];
  AppException? createError;

  @override
  Future<List<Account>> list() async => accounts;

  @override
  Future<Account> create({
    required String name,
    required AccountType type,
    required String currencyCode,
    required int openingBalanceMinor,
  }) async {
    if (createError != null) throw createError!;
    created.add({
      'name': name,
      'type': type,
      'currency': currencyCode,
      'opening': openingBalanceMinor
    });
    return _acc('99', name, openingBalanceMinor);
  }

  @override
  Future<Account> update(String id,
          {required int rowVersion,
          String? name,
          AccountType? type,
          String? currencyCode,
          int? openingBalanceMinor}) =>
      throw UnimplementedError();
  @override
  Future<Account> archive(String id) => throw UnimplementedError();
  @override
  Future<Account> restore(String id) => throw UnimplementedError();
  @override
  Future<void> delete(String id) => throw UnimplementedError();
}

Widget _app(FakeAccountRepository repo, Widget home) => ProviderScope(
      overrides: [
        accountRepositoryProvider.overrideWithValue(repo),
        currentUserIdProvider.overrideWithValue('u1'),
      ],
      child: MaterialApp(home: home),
    );

void main() {
  test('Account.fromJson parses decimal strings into minor units', () {
    final a = Account.fromJson({
      'id': '7',
      'accountName': 'Visa',
      'accountType': 'CreditCard',
      'currencyCode': 'USD',
      'openingBalance': '-250.7500',
      'currentBalance': '1300.1500',
      'isActive': true,
      'rowVersion': 3,
    });
    expect(a.type, AccountType.creditCard);
    expect(a.openingBalanceMinor, -25075);
    expect(a.currentBalanceMinor, 130015);
    expect(a.rowVersion, 3);
  });

  testWidgets('list shows totals per currency and never mixes currencies',
      (t) async {
    final repo = FakeAccountRepository([
      _acc('1', 'Wallet', 100000),
      _acc('2', 'Bank', 50000, type: AccountType.bank),
      _acc('3', 'Savings USD', 20000, cur: 'USD'),
      _acc('4', 'Old card', 999, active: false),
    ]);
    await t.pumpWidget(_app(repo, const AccountsScreen()));
    await t.pumpAndSettle();

    expect(find.text('৳1,500.00'), findsWidgets); // BDT total 1,000 + 500
    expect(find.text(r'$200.00'), findsWidgets); // USD total, separate
    expect(find.text('Shown per currency'), findsOneWidget);
    expect(find.text('Archived (1)'), findsOneWidget);
  });

  testWidgets('empty state offers to add an account', (t) async {
    await t.pumpWidget(_app(FakeAccountRepository([]), const AccountsScreen()));
    await t.pumpAndSettle();
    expect(find.text('No accounts yet'), findsOneWidget);
    expect(find.text('Add account'), findsOneWidget);
  });

  testWidgets('form validates before calling the API', (t) async {
    final repo = FakeAccountRepository([]);
    await t.pumpWidget(_app(repo, const AccountFormScreen()));
    await t.tap(find.text('Create account'));
    await t.pump();
    expect(find.text('Account name is required'), findsOneWidget);
    expect(repo.created, isEmpty);

    await t.enterText(
        find.widgetWithText(TextFormField, 'Account name'), 'Wallet');
    await t.enterText(
        find.widgetWithText(TextFormField, 'Opening balance'), '-5');
    await t.tap(find.text('Create account'));
    await t.pump();
    expect(find.text('Only credit cards can have a negative balance'),
        findsOneWidget);
    expect(repo.created, isEmpty);
  });

  testWidgets('form sends minor units and the chosen type/currency', (t) async {
    final repo = FakeAccountRepository([]);
    await t.pumpWidget(_app(repo, const AccountFormScreen()));
    await t.enterText(
        find.widgetWithText(TextFormField, 'Account name'), 'Savings');
    await t.enterText(
        find.widgetWithText(TextFormField, 'Opening balance'), '1500.50');
    await t.tap(find.widgetWithText(ChoiceChip, 'Bank account'));
    await t.tap(find.widgetWithText(ChoiceChip, 'USD'));
    await t.pump();
    await t.tap(find.text('Create account'));
    await t.pumpAndSettle();

    expect(repo.created.single, {
      'name': 'Savings',
      'type': AccountType.bank,
      'currency': 'USD',
      'opening': 150050,
    });
  });

  testWidgets('form shows the server error (e.g. duplicate name)', (t) async {
    final repo = FakeAccountRepository([])
      ..createError = const AppException(
          'You already have an account with this name.',
          statusCode: 409);
    await t.pumpWidget(_app(repo, const AccountFormScreen()));
    await t.enterText(
        find.widgetWithText(TextFormField, 'Account name'), 'Wallet');
    await t.tap(find.text('Create account'));
    await t.pumpAndSettle();
    expect(find.text('You already have an account with this name.'),
        findsOneWidget);
  });
}
