import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/month.dart';
import '../../data/dashboard_provider.dart';

/// Month selector shared by Home and Analytics. Changing it refreshes `dashboardProvider`.
class MonthPeriodSelector extends ConsumerWidget {
  const MonthPeriodSelector({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final month = ref.watch(dashboardMonthProvider);
    final notifier = ref.read(dashboardMonthProvider.notifier);

    Future<void> pickMonth() async {
      final current = DateTime.parse('$month-01');
      final picked = await showDatePicker(
        context: context,
        initialDate: current,
        firstDate: DateTime(2000),
        lastDate: DateTime(2100),
        helpText: 'Select month',
      );
      if (picked != null) notifier.state = monthKey(picked);
    }

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(
          tooltip: 'Previous month',
          visualDensity: VisualDensity.compact,
          onPressed: () => notifier.state = shiftMonth(month, -1),
          icon: const Icon(Icons.chevron_left),
        ),
        TextButton.icon(
          onPressed: pickMonth,
          style: TextButton.styleFrom(
            foregroundColor: AppColors.ink,
            padding: const EdgeInsets.symmetric(horizontal: 8),
          ),
          icon: const Icon(Icons.calendar_month_outlined, size: 18),
          label: Text(
            monthLabel(month),
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
        IconButton(
          tooltip: 'Next month',
          visualDensity: VisualDensity.compact,
          onPressed: () => notifier.state = shiftMonth(month, 1),
          icon: const Icon(Icons.chevron_right),
        ),
      ],
    );
  }
}
