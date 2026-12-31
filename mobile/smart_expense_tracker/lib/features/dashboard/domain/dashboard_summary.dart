import '../../../core/utils/money.dart';
import '../../transactions/domain/transaction.dart';

List<Map<String, dynamic>> _maps(dynamic value) {
  if (value is! List) return const [];
  return [
    for (final item in value)
      if (item is Map) Map<String, dynamic>.from(item),
  ];
}

int _minor(dynamic value) {
  if (value == null) return 0;
  return parseMinorUnits(value.toString());
}

class DashboardAccount {
  const DashboardAccount({
    required this.id,
    required this.name,
    required this.type,
    required this.currency,
    required this.balanceMinor,
    required this.isActive,
  });

  final String id;
  final String name;
  final String type;
  final String currency;
  final int balanceMinor;
  final bool isActive;

  factory DashboardAccount.fromJson(Map<String, dynamic> json) =>
      DashboardAccount(
        id: json['id'].toString(),
        name: (json['accountName'] ?? '').toString(),
        type: (json['accountType'] ?? '').toString(),
        currency: (json['currencyCode'] ?? '').toString(),
        balanceMinor: _minor(json['currentBalance']),
        isActive: json['isActive'] as bool? ?? true,
      );
}

/// Ledger-derived total of all accounts in one currency. Never combined with another currency.
class CurrencyBalance {
  const CurrencyBalance({required this.currency, required this.balanceMinor});

  final String currency;
  final int balanceMinor;

  factory CurrencyBalance.fromJson(Map<String, dynamic> json) =>
      CurrencyBalance(
        currency: (json['currency'] ?? '').toString(),
        balanceMinor: _minor(json['balance']),
      );
}

class CategoryBreakdown {
  const CategoryBreakdown({
    required this.categoryId,
    required this.name,
    required this.icon,
    required this.color,
    required this.amountMinor,
  });

  final String? categoryId;
  final String name;
  final String? icon;
  final String? color;
  final int amountMinor;

  factory CategoryBreakdown.fromJson(Map<String, dynamic> json) =>
      CategoryBreakdown(
        categoryId: json['categoryId']?.toString(),
        name: (json['name'] ?? 'Uncategorized').toString(),
        icon: json['icon'] as String?,
        color: json['color'] as String?,
        amountMinor: _minor(json['amount']),
      );
}

/// Posted income/expense totals for one currency in the selected month.
class CurrencyTotals {
  const CurrencyTotals({
    required this.currency,
    required this.incomeMinor,
    required this.expenseMinor,
    required this.netMinor,
    required this.expenses,
    required this.incomes,
  });

  final String currency;
  final int incomeMinor;
  final int expenseMinor;
  final int netMinor;
  final List<CategoryBreakdown> expenses;
  final List<CategoryBreakdown> incomes;

  factory CurrencyTotals.fromJson(Map<String, dynamic> json) {
    final income = _minor(json['income']);
    final expense = _minor(json['expense']);
    return CurrencyTotals(
      currency: (json['currency'] ?? '').toString(),
      incomeMinor: income,
      expenseMinor: expense,
      netMinor: json['netCashFlow'] == null
          ? income - expense
          : _minor(json['netCashFlow']),
      expenses: _maps(json['categories'])
          .map(CategoryBreakdown.fromJson)
          .toList(growable: false),
      incomes: _maps(json['incomeCategories'])
          .map(CategoryBreakdown.fromJson)
          .toList(growable: false),
    );
  }
}

class TrendPoint {
  const TrendPoint({
    required this.month,
    required this.currency,
    required this.incomeMinor,
    required this.expenseMinor,
    required this.netMinor,
  });

  final String month;
  final String currency;
  final int incomeMinor;
  final int expenseMinor;
  final int netMinor;

  factory TrendPoint.fromJson(Map<String, dynamic> json) {
    final income = _minor(json['income']);
    final expense = _minor(json['expense']);
    return TrendPoint(
      month: (json['month'] ?? '').toString(),
      currency: (json['currency'] ?? '').toString(),
      incomeMinor: income,
      expenseMinor: expense,
      netMinor: json['netCashFlow'] == null
          ? income - expense
          : _minor(json['netCashFlow']),
    );
  }
}

class DashboardBudget {
  const DashboardBudget({
    required this.id,
    required this.name,
    required this.currency,
    required this.month,
    required this.categoryId,
    required this.threshold,
    required this.thresholdReached,
    required this.target,
    required this.spent,
  });

