import '../categories/presentation/categories_controller.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../authentication/presentation/auth_controller.dart';
import '../../dashboard/data/dashboard_provider.dart';

class BudgetsScreen extends ConsumerWidget {
  const BudgetsScreen({super.key});
  Future<void> edit(BuildContext context, WidgetRef ref, [Map<String, dynamic>? item]) async {
    final name = TextEditingController(text: item?['name'] as String?);
    final target = TextEditingController(text: item?['target'] as String?);
    final currency = TextEditingController(text: item?['currency'] as String? ?? 'BDT');
    final month = TextEditingController(text: item?['month'] as String? ?? ref.read(dashboardMonthProvider));
    String? category = item?['categoryId']?.toString();
    final categories = await ref.read(categoriesProvider.future);
    if (!context.mounted) return;
    final threshold = TextEditingController(text: item?['threshold']?.toString() ?? '80');
    final result = await showDialog<bool>(context: context, builder: (context) => AlertDialog(
      title: Text(item == null ? 'Create budget' : 'Edit budget'),
      content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
        TextField(controller: name, decoration: const InputDecoration(labelText: 'Name')),
        TextField(controller: target, decoration: const InputDecoration(labelText: 'Limit'), keyboardType: TextInputType.number),
        TextField(controller: currency, decoration: const InputDecoration(labelText: 'Currency code')),
        TextField(controller: month, decoration: const InputDecoration(labelText: 'Month YYYY-MM')),
                StatefulBuilder(builder: (context, setState) => DropdownButtonFormField<String>(
          value: category,
          decoration: const InputDecoration(labelText: 'Expense category'),
          items: [
            const DropdownMenuItem<String>(value: '', child: Text('All categories')),
            for (final c in categories.where((c) => c.type.apiValue == 'Expense' && c.isActive))
              DropdownMenuItem<String>(value: c.id, child: Text(c.name)),
          ],
          onChanged: (value) => setState(() => category = value == '' ? null : value),
        )),
        TextField(controller: threshold, decoration: const InputDecoration(labelText: 'Alert threshold %'), keyboardType: TextInputType.number),
      ])),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Save')),
      ],
    ));
    if (result == true) {
      try {
        final data = <String, dynamic>{'name': name.text.trim(), 'target': target.text.trim(),
          'month': month.text.trim(), 'threshold': int.parse(threshold.text)};
        data['categoryId'] = category;
        final dio = ref.read(apiClientProvider).dio;
        if (item == null) {
          data['currency'] = currency.text.trim().toUpperCase();
          await dio.post('/planning/budgets', data: data);
        } else {
          await dio.patch('/planning/budgets/${item['id']}', data: data);
        }
        ref.invalidate(dashboardProvider);
      } catch (_) {
        if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not save budget. Check the values.')));
      }
    }
    for (final controller in [name, target, currency, month, threshold]) { controller.dispose(); }
  }
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = ref.watch(dashboardProvider);
    return Scaffold(appBar: AppBar(title: const Text('Budgets')), floatingActionButton: FloatingActionButton(onPressed: () => edit(context, ref), child: const Icon(Icons.add)),
      body: data.when(loading: () => const Center(child: CircularProgressIndicator()), error: (_, __) => Center(child: TextButton(onPressed: () => ref.invalidate(dashboardProvider), child: const Text('Retry'))),
      data: (value) {
        final budgets = value['budgets'] as List;
        if (budgets.isEmpty) return const Center(child: Text('No budgets for this month'));
        return ListView(children: [for (final raw in budgets)
          Builder(builder: (context) {
            final b = Map<String, dynamic>.from(raw as Map);
            final target = double.tryParse('${b['target']}') ?? 0;
            final spent = double.tryParse('${b['spent']}') ?? 0;
            return ListTile(title: Text('${b['name']}'), subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('${b['currency']} $spent / $target ${b['thresholdReached'] == true ? '• Threshold reached' : ''}'),
              LinearProgressIndicator(value: target > 0 ? (spent / target).clamp(0.0, 1.0).toDouble() : 0),
            ]), trailing: PopupMenuButton<String>(onSelected: (action) async {
              if (action == 'edit') { await edit(context, ref, b); } else {
                final confirmed = await showDialog<bool>(context: context, builder: (c) => AlertDialog(title: const Text('Delete budget?'), actions: [
                  TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancel')),
                  TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Delete')),
                ]));
                if (confirmed == true) {
                  try { await ref.read(apiClientProvider).dio.delete('/planning/budgets/${b['id']}'); ref.invalidate(dashboardProvider); }
                  catch (_) { if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not delete budget'))); }
                }
              }
            }, itemBuilder: (_) => const [PopupMenuItem(value: 'edit', child: Text('Edit')), PopupMenuItem(value: 'delete', child: Text('Delete'))]));
          })
        ]);
      }));
  }
}

