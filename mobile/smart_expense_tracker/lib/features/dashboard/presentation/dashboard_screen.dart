import '../../notifications/budget_alerts_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/money.dart';
import '../../../core/utils/month.dart';
import '../../../shared/widgets/state_views.dart';
import '../../authentication/presentation/auth_controller.dart';
import '../../budgets/budgets_screen.dart';
import '../../categories/domain/category.dart';
import '../../categories/presentation/categories_controller.dart';
import '../../categories/presentation/category_visuals.dart';
import '../../transactions/domain/transaction.dart';
import '../data/dashboard_provider.dart';
import '../domain/dashboard_summary.dart';
import 'widgets/breakdown.dart';
import 'widgets/income_expense_chart.dart';
import 'widgets/period_selector.dart';
import 'widgets/ui_kit.dart';

class DashboardScreen extends ConsumerStatefulWidget {
  const DashboardScreen({super.key});

  @override
  ConsumerState<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends ConsumerState<DashboardScreen> {
  String? _trendCurrency;

  Future<void> _refresh() async {
    ref.invalidate(dashboardProvider);
    await ref.read(dashboardProvider.future);
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(dashboardProvider);
    final month = ref.watch(dashboardMonthProvider);

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _refresh,
          child: state.when(
            loading: () => const LoadingView(),
            error: (_, __) => ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              children: [
                const SizedBox(height: 120),
                ErrorView(
                  message: 'Could not load your dashboard.',
                  onRetry: () => ref.invalidate(dashboardProvider),
                ),
              ],
            ),
            data: (summary) => _content(context, summary, month),
          ),
        ),
      ),
    );
  }

  Widget _content(BuildContext context, DashboardSummary data, String month) {
    final user = ref.watch(authControllerProvider).user;
    final fullName = user?.fullName.trim() ?? '';
    final firstName =
        fullName.isEmpty ? 'there' : fullName.split(RegExp(r'\s+')).first;
    final categories =
        ref.watch(categoriesProvider).asData?.value ?? const <Category>[];
    final categoriesById = {
      for (final category in categories) category.id: category
    };
    final trendCurrencies = data.trendCurrencies;
    final trendCurrency =
        _trendCurrency != null && trendCurrencies.contains(_trendCurrency)
            ? _trendCurrency!
            : (trendCurrencies.isNotEmpty ? trendCurrencies.first : null);
    final currenciesWithExpenses = [
      for (final totals in data.currencies)
        if (totals.expenses.isNotEmpty) totals,
    ];

    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Hello, $firstName',
                    style: Theme.of(context)
                        .textTheme
                        .headlineSmall
                        ?.copyWith(fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Your money at a glance',
                    style: TextStyle(color: AppColors.muted),
                  ),
                ],
              ),
            ),
            IconButton(
              tooltip: 'Budget alerts',
              onPressed: () =>
                  Navigator.of(context).push(MaterialPageRoute<void>(
                builder: (_) => const BudgetAlertsScreen(),
              )),
              icon: const Icon(Icons.notifications_outlined),
            ),
            IconButton(
              tooltip: 'Refresh dashboard',
              onPressed: () => ref.invalidate(dashboardProvider),
              icon: const Icon(Icons.refresh),
            ),
          ],
        ),
        const SizedBox(height: 4),
        const Align(
            alignment: Alignment.centerLeft, child: MonthPeriodSelector()),
        const SectionHeader('Quick add'),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            _QuickAction(
              label: 'Expense',
              icon: Icons.north_east,
              color: AppColors.expense,
              onTap: () => context.push('/transactions/new?type=Expense'),
            ),
            _QuickAction(
              label: 'Income',
              icon: Icons.south_west,
              color: AppColors.income,
              onTap: () => context.push('/transactions/new?type=Income'),
            ),
            _QuickAction(
              label: 'Transfer',
              icon: Icons.swap_horiz,
              color: AppColors.primary,
              onTap: () => context.push('/transactions/new?type=Transfer'),
            ),
          ],
        ),
        const SectionHeader('Account balances'),
        if (data.balances.isEmpty)
          const InlineMessage(
            icon: Icons.account_balance_wallet_outlined,
            message:
                'No accounts yet. Add an account before recording transactions.',
          )
        else
          for (final balance in data.balances) ...[
            _BalanceCard(balance: balance),
            const SizedBox(height: 10),
          ],
        SectionHeader('Income & expenses · ${monthLabel(month)}'),
        if (data.currencies.isEmpty)
          InlineMessage(
            icon: Icons.bar_chart_outlined,
            message:
                'No posted income or expenses in ${monthLabel(month)}. Transfers are not counted.',
          )
        else ...[
          for (final totals in data.currencies) ...[
            _MonthlyTotalsCard(totals: totals),
            const SizedBox(height: 10),
          ],
          const Text(
            'Transfers are excluded from income, expenses and net cash flow.',
            style: TextStyle(color: AppColors.muted, fontSize: 11),
          ),
        ],
        const SectionHeader('Income vs expenses · 6 months'),
        if (trendCurrencies.isEmpty || trendCurrency == null)
          const InlineMessage(
            icon: Icons.show_chart,
            message: 'No income or expense activity to chart yet.',
          )
        else
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (trendCurrencies.length > 1)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Wrap(
                    spacing: 8,
                    children: [
                      for (final currency in trendCurrencies)
                        _CurrencyChip(
                          currency: currency,
                          selected: currency == trendCurrency,
                          onSelected: () =>
                              setState(() => _trendCurrency = currency),
                        ),
                    ],
                  ),
                ),
              SoftCard(
                child: IncomeExpenseChart(
                  points: data.trendFor(trendCurrency),
                  currency: trendCurrency,
                ),
              ),
            ],
          ),
        const SectionHeader('Expenses by category'),
        if (currenciesWithExpenses.isEmpty)
          InlineMessage(
            icon: Icons.pie_chart_outline,
            message: 'No expenses recorded in ${monthLabel(month)}.',
          )
        else
          for (var i = 0; i < currenciesWithExpenses.length; i++) ...[
            BreakdownDonutCard(
              title:
                  'Expense breakdown · ${currenciesWithExpenses[i].currency}',
              currency: currenciesWithExpenses[i].currency,
              totalMinor: currenciesWithExpenses[i].expenseMinor,
              items: currenciesWithExpenses[i].expenses,
              centerLabel: 'Total spent',
            ),
            if (i < currenciesWithExpenses.length - 1)
              const SizedBox(height: 10),
          ],
        SectionHeader(
          'Budget progress · ${monthLabel(month)}',
          action: 'Manage',
          onAction: () => Navigator.of(context).push(
            MaterialPageRoute<void>(builder: (_) => const BudgetsScreen()),
          ),
        ),
        if (data.budgets.isEmpty)
          InlineMessage(
            icon: Icons.savings_outlined,
            message: 'No budgets for ${monthLabel(month)}.',
          )
        else
          for (final budget in data.budgets) ...[
            _BudgetCard(budget: budget),
            const SizedBox(height: 10),
          ],
        SectionHeader(
          'Recent activity',
          action: 'View all',
          onAction: () => context.go('/analytics/transactions'),
        ),
        if (data.recent.isEmpty)
          InlineMessage(
            icon: Icons.receipt_long_outlined,
            message: 'No transactions recorded in ${monthLabel(month)}.',
          )
        else
          SoftCard(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
            child: Column(
              children: [
                for (var i = 0; i < data.recent.length; i++) ...[
                  _RecentTransactionTile(
                    tx: data.recent[i],
                    category: data.recent[i].categoryId == null
                        ? null
                        : categoriesById[data.recent[i].categoryId],
                  ),
                  if (i < data.recent.length - 1)
                    const Divider(height: 1, color: Color(0xFFE6E2F8)),
                ],
              ],
            ),
          ),
      ],
    );
  }
}

