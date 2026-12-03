import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/money.dart';
import '../../../shared/widgets/state_views.dart';
import '../../dashboard/data/mock_data.dart';
import '../../dashboard/presentation/widgets/ui_kit.dart';

enum _Filter { all, income, expense }

class TransactionsScreen extends StatefulWidget {
  const TransactionsScreen({super.key});
  @override
  State<TransactionsScreen> createState() => _TransactionsScreenState();
}

class _TransactionsScreenState extends State<TransactionsScreen> {
  final _search = TextEditingController();
  _Filter _filter = _Filter.all;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  List<MockTx> get _visible {
    final q = _search.text.trim().toLowerCase();
    return mockTransactions.where((t) {
      if (_filter == _Filter.income && !t.isIncome) return false;
      if (_filter == _Filter.expense && t.isIncome) return false;
      return q.isEmpty || t.title.toLowerCase().contains(q) || t.category.name.toLowerCase().contains(q);
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final items = _visible;
    final totalExpenses = items.where((t) => !t.isIncome).fold<int>(0, (a, t) => a + t.amountMinor.abs());
    return Scaffold(
      appBar: AppBar(
        centerTitle: true,
        leading: IconButton(
          tooltip: 'Back',
          icon: const Icon(Icons.chevron_left, size: 30),
          onPressed: () => context.canPop() ? context.pop() : context.go('/home'),
        ),
        title: const Text('Transactions', style: TextStyle(fontWeight: FontWeight.w800)),
        actions: [IconButton(onPressed: () {}, tooltip: 'Filters', icon: const Icon(Icons.tune))],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
            child: TextField(
              controller: _search,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(
                hintText: 'Search transactions…',
                prefixIcon: Icon(Icons.search),
                contentPadding: EdgeInsets.symmetric(vertical: 14),
              ),
            ),
          ),
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 20),
              children: [
                for (final f in _Filter.values)
                  Padding(
                    padding: const EdgeInsets.only(right: 10),
                    child: ChoiceChip(
                      label: Text(const {_Filter.all: 'All', _Filter.income: 'Income', _Filter.expense: 'Expense'}[f]!),
                      selected: _filter == f,
                      showCheckmark: false,
                      onSelected: (_) => setState(() => _filter = f),
                      selectedColor: AppColors.primary,
                      backgroundColor: Colors.white,
                      side: BorderSide.none,
                      shape: const StadiumBorder(),
                      labelStyle: TextStyle(color: _filter == f ? Colors.white : AppColors.ink, fontWeight: FontWeight.w600),
                    ),
                  ),
                const Chip(label: Text('This Month ⌄'), backgroundColor: Colors.white, side: BorderSide.none, shape: StadiumBorder()),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: items.isEmpty
                ? const EmptyView(icon: Icons.receipt_long_outlined, title: 'No transactions found', message: 'Try a different search or filter.')
                : ListView.separated(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    itemCount: items.length,
                    separatorBuilder: (_, __) => const Divider(height: 1, color: Color(0xFFE6E2F8)),
                    itemBuilder: (_, i) => TransactionTile(tx: items[i], subtitle: formatDateTime(items[i].when), colorExpense: true),
                  ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
            child: SoftCard(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              child: Row(
                children: [
                  const Icon(Icons.bar_chart_rounded, color: AppColors.primary),
                  const SizedBox(width: 10),
                  const Expanded(child: Text('Total Expenses', style: TextStyle(fontWeight: FontWeight.w600))),
                  Text(formatMoney(totalExpenses), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
