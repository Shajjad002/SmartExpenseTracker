import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:file_picker/file_picker.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/money.dart';
import '../../../shared/widgets/state_views.dart';
import '../domain/transaction.dart';
import 'transaction_controller.dart';

enum _Filter { all, income, expense, transfer }

class TransactionsScreen extends ConsumerStatefulWidget {
  const TransactionsScreen({super.key});
  @override
  ConsumerState<TransactionsScreen> createState() => _TransactionsScreenState();
}

class _TransactionsScreenState extends ConsumerState<TransactionsScreen> {
  final _search = TextEditingController();
  _Filter _filter = _Filter.all;
  final Set<String> _uploading = {};

  Future<void> _attachReceipt(FinancialTransaction tx) async {
    final selection = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: const ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
      withData: true,
    );
    if (selection == null || selection.files.isEmpty) {
      return;
    }
    final file = selection.files.single;
    if (file.bytes == null || file.size > 5 * 1024 * 1024) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Choose a receipt under 5 MB.')));
      }
      return;
    }
    setState(() => _uploading.add(tx.id));
    try {
      await ref
          .read(transactionsProvider.notifier)
          .uploadReceipt(tx.id, file.bytes!, file.name);
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(const SnackBar(content: Text('Receipt attached.')));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _uploading.remove(tx.id));
    }
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final txState = ref.watch(transactionsProvider);
    return Scaffold(
      appBar: AppBar(
        centerTitle: true,
        leading: IconButton(
          tooltip: 'Back',
          icon: const Icon(Icons.chevron_left, size: 30),
          onPressed: () =>
              context.canPop() ? context.pop() : context.go('/home'),
        ),
        title: const Text('Transactions',
            style: TextStyle(fontWeight: FontWeight.w800)),
        actions: [
          IconButton(
              onPressed: () => ref.invalidate(transactionsProvider),
              tooltip: 'Refresh',
              icon: const Icon(Icons.refresh))
        ],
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
                      label: Text(const {
                        _Filter.all: 'All',
                        _Filter.income: 'Income',
                        _Filter.expense: 'Expense',
                        _Filter.transfer: 'Transfer'
                      }[f]!),
                      selected: _filter == f,
                      showCheckmark: false,
                      onSelected: (_) => setState(() => _filter = f),
                      selectedColor: AppColors.primary,
                      backgroundColor: Colors.white,
                      side: BorderSide.none,
                      shape: const StadiumBorder(),
                      labelStyle: TextStyle(
                          color: _filter == f ? Colors.white : AppColors.ink,
                          fontWeight: FontWeight.w600),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
              child: txState.when(
            loading: () => const LoadingView(),
            error: (_, __) =>
                const ErrorView(message: 'Could not load transactions.'),
            data: (all) {
              final q = _search.text.trim().toLowerCase();
              final items = all
                  .where((t) =>
                      (_filter == _Filter.all ||
                          (_filter == _Filter.income &&
                              t.type == TransactionType.income) ||
                          (_filter == _Filter.expense &&
                              t.type == TransactionType.expense) ||
                          (_filter == _Filter.transfer &&
                              t.type == TransactionType.transfer)) &&
                      (q.isEmpty ||
                          (t.description ?? '').toLowerCase().contains(q)))
                  .toList();
              return Column(children: [
                Expanded(
                    child: items.isEmpty
                        ? const EmptyView(
                            icon: Icons.receipt_long_outlined,
                            title: 'No transactions found',
                            message: 'Try a different search or filter.')
                        : ListView.separated(
                            padding: const EdgeInsets.symmetric(horizontal: 20),
                            itemCount: items.length,
                            separatorBuilder: (_, __) => const Divider(
                                height: 1, color: Color(0xFFE6E2F8)),
                            itemBuilder: (context, i) {
                              final tx = items[i];
                              final signed = tx.type == TransactionType.income
                                  ? tx.amountMinor
                                  : -tx.amountMinor;
                              return ListTile(
                                leading: CircleAvatar(
                                    child: Icon(tx.type ==
                                            TransactionType.income
                                        ? Icons.south_west
                                        : tx.type == TransactionType.transfer
                                            ? Icons.swap_horiz
                                            : Icons.north_east)),
                                title: Text(tx.description?.isNotEmpty == true
                                    ? tx.description!
                                    : tx.type.label),
                                subtitle: Text(
                                    '${tx.type.label} • ${formatDateTime(tx.date)}${tx.status == 'Voided' ? ' • Voided' : ''}'),
                                trailing: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      if (tx.receiptFileName != null)
                                        const Padding(
                                            padding: EdgeInsets.only(right: 8),
                                            child: Icon(Icons.attach_file,
                                                size: 18)),
                                      Text(formatAccountMoney(
                                          signed, tx.currencyCode,
                                          showSign: true)),
                                      if (tx.status == 'Posted')
                                        IconButton(
                                            tooltip: tx.receiptFileName == null
                                                ? 'Attach receipt'
                                                : 'Replace receipt',
                                            onPressed:
                                                _uploading.contains(tx.id)
                                                    ? null
                                                    : () => _attachReceipt(tx),
                                            icon: _uploading.contains(tx.id)
                                                ? const SizedBox(
                                                    width: 18,
                                                    height: 18,
                                                    child:
                                                        CircularProgressIndicator(
                                                            strokeWidth: 2))
                                                : const Icon(
                                                    Icons.add_a_photo_outlined,
                                                    size: 18)),
                                    ]),
                                onTap: tx.status == 'Posted'
                                    ? () => context.push(
                                        '/transactions/${tx.id}/edit',
                                        extra: tx)
                                    : null,
                                onLongPress: tx.status == 'Posted'
                                    ? () async {
                                        final confirm = await showDialog<bool>(
                                            context: context,
                                            builder: (context) => AlertDialog(
                                                    title: const Text(
                                                        'Void transaction?'),
                                                    content: const Text(
                                                        'A reversal will be added to the ledger.'),
                                                    actions: [
                                                      TextButton(
                                                          onPressed: () =>
                                                              Navigator.pop(
                                                                  context,
                                                                  false),
                                                          child: const Text(
                                                              'Cancel')),
                                                      FilledButton(
                                                          onPressed: () =>
                                                              Navigator.pop(
                                                                  context,
                                                                  true),
                                                          child: const Text(
                                                              'Void'))
                                                    ]));
                                        if (confirm == true &&
                                            context.mounted) {
                                          await ref
                                              .read(
                                                  transactionsProvider.notifier)
                                              .voidTransaction(tx.id);
                                        }
                                      }
                                    : null,
                              );
                            },
                          )),
              ]);
            },
          )),
        ],
      ),
    );
  }
}