class _QuickAction extends StatelessWidget {
  const _QuickAction({
    required this.label,
    required this.icon,
    required this.color,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22),
        child: InkWell(
          borderRadius: BorderRadius.circular(22),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 18, color: color),
                const SizedBox(width: 6),
                Text(label,
                    style: const TextStyle(fontWeight: FontWeight.w700)),
              ],
            ),
          ),
        ),
      );
}

class _CurrencyChip extends StatelessWidget {
  const _CurrencyChip({
    required this.currency,
    required this.selected,
    required this.onSelected,
  });

  final String currency;
  final bool selected;
  final VoidCallback onSelected;

  @override
  Widget build(BuildContext context) => ChoiceChip(
        label: Text(currency),
        selected: selected,
        onSelected: (_) => onSelected(),
        showCheckmark: false,
        selectedColor: AppColors.primary,
        backgroundColor: Colors.white,
        side: BorderSide.none,
        labelStyle: TextStyle(
          color: selected ? Colors.white : AppColors.ink,
          fontWeight: FontWeight.w600,
        ),
      );
}

class _BalanceCard extends StatelessWidget {
  const _BalanceCard({required this.balance});

  final CurrencyBalance balance;

  @override
  Widget build(BuildContext context) => SoftCard(
        child: Row(
          children: [
            Container(
              width: 46,
              height: 46,
              decoration: BoxDecoration(
                color: AppColors.primarySoft,
                borderRadius: BorderRadius.circular(14),
              ),
              child: const Icon(
                Icons.account_balance_wallet_outlined,
                color: AppColors.primary,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Total account balance · ${balance.currency}',
                    style:
                        const TextStyle(color: AppColors.muted, fontSize: 12),
                  ),
                  const SizedBox(height: 2),
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Text(
                      formatAccountMoney(
                          balance.balanceMinor, balance.currency),
                      style: const TextStyle(
                          fontSize: 22, fontWeight: FontWeight.w800),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
}

class _MonthlyTotalsCard extends StatelessWidget {
  const _MonthlyTotalsCard({required this.totals});

  final CurrencyTotals totals;

  @override
  Widget build(BuildContext context) => SoftCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              totals.currency,
              style: const TextStyle(
                color: AppColors.muted,
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: MetricFigure(
                    label: 'Income',
                    value:
                        formatAccountMoney(totals.incomeMinor, totals.currency),
                    color: AppColors.income,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: MetricFigure(
                    label: 'Expenses',
                    value: formatAccountMoney(
                        totals.expenseMinor, totals.currency),
                    color: AppColors.expense,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: MetricFigure(
                    label: 'Net cash flow',
                    value: formatAccountMoney(totals.netMinor, totals.currency,
                        showSign: true),
                    color: AppColors.ink,
                  ),
                ),
              ],
            ),
          ],
        ),
      );
}

class _BudgetCard extends StatelessWidget {
  const _BudgetCard({required this.budget});

  final DashboardBudget budget;

  @override
  Widget build(BuildContext context) {
    final progress = budget.progress.clamp(0.0, 1.0).toDouble();
    final over = budget.spentMinor > budget.targetMinor;
    final color = over
        ? AppColors.expense
        : (budget.thresholdReached ? AppColors.orange : AppColors.income);
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  budget.name,
                  style: const TextStyle(
                      fontSize: 15, fontWeight: FontWeight.w700),
                ),
              ),
              Text(
                '${(budget.progress * 100).round()}%',
                style: TextStyle(color: color, fontWeight: FontWeight.w800),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            '${formatAccountMoney(budget.spentMinor, budget.currency)} of '
            '${formatAccountMoney(budget.targetMinor, budget.currency)} spent',
            style: const TextStyle(color: AppColors.muted, fontSize: 12),
          ),
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 8,
              backgroundColor: AppColors.background,
              color: color,
            ),
          ),
          if (budget.thresholdReached)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(
                over
                    ? 'Over budget'
                    : 'Alert threshold (${budget.threshold}%) reached',
                style: TextStyle(
                  color: over ? AppColors.expense : AppColors.orange,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _RecentTransactionTile extends StatelessWidget {
  const _RecentTransactionTile({required this.tx, required this.category});

  final FinancialTransaction tx;
  final Category? category;

  @override
  Widget build(BuildContext context) {
    final isTransfer = tx.type == TransactionType.transfer;
    final isIncome = tx.type == TransactionType.income;
    final voided = tx.status == 'Voided';
    final signed = isIncome
        ? tx.amountMinor
        : (isTransfer ? tx.amountMinor : -tx.amountMinor);
    final amountColor = isTransfer
        ? AppColors.ink
        : (isIncome ? AppColors.income : AppColors.expense);
    final description = tx.description?.trim() ?? '';
    final title = description.isEmpty ? tx.type.label : description;
    final subtitleParts = [
      tx.type.label,
      if (category != null) category!.name,
      formatDateTime(tx.date),
      if (voided) 'Voided',
    ];
    final Widget leading;
    if (!isTransfer && category != null) {
      leading = CategoryAvatar(icon: category!.icon, color: category!.color);
    } else {
      leading = CircleAvatar(
        backgroundColor: amountColor.withValues(alpha: 0.12),
        child: Icon(
          isTransfer
              ? Icons.swap_horiz
              : (isIncome ? Icons.south_west : Icons.north_east),
          color: isTransfer ? AppColors.primary : amountColor,
        ),
      );
    }
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: leading,
      title: Text(
        title,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(
          fontWeight: FontWeight.w700,
          decoration: voided ? TextDecoration.lineThrough : null,
        ),
      ),
      subtitle: Text(
        subtitleParts.join(' · '),
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
        style: const TextStyle(fontSize: 12),
      ),
      trailing: Text(
        formatAccountMoney(
          signed,
          tx.currencyCode,
          showSign: !isTransfer,
        ),
        style: TextStyle(
          color: voided ? AppColors.muted : amountColor,
          fontWeight: FontWeight.w800,
          fontSize: 13,
        ),
      ),
      onTap: voided
          ? null
          : () => context.push('/transactions/${tx.id}/edit', extra: tx),
    );
  }
}

