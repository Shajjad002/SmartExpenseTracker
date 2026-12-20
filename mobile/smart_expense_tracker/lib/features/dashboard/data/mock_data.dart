import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

// MOCK DATA — replaced by API-backed repositories in Sprints 4–5 (transactions, reports).
// Amounts are integer minor units (cents).

class TxCategory {
  const TxCategory(this.name, this.icon, this.color);
  final String name;
  final IconData icon;
  final Color color;
}

class Cats {
  const Cats._();
  static const food =
      TxCategory('Food & Drinks', Icons.restaurant, AppColors.primary);
  static const shopping =
      TxCategory('Shopping', Icons.shopping_bag, AppColors.orange);
  static const transport =
      TxCategory('Transport', Icons.directions_car, AppColors.pink);
  static const entertainment =
      TxCategory('Entertainment', Icons.sports_esports, AppColors.blue);
  static const others =
      TxCategory('Others', Icons.more_horiz, AppColors.violet);
  static const salary =
      TxCategory('Salary', Icons.account_balance_wallet, AppColors.income);
  static const rent = TxCategory('Rent', Icons.home_rounded, AppColors.expense);
  static const gift =
      TxCategory('Gift', Icons.card_giftcard, AppColors.expense);
  static const groceries =
      TxCategory('Groceries', Icons.shopping_cart_outlined, AppColors.blue);
}

class MockTx {
  const MockTx(this.title, this.category, this.when, this.amountMinor);
  final String title;
  final TxCategory category;
  final DateTime when;

  /// Signed: negative = expense, positive = income.
  final int amountMinor;
  bool get isIncome => amountMinor > 0;
}

final mockTransactions = <MockTx>[
  MockTx('Restaurant', Cats.food, DateTime(2025, 4, 24, 14, 30), -3250),
  MockTx('Shopping', Cats.shopping, DateTime(2025, 4, 23, 17, 20), -7890),
  MockTx('Salary', Cats.salary, DateTime(2025, 4, 22, 9, 0), 500000),
  MockTx('Fuel', Cats.transport, DateTime(2025, 4, 21, 18, 10), -6520),
  MockTx('Rent', Cats.rent, DateTime(2025, 4, 20, 9, 0), -120000),
  MockTx('Gift', Cats.gift, DateTime(2025, 4, 19, 19, 45), -12000),
  MockTx('Groceries', Cats.groceries, DateTime(2025, 4, 18, 17, 30), -8945),
];

class CategorySpend {
  const CategorySpend(this.category, this.amountMinor);
  final TxCategory category;
  final int amountMinor;
}

const mockExpenseByCategory = <CategorySpend>[
  CategorySpend(Cats.food, 159000),
  CategorySpend(Cats.shopping, 113500),
  CategorySpend(Cats.transport, 68000),
  CategorySpend(Cats.entertainment, 58900),
  CategorySpend(Cats.others, 54900),
];

const mockIncomeMinor = 732000;
const mockExpenseMinor = 454300;
const mockBalanceMinor = 5976500;
const mockGoalName = 'Vacation Trip';
const mockGoalSavedMinor = 125000;
const mockGoalTargetMinor = 200000;