  final String id;
  final String name;
  final String currency;
  final String? month;
  final String? categoryId;
  final int threshold;
  final bool thresholdReached;

  /// Raw API decimal strings, kept so editing never loses precision.
  final String target;
  final String spent;

  int get targetMinor => _minor(target);
  int get spentMinor => _minor(spent);

  /// Ratio of spent to target; can exceed 1 when over budget.
  double get progress => targetMinor <= 0 ? 0 : spentMinor / targetMinor;

  factory DashboardBudget.fromJson(Map<String, dynamic> json) =>
      DashboardBudget(
        id: json['id'].toString(),
        name: (json['name'] ?? '').toString(),
        currency: (json['currency'] ?? '').toString(),
        month: json['month']?.toString(),
        categoryId: json['categoryId']?.toString(),
        threshold: (json['threshold'] as num?)?.toInt() ?? 80,
        thresholdReached: json['thresholdReached'] as bool? ?? false,
        target: (json['target'] ?? '0').toString(),
        spent: (json['spent'] ?? '0').toString(),
      );
}

/// Strongly typed view of `GET /dashboard`. All figures are per currency.
class DashboardSummary {
  const DashboardSummary({
    required this.month,
    required this.accounts,
    required this.balances,
    required this.currencies,
    required this.trend,
    required this.budgets,
    required this.recent,
  });

  final String month;
  final List<DashboardAccount> accounts;
  final List<CurrencyBalance> balances;
  final List<CurrencyTotals> currencies;
  final List<TrendPoint> trend;
  final List<DashboardBudget> budgets;
  final List<FinancialTransaction> recent;

  factory DashboardSummary.fromJson(Map<String, dynamic> json) {
    final accounts = _maps(json['accounts'])
        .map(DashboardAccount.fromJson)
        .toList(growable: false);
    final balanceRows = _maps(json['balances']);
    return DashboardSummary(
      month: (json['month'] ?? '').toString(),
      accounts: accounts,
      balances: balanceRows.isNotEmpty
          ? balanceRows.map(CurrencyBalance.fromJson).toList(growable: false)
          : _deriveBalances(accounts),
      currencies: _maps(json['currencies'])
          .map(CurrencyTotals.fromJson)
          .toList(growable: false),
      trend:
          _maps(json['trend']).map(TrendPoint.fromJson).toList(growable: false),
      budgets: _maps(json['budgets'])
          .map(DashboardBudget.fromJson)
          .toList(growable: false),
      recent: _maps(json['recent'])
          .map(FinancialTransaction.fromJson)
          .toList(growable: false),
    );
  }

  /// Backwards-compatible fallback for server responses that only list accounts.
  static List<CurrencyBalance> _deriveBalances(
      List<DashboardAccount> accounts) {
    final totals = <String, int>{};
    for (final account in accounts) {
      totals.update(
        account.currency,
        (value) => value + account.balanceMinor,
        ifAbsent: () => account.balanceMinor,
      );
    }
    final currencies = totals.keys.toList()..sort();
    return [
      for (final currency in currencies)
        CurrencyBalance(currency: currency, balanceMinor: totals[currency]!),
    ];
  }

  CurrencyTotals? totalsFor(String currency) {
    for (final totals in currencies) {
      if (totals.currency == currency) return totals;
    }
    return null;
  }

  List<TrendPoint> trendFor(String currency) => [
        for (final point in trend)
          if (point.currency == currency) point,
      ];

  /// Currencies that have posted income/expense activity in the selected month first,
  /// followed by currencies with activity only in the trend window.
  List<String> get activityCurrencies {
    final activeNow = [
      for (final totals in currencies)
        if (totals.incomeMinor != 0 || totals.expenseMinor != 0)
          totals.currency,
    ];
    final trendOnly = <String>{
      for (final point in trend)
        if (point.incomeMinor != 0 || point.expenseMinor != 0) point.currency,
    }..removeAll(activeNow);
    return [...activeNow, ...(trendOnly.toList()..sort())];
  }

  /// Currencies present in the six-month trend series.
  List<String> get trendCurrencies {
    final values = trend.map((point) => point.currency).toSet().toList()
      ..sort();
    return values;
  }

  bool get hasActivity =>
      currencies.isNotEmpty ||
      trend.any((point) => point.incomeMinor != 0 || point.expenseMinor != 0);
}
