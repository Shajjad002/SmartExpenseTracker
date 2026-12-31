import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/money.dart';
import '../../../core/utils/month.dart';
import '../../../shared/widgets/state_views.dart';
import '../../dashboard/data/dashboard_provider.dart';
import '../../dashboard/domain/dashboard_summary.dart';
import '../../dashboard/presentation/widgets/breakdown.dart';
import '../../dashboard/presentation/widgets/income_expense_chart.dart';
import '../../dashboard/presentation/widgets/period_selector.dart';
import '../../dashboard/presentation/widgets/ui_kit.dart';

enum _Tab { expenses, income, comparison }

class AnalyticsScreen extends ConsumerStatefulWidget {
  const AnalyticsScreen({super.key});

  @override
  ConsumerState<AnalyticsScreen> createState() => _AnalyticsScreenState();
}

class _AnalyticsScreenState extends ConsumerState<AnalyticsScreen> {
  _Tab _tab = _Tab.expenses;
  String? _currency;

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(dashboardProvider);
    final month = ref.watch(dashboardMonthProvider);

    return Scaffold(
      appBar: AppBar(
        centerTitle: true,
        title: const Text(
          'Analytics',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
        actions: [
          IconButton(
            tooltip: 'Financial reports',
            onPressed: () => context.push('/reports'),
            icon: const Icon(Icons.description_outlined),
          ),
          IconButton(
            tooltip: 'Refresh analytics',
            onPressed: () => ref.invalidate(dashboardProvider),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: SafeArea(
        child: state.when(
          loading: () => const LoadingView(),
          error: (_, __) => ErrorView(
            message: 'Could not load analytics.',
            onRetry: () => ref.invalidate(dashboardProvider),
          ),
          data: (data) => _buildBody(data, month),
        ),
      ),
    );
  }

  Widget _buildBody(DashboardSummary data, String month) {
    final currencies = data.activityCurrencies;
    final currency = _currency != null && currencies.contains(_currency)
        ? _currency!
        : (currencies.isNotEmpty ? currencies.first : null);

    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 28),
      children: [
        const Align(
            alignment: Alignment.centerLeft, child: MonthPeriodSelector()),
        const SizedBox(height: 10),
        if (!data.hasActivity || currency == null) ...[
          const SizedBox(height: 40),
          EmptyView(
            icon: Icons.insights_outlined,
            title: 'No analytics yet',
            message:
                'Add an income or expense transaction to see charts and category breakdowns. Transfers are not counted.',
          ),
        ] else ...[
          _Segments(
            selected: _tab,
            onChanged: (tab) => setState(() => _tab = tab),
          ),
          const SizedBox(height: 16),
          if (currencies.length > 1) ...[
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final code in currencies)
                  ChoiceChip(
                    label: Text(code),
                    selected: code == currency,
                    onSelected: (_) => setState(() => _currency = code),
                    showCheckmark: false,
                    selectedColor: AppColors.primary,
                    backgroundColor: Colors.white,
                    side: BorderSide.none,
                    labelStyle: TextStyle(
                      color: code == currency ? Colors.white : AppColors.ink,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 14),
          ],
          switch (_tab) {
            _Tab.expenses =>
              _breakdownTab(data, currency, month, income: false),
            _Tab.income => _breakdownTab(data, currency, month, income: true),
            _Tab.comparison => _comparisonTab(data, currency, month),
          },
        ],
      ],
    );
  }

  Widget _breakdownTab(
    DashboardSummary data,
    String currency,
    String month, {
    required bool income,
  }) {
    final totals = data.totalsFor(currency);
    final items = income
        ? (totals?.incomes ?? const <CategoryBreakdown>[])
        : (totals?.expenses ?? const <CategoryBreakdown>[]);
    final totalMinor =
        income ? (totals?.incomeMinor ?? 0) : (totals?.expenseMinor ?? 0);
    final label = income ? 'income' : 'expenses';

    if (items.isEmpty) {
      return Column(
        children: [
          const SizedBox(height: 40),
          EmptyView(
            icon: income ? Icons.savings_outlined : Icons.pie_chart_outline,
            title: 'No $label in ${monthLabel(month)}',
            message:
                'Only posted ${income ? 'income' : 'expense'} transactions are included.',
          ),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        BreakdownDonutCard(
          title: income ? 'Income by category' : 'Expense by category',
          currency: currency,
          totalMinor: totalMinor,
          items: items,
          centerLabel: income ? 'Total income' : 'Total spent',
        ),
        SectionHeader(
          income ? 'Income categories' : 'Expense categories',
          action: 'View all',
          onAction: () => context.go('/analytics/transactions'),
        ),
        SoftCard(
          child: BreakdownList(
            items: items,
            currency: currency,
            totalMinor: totalMinor,
          ),
        ),
      ],
    );
  }

  Widget _comparisonTab(DashboardSummary data, String currency, String month) {
    final points = data.trendFor(currency);
    final totals = data.totalsFor(currency);
    final hasTrend = points.any(
      (point) => point.incomeMinor != 0 || point.expenseMinor != 0,
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (totals != null)
          SoftCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${monthLabel(month)} · $currency',
                  style: const TextStyle(color: AppColors.muted, fontSize: 12),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: MetricFigure(
                        label: 'Income',
                        value: formatAccountMoney(totals.incomeMinor, currency),
                        color: AppColors.income,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: MetricFigure(
                        label: 'Expenses',
                        value:
                            formatAccountMoney(totals.expenseMinor, currency),
                        color: AppColors.expense,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: MetricFigure(
                        label: 'Net cash flow',
                        value: formatAccountMoney(totals.netMinor, currency,
                            showSign: true),
                        color: AppColors.ink,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        const SectionHeader('Income vs expenses · 6 months'),
        if (!hasTrend)
          const InlineMessage(
            icon: Icons.show_chart,
            message: 'No income or expense activity in the last six months.',
          )
        else ...[
          SoftCard(
            child: IncomeExpenseChart(points: points, currency: currency),
          ),
          const SectionHeader('Monthly breakdown'),
          SoftCard(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Column(
              children: [
                for (var i = points.length - 1; i >= 0; i--) ...[
                  _TrendRow(point: points[i]),
                  if (i > 0)
                    const Divider(height: 20, color: Color(0xFFE6E2F8)),
                ],
              ],
            ),
          ),
        ],
      ],
    );
  }
}

class _Segments extends StatelessWidget {
  const _Segments({required this.selected, required this.onChanged});

  final _Tab selected;
  final ValueChanged<_Tab> onChanged;

  @override
  Widget build(BuildContext context) {
    const labels = {
      _Tab.expenses: 'Expenses',
      _Tab.income: 'Income',
      _Tab.comparison: 'Comparison',
    };
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
      ),
      child: Row(
        children: [
          for (final tab in _Tab.values)
            Expanded(
              child: GestureDetector(
                onTap: () => onChanged(tab),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  decoration: BoxDecoration(
                    color: tab == selected
                        ? AppColors.primary
                        : Colors.transparent,
                    borderRadius: BorderRadius.circular(24),
                  ),
                  child: Text(
                    labels[tab]!,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: tab == selected ? Colors.white : AppColors.ink,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _TrendRow extends StatelessWidget {
  const _TrendRow({required this.point});

  final TrendPoint point;

  @override
  Widget build(BuildContext context) {
    final netColor = point.netMinor < 0
        ? AppColors.expense
        : (point.netMinor > 0 ? AppColors.income : AppColors.muted);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                monthLabel(point.month),
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
            Text(
              'Net ${formatAccountMoney(point.netMinor, point.currency, showSign: true)}',
              style: TextStyle(
                color: netColor,
                fontWeight: FontWeight.w800,
                fontSize: 13,
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          'Income ${formatAccountMoney(point.incomeMinor, point.currency)}  ·  '
          'Expenses ${formatAccountMoney(point.expenseMinor, point.currency)}',
          style: const TextStyle(color: AppColors.muted, fontSize: 12),
        ),
      ],
    );
  }
}
