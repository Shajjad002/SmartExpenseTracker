import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/money.dart';
import '../../../categories/presentation/category_visuals.dart';
import '../../domain/dashboard_summary.dart';
import 'ui_kit.dart';

String _hexFor(CategoryBreakdown item, int index) {
  final color = item.color?.trim();
  if (color != null && color.isNotEmpty) return color;
  return categoryPalette[index % categoryPalette.length];
}

Color _colorFor(CategoryBreakdown item, int index) =>
    categoryColor(_hexFor(item, index), fallback: AppColors.primary);

int _roundedPercent(int amount, int total) =>
    total <= 0 ? 0 : (amount * 100 / total).round();

/// Donut + compact legend for one currency's category breakdown.
class BreakdownDonutCard extends StatelessWidget {
  const BreakdownDonutCard({
    super.key,
    required this.title,
    required this.currency,
    required this.totalMinor,
    required this.items,
    required this.centerLabel,
  });

  final String title;
  final String currency;
  final int totalMinor;
  final List<CategoryBreakdown> items;
  final String centerLabel;

  @override
  Widget build(BuildContext context) {
    final total = totalMinor > 0
        ? totalMinor
        : items.fold<int>(0, (sum, item) => sum + item.amountMinor);
    final slices = [
      for (var i = 0; i < items.length; i++)
        DonutSlice(
          value: items[i].amountMinor.toDouble(),
          color: _colorFor(items[i], i),
          label: items[i].name,
        ),
    ];
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                      fontSize: 15, fontWeight: FontWeight.w700),
                ),
              ),
              Text(
                formatAccountMoney(total, currency),
                style:
                    const TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              DonutChart(
                slices: slices,
                centerTop: formatAccountMoney(total, currency),
                centerBottom: centerLabel,
                size: 150,
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    for (var i = 0; i < items.length; i++)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 4),
                        child: Row(
                          children: [
                            Container(
                              width: 8,
                              height: 8,
                              decoration: BoxDecoration(
                                color: _colorFor(items[i], i),
                                shape: BoxShape.circle,
                              ),
                            ),
                            const SizedBox(width: 7),
                            Expanded(
                              child: Text(
                                items[i].name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 12),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              '${_roundedPercent(items[i].amountMinor, total)}%',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Detailed category rows with icons, amount share and progress bars (Analytics tabs).
class BreakdownList extends StatelessWidget {
  const BreakdownList({
    super.key,
    required this.items,
    required this.currency,
    required this.totalMinor,
  });

  final List<CategoryBreakdown> items;
  final String currency;
  final int totalMinor;

  @override
  Widget build(BuildContext context) {
    final total = totalMinor > 0
        ? totalMinor
        : items.fold<int>(0, (sum, item) => sum + item.amountMinor);
    final denom = total <= 0 ? 1 : total;
    return Column(
      children: [
        for (var i = 0; i < items.length; i++)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Row(
              children: [
                CategoryAvatar(
                  icon: items[i].icon,
                  color: _hexFor(items[i], i),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              items[i].name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            formatAccountMoney(items[i].amountMinor, currency),
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(6),
                        child: LinearProgressIndicator(
                          value: (items[i].amountMinor / denom)
                              .clamp(0.0, 1.0)
                              .toDouble(),
                          minHeight: 6,
                          backgroundColor: AppColors.background,
                          color: _colorFor(items[i], i),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${_roundedPercent(items[i].amountMinor, total)}% of total',
                        style: const TextStyle(
                            color: AppColors.muted, fontSize: 11),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
