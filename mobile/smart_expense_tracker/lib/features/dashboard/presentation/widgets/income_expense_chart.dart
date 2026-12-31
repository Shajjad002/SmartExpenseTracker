import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/money.dart';
import '../../../../core/utils/month.dart';
import '../../domain/dashboard_summary.dart';

/// Grouped income-vs-expense bars for one currency over the dashboard's six-month window.
class IncomeExpenseChart extends StatelessWidget {
  const IncomeExpenseChart({
    super.key,
    required this.points,
    required this.currency,
  });

  final List<TrendPoint> points;
  final String currency;

  @override
  Widget build(BuildContext context) {
    final maxValue = points.fold<int>(
      0,
      (max, point) =>
          math.max(max, math.max(point.incomeMinor, point.expenseMinor)),
    );
    final allZero = maxValue <= 0;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const _Legend(color: AppColors.income, label: 'Income'),
            const SizedBox(width: 16),
            const _Legend(color: AppColors.expense, label: 'Expenses'),
            const Spacer(),
            Text(
              currency,
              style: const TextStyle(
                color: AppColors.muted,
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (allZero || points.isEmpty)
          const SizedBox(
            height: 140,
            child: Center(
              child: Text(
                'No income or expense activity in these months.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppColors.muted, fontSize: 13),
              ),
            ),
          )
        else ...[
          SizedBox(
            height: 150,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (final point in points)
                  Expanded(
                    child: _MonthBars(
                      point: point,
                      maxValue: maxValue,
                      currency: currency,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              for (final point in points)
                Expanded(
                  child: Text(
                    monthShort(point.month),
                    textAlign: TextAlign.center,
                    style:
                        const TextStyle(color: AppColors.muted, fontSize: 11),
                  ),
                ),
            ],
          ),
        ],
      ],
    );
  }
}

class _Legend extends StatelessWidget {
  const _Legend({required this.color, required this.label});

  final Color color;
  final String label;

  @override
  Widget build(BuildContext context) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 8,
            height: 8,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 6),
          Text(label,
              style:
                  const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
        ],
      );
}

class _MonthBars extends StatelessWidget {
  const _MonthBars({
    required this.point,
    required this.maxValue,
    required this.currency,
  });

  final TrendPoint point;
  final int maxValue;
  final String currency;

  @override
  Widget build(BuildContext context) {
    final incomeLabel = formatAccountMoney(point.incomeMinor, currency);
    final expenseLabel = formatAccountMoney(point.expenseMinor, currency);
    return Semantics(
      label:
          '${monthLabel(point.month)}: income $incomeLabel, expenses $expenseLabel',
      child: LayoutBuilder(
        builder: (context, constraints) {
          double barHeight(int value) =>
              maxValue <= 0 ? 0.0 : constraints.maxHeight * (value / maxValue);
          return Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _Bar(
                height: math.max(barHeight(point.incomeMinor), 2.0),
                color: AppColors.income,
                tooltip: '${monthLabel(point.month)} income: $incomeLabel',
              ),
              const SizedBox(width: 3),
              _Bar(
                height: math.max(barHeight(point.expenseMinor), 2.0),
                color: AppColors.expense,
                tooltip: '${monthLabel(point.month)} expenses: $expenseLabel',
              ),
            ],
          );
        },
      ),
    );
  }
}

class _Bar extends StatelessWidget {
  const _Bar(
      {required this.height, required this.color, required this.tooltip});

  final double height;
  final Color color;
  final String tooltip;

  @override
  Widget build(BuildContext context) => Tooltip(
        message: tooltip,
        child: Container(
          width: 10,
          height: height,
          decoration: BoxDecoration(
            color: color,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(4)),
          ),
        ),
      );
}
