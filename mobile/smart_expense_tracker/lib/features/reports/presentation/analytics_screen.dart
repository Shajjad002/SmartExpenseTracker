import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/money.dart';
import '../../../shared/widgets/state_views.dart';
import '../../dashboard/data/mock_data.dart';
import '../../dashboard/presentation/widgets/ui_kit.dart';

enum _Tab { expenses, income, comparison }

class AnalyticsScreen extends StatefulWidget {
  const AnalyticsScreen({super.key});
  @override
  State<AnalyticsScreen> createState() => _AnalyticsScreenState();
}

class _AnalyticsScreenState extends State<AnalyticsScreen> {
  _Tab _tab = _Tab.expenses;

  @override
  Widget build(BuildContext context) {
    final total = mockExpenseByCategory.fold<int>(0, (a, b) => a + b.amountMinor);
    return Scaffold(
      appBar: AppBar(
        centerTitle: true,
        title: const Text('Analytics', style: TextStyle(fontWeight: FontWeight.w800)),
        actions: [IconButton(onPressed: () {}, tooltip: 'Pick period', icon: const Icon(Icons.calendar_month_outlined))],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          _Segments(selected: _tab, onChanged: (t) => setState(() => _tab = t)),
          const SizedBox(height: 20),
          if (_tab != _Tab.expenses)
            const SizedBox(height: 280, child: EmptyView(icon: Icons.insights_outlined, title: 'Coming soon', message: 'Income and comparison reports arrive in Sprint 7.'))
          else ...[
            Row(
              children: [
                DonutChart(data: mockExpenseByCategory, centerTop: formatMoneyWhole(total), centerBottom: 'Total Spent'),
                const SizedBox(width: 18),
                Expanded(
                  child: Column(
                    children: [
                      for (final d in mockExpenseByCategory)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: Row(
                            children: [
                              CircleAvatar(radius: 5, backgroundColor: d.category.color),
                              const SizedBox(width: 8),
                              Expanded(child: Text(d.category.name, style: const TextStyle(fontSize: 13), overflow: TextOverflow.ellipsis)),
                              Text('${(d.amountMinor * 100 / total).round()}%', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            SoftCard(
              color: AppColors.primarySoft,
              child: Row(
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
                    child: const Icon(Icons.trending_up, color: AppColors.primary),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Total Expense', style: TextStyle(color: AppColors.muted)),
                        Text(formatMoneyWhole(total), style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                      ],
                    ),
                  ),
                  const Text('↘ 6.1%', style: TextStyle(color: AppColors.income, fontWeight: FontWeight.w700)),
                ],
              ),
            ),
            SectionHeader('Expense by Category', action: 'View All', onAction: () => context.go('/analytics/transactions')),
            for (final d in mockExpenseByCategory) _CategoryRow(spend: d, total: total),
          ],
        ],
      ),
    );
  }
}

class _Segments extends StatelessWidget {
  const _Segments({required this.selected, required this.onChanged});
  final _Tab selected;
  final ValueChanged<_Tab> onChanged;

  @override
  Widget build(BuildContext context) {
    const labels = {_Tab.expenses: 'Expenses', _Tab.income: 'Income', _Tab.comparison: 'Comparison'};
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(28)),
      child: Row(
        children: [
          for (final t in _Tab.values)
            Expanded(
              child: GestureDetector(
                onTap: () => onChanged(t),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  decoration: BoxDecoration(color: t == selected ? AppColors.primary : Colors.transparent, borderRadius: BorderRadius.circular(24)),
                  child: Text(labels[t]!,
                      textAlign: TextAlign.center,
                      style: TextStyle(color: t == selected ? Colors.white : AppColors.ink, fontWeight: FontWeight.w600)),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _CategoryRow extends StatelessWidget {
  const _CategoryRow({required this.spend, required this.total});
  final CategorySpend spend;
  final int total;

  @override
  Widget build(BuildContext context) {
    final pct = spend.amountMinor / total;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          CategoryIcon(spend.category),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(spend.category.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: LinearProgressIndicator(value: pct, minHeight: 6, backgroundColor: Colors.white, color: spend.category.color),
                ),
              ],
            ),
          ),
          const SizedBox(width: 14),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(formatMoneyWhole(spend.amountMinor), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              Text('${(pct * 100).round()}%', style: const TextStyle(color: AppColors.muted, fontSize: 12)),
            ],
          ),
        ],
      ),
    );
  }
}
