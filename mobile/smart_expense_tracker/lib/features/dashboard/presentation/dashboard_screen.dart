import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../authentication/presentation/auth_controller.dart';
import '../../budgets/budgets_screen.dart';
import '../data/dashboard_provider.dart';
import 'widgets/ui_kit.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(dashboardProvider);
    final month = ref.watch(dashboardMonthProvider);
    final first = (ref.watch(authControllerProvider).user?.fullName ?? 'there').split(' ').first;
    return Scaffold(body: SafeArea(child: state.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (_, __) => Center(child: TextButton(onPressed: () => ref.invalidate(dashboardProvider), child: const Text('Could not load dashboard. Retry'))),
      data: (data) => RefreshIndicator(onRefresh: () async { await ref.refresh(dashboardProvider.future); },
        child: ListView(padding: const EdgeInsets.all(20), children: [
          Text('Hello, $first', style: Theme.of(context).textTheme.headlineSmall),
          Row(children: [
            TextButton(onPressed: () async {
              final selected = await showDatePicker(context: context, initialDate: DateTime.parse('$month-01'), firstDate: DateTime(2000), lastDate: DateTime(2100));
              if (selected != null) ref.read(dashboardMonthProvider.notifier).state = '${selected.year}-${selected.month.toString().padLeft(2, '0')}';
            }, child: Text('Period: $month')),
            const Spacer(),
            TextButton(onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const BudgetsScreen())), child: const Text('Budgets')),
          ]),
          SectionHeader('Account balances'),
          for (final a in data['accounts'] as List)
            ListTile(title: Text('${a['accountName']}'), subtitle: Text('${a['currencyCode']} ${a['currentBalance']}')),
          SectionHeader('Income and expenses'),
          if ((data['currencies'] as List).isEmpty) const Text('No activity for this month'),
          for (final raw in data['currencies'] as List)
            Builder(builder: (_) {
              final c = Map<String, dynamic>.from(raw as Map);
              final income = double.tryParse('${c['income']}') ?? 0;
              final expense = double.tryParse('${c['expense']}') ?? 0;
              final max = income > expense ? income : expense;
              return SoftCard(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('${c['currency']}'),
                Text('Income: ${c['income']}'),
                LinearProgressIndicator(value: max == 0 ? 0 : income / max),
                Text('Expenses: ${c['expense']}'),
                LinearProgressIndicator(value: max == 0 ? 0 : expense / max),
                Text('Net cash flow: ${(income - expense).toStringAsFixed(2)}'),
                const Text('Expense breakdown'),
                for (final row in c['categories'] as List)
                  Text('${row['categoryId']}: ${row['amount']}'),
              ]));
            }),
          SectionHeader('Six-month trend'),
          for (final t in data['trend'] as List)
            ListTile(title: Text('${t['month']} · ${t['currency']}'), subtitle: Text('Income ${t['income']} · Expenses ${t['expense']}')),
          SectionHeader('Budget progress'),
          for (final b in data['budgets'] as List)
            ListTile(title: Text('${b['name']}'), subtitle: Text('${b['currency']} ${b['spent']} / ${b['target']}${b['thresholdReached'] == true ? ' • Alert threshold reached' : ''}')),
          SectionHeader('Recent transactions'),
          if ((data['recent'] as List).isEmpty) const Text('No transactions'),
          for (final tx in data['recent'] as List)
            ListTile(title: Text('${tx['description'] ?? tx['transactionType']}'), subtitle: Text('${tx['transactionType']} · ${tx['currencyCode']} ${tx['amount']}')),
        ])),
    )));
  }
}


