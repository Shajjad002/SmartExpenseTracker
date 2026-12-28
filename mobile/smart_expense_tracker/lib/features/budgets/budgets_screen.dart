import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/app_colors.dart';
import '../../core/utils/money.dart';
import '../../core/utils/month.dart';
import '../authentication/presentation/auth_controller.dart';
import '../categories/presentation/categories_controller.dart';
import '../dashboard/data/dashboard_provider.dart';
import '../dashboard/domain/dashboard_summary.dart';

class BudgetsScreen extends ConsumerWidget {
  const BudgetsScreen({super.key});

  Future<void> edit(BuildContext context, WidgetRef ref,
      [DashboardBudget? item]) async {
    final name = TextEditingController(text: item?.name);
    final target = TextEditingController(text: item?.target);
    final currency = TextEditingController(text: item?.currency ?? 'BDT');
    final month = TextEditingController(
        text: item?.month ?? ref.read(dashboardMonthProvider));
    var category = item?.categoryId;
    final categories = await ref.read(categoriesProvider.future);
    if (!context.mounted) return;
    if (category != null &&
        !categories.any((c) =>
            c.id == category && c.type.apiValue == 'Expense' && c.isActive)) {
      category = null;
    }
    final threshold =
        TextEditingController(text: (item?.threshold ?? 80).toString());

    final result = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(item == null ? 'Create budget' : 'Edit budget'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: name,
                decoration: const InputDecoration(labelText: 'Name'),
              ),
              TextField(
                controller: target,
                decoration: const InputDecoration(labelText: 'Limit'),
                keyboardType: TextInputType.number,
              ),
              TextField(
                controller: currency,
                enabled: item == null,
                decoration: const InputDecoration(labelText: 'Currency code'),
              ),
              TextField(
                controller: month,
                decoration: const InputDecoration(labelText: 'Month YYYY-MM'),
              ),
              StatefulBuilder(
                builder: (context, setState) => DropdownButtonFormField<String>(
                  value: category,
                  decoration:
                      const InputDecoration(labelText: 'Expense category'),
                  items: [
                    const DropdownMenuItem<String>(
                      value: '',
                      child: Text('All categories'),
                    ),
                    for (final c in categories.where(
                        (c) => c.type.apiValue == 'Expense' && c.isActive))
                      DropdownMenuItem<String>(
                          value: c.id, child: Text(c.name)),
                  ],
                  onChanged: (value) =>
                      setState(() => category = value == '' ? null : value),
                ),
              ),
              TextField(
                controller: threshold,
                decoration:
                    const InputDecoration(labelText: 'Alert threshold %'),
                keyboardType: TextInputType.number,
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Save'),
          ),
        ],
      ),
    );
    if (result == true) {
      try {
        final data = <String, dynamic>{
          'name': name.text.trim(),
          'target': target.text.trim(),
          'month': month.text.trim(),
          'threshold': int.parse(threshold.text),
          'categoryId': category,
        };
        final dio = ref.read(apiClientProvider).dio;
        if (item == null) {
          data['currency'] = currency.text.trim().toUpperCase();
          await dio.post('/planning/budgets', data: data);
        } else {
          await dio.patch('/planning/budgets/${item.id}', data: data);
        }
        ref.invalidate(dashboardProvider);
      } catch (_) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
                content: Text('Could not save budget. Check the values.')),
          );
        }
      }
    }
    for (final controller in [name, target, currency, month, threshold]) {
      controller.dispose();
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = ref.watch(dashboardProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Budgets')),
      floatingActionButton: FloatingActionButton(
        onPressed: () => edit(context, ref),
        child: const Icon(Icons.add),
      ),
      body: data.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => Center(
          child: TextButton(
            onPressed: () => ref.invalidate(dashboardProvider),
            child: const Text('Retry'),
          ),
        ),
        data: (summary) {
          final budgets = summary.budgets;
          if (budgets.isEmpty) {
            return Center(
              child: Text('No budgets for ${monthLabel(summary.month)}'),
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 88),
            itemCount: budgets.length,
            separatorBuilder: (_, __) => const SizedBox(height: 8),
            itemBuilder: (context, index) {
              final budget = budgets[index];
              final progress = budget.progress.clamp(0.0, 1.0).toDouble();
              final color = budget.spentMinor > budget.targetMinor
                  ? AppColors.expense
                  : (budget.thresholdReached
                      ? AppColors.orange
                      : AppColors.income);
              return Card(
                child: ListTile(
                  title: Text(
                    budget.name,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  subtitle: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const SizedBox(height: 4),
                      Text(
                        '${formatAccountMoney(budget.spentMinor, budget.currency)} of '
                        '${formatAccountMoney(budget.targetMinor, budget.currency)}'
                        '${budget.thresholdReached ? ' • Threshold reached' : ''}',
                        style: const TextStyle(fontSize: 12),
                      ),
                      const SizedBox(height: 6),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(6),
                        child: LinearProgressIndicator(
                          value: progress,
                          minHeight: 6,
                          backgroundColor: AppColors.background,
                          color: color,
                        ),
                      ),
                    ],
                  ),
                  trailing: PopupMenuButton<String>(
                    onSelected: (action) async {
                      if (action == 'edit') {
                        await edit(context, ref, budget);
                      } else {
                        final confirmed = await showDialog<bool>(
                          context: context,
                          builder: (c) => AlertDialog(
                            title: const Text('Delete budget?'),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(c, false),
                                child: const Text('Cancel'),
                              ),
                              TextButton(
                                onPressed: () => Navigator.pop(c, true),
                                child: const Text('Delete'),
                              ),
                            ],
                          ),
                        );
                        if (confirmed == true) {
                          try {
                            await ref
                                .read(apiClientProvider)
                                .dio
                                .delete('/planning/budgets/${budget.id}');
                            ref.invalidate(dashboardProvider);
                          } catch (_) {
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                    content: Text('Could not delete budget')),
                              );
                            }
                          }
                        }
                      }
                    },
                    itemBuilder: (_) => const [
                      PopupMenuItem(value: 'edit', child: Text('Edit')),
                      PopupMenuItem(value: 'delete', child: Text('Delete')),
                    ],
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
