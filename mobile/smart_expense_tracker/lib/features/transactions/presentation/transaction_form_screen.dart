import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/utils/money.dart';
import '../../accounts/domain/account.dart';
import '../../accounts/presentation/account_picker.dart';
import '../../categories/domain/category.dart';
import '../../categories/presentation/category_picker.dart';
import '../domain/transaction.dart';
import 'transaction_controller.dart';

class TransactionFormScreen extends ConsumerStatefulWidget {
  const TransactionFormScreen({super.key, this.initialType = TransactionType.expense, this.transaction});
  final TransactionType initialType;
  final FinancialTransaction? transaction;
  @override ConsumerState<TransactionFormScreen> createState() => _TransactionFormScreenState();
}

class _TransactionFormScreenState extends ConsumerState<TransactionFormScreen> {
  final _amount = TextEditingController();
  final _description = TextEditingController();
  late TransactionType _type;
  Account? _account;
  Account? _destination;
  Category? _category;
  bool _saving = false;

  @override void initState() {
    super.initState();
    final tx = widget.transaction;
    _type = tx?.type ?? widget.initialType;
    if (tx != null) {
      _amount.text = toApiDecimal(tx.amountMinor);
      _description.text = tx.description ?? '';
    }
  }
  @override void dispose() { _amount.dispose(); _description.dispose(); super.dispose(); }

  Future<void> _submit() async {
    final tx = widget.transaction;
    if ((_account == null && tx == null) || (_type != TransactionType.transfer && _category == null && tx?.categoryId == null)) return;
    int amount;
    try { amount = parseMinorUnits(_amount.text); } on FormatException { return; }
    final accountId = _account?.id ?? tx?.accountId;
    final destinationId = _destination?.id ?? tx?.destinationAccountId;
    if (amount <= 0 || accountId == null || (_type == TransactionType.transfer && (destinationId == null || destinationId == accountId))) return;
    setState(() => _saving = true);
    try {
      final payload = <String, dynamic>{
        'transactionType': _type.apiValue,
        'accountId': accountId,
        'currencyCode': tx?.currencyCode ?? _account!.currencyCode,
        'amount': toApiDecimal(amount),
        'transactionDate': tx?.date.toUtc().toIso8601String() ?? DateTime.now().toUtc().toIso8601String(),
        if (tx == null) 'idempotencyKey': 'mobile-${DateTime.now().microsecondsSinceEpoch}',
        if (_type == TransactionType.transfer) 'destinationAccountId': destinationId,
        if (_type != TransactionType.transfer) 'categoryId': _category?.id ?? tx?.categoryId,
        if (_description.text.trim().isNotEmpty) 'description': _description.text.trim(),
        if (tx != null) 'rowVersion': tx.rowVersion,
      };
      if (tx == null) {
        await ref.read(transactionsProvider.notifier).create(payload);
      } else {
        await ref.read(transactionsProvider.notifier).updateTransaction(tx.id, payload);
      }
      if (mounted) context.pop();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    } finally { if (mounted) setState(() => _saving = false); }
  }

  @override Widget build(BuildContext context) {
    final tx = widget.transaction;
    return Scaffold(
      appBar: AppBar(title: Text(tx == null ? 'Add transaction' : 'Edit transaction')),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        if (tx == null) SegmentedButton<TransactionType>(segments: [for (final type in TransactionType.values) ButtonSegment(value: type, label: Text(type.label))], selected: {_type}, onSelectionChanged: (v) => setState(() { _type = v.first; _category = null; _destination = null; })),
        const SizedBox(height: 20),
        TextField(controller: _amount, keyboardType: const TextInputType.numberWithOptions(decimal: true), decoration: InputDecoration(labelText: 'Amount', prefixText: '${tx == null ? '৳' : currencySymbolFor(tx.currencyCode)} ')),
        const SizedBox(height: 12),
        ListTile(title: Text(_account?.name ?? (tx == null ? 'Choose account' : 'Existing account')), subtitle: Text(_account?.currencyCode ?? tx?.currencyCode ?? ''), trailing: const Icon(Icons.chevron_right), onTap: tx == null ? () async { final a = await showAccountPicker(context, selectedId: _account?.id, currencyCode: _type == TransactionType.transfer ? _destination?.currencyCode : null); if (a != null) setState(() { _account = a; if (_destination?.id == a.id) _destination = null; }); } : null),
        if (_type == TransactionType.transfer) ListTile(title: Text(_destination?.name ?? (tx?.destinationAccountId == null ? 'Choose destination' : 'Existing destination')), trailing: const Icon(Icons.chevron_right), onTap: () async { final a = await showAccountPicker(context, selectedId: _destination?.id ?? tx?.destinationAccountId, currencyCode: _account?.currencyCode, excludeId: _account?.id ?? tx?.accountId); if (a != null) setState(() => _destination = a); }),
        if (_type != TransactionType.transfer) ListTile(title: Text(_category?.name ?? (tx?.categoryId == null ? 'Choose category' : 'Existing category')), trailing: const Icon(Icons.chevron_right), onTap: () async { final c = await showCategoryPicker(context, type: _type == TransactionType.income ? CategoryType.income : CategoryType.expense, selectedId: tx?.categoryId); if (c != null) setState(() => _category = c); }),
        const SizedBox(height: 12),
        TextField(controller: _description, maxLength: 500, decoration: const InputDecoration(labelText: 'Description (optional)')),
        const SizedBox(height: 24),
        FilledButton(onPressed: _saving ? null : _submit, child: Text(_saving ? 'Saving…' : tx == null ? 'Save transaction' : 'Update transaction')),
      ]),
    );
  }
}
