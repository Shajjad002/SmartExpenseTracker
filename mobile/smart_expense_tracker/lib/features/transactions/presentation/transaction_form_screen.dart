import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/utils/money.dart';
import '../../accounts/domain/account.dart';
import '../../accounts/presentation/account_picker.dart';
import '../../categories/domain/category.dart';
import '../../categories/presentation/category_picker.dart';
import 'transaction_controller.dart';
import '../domain/transaction.dart';

class TransactionFormScreen extends ConsumerStatefulWidget {
  const TransactionFormScreen({super.key, this.initialType = TransactionType.expense});
  final TransactionType initialType;
  @override ConsumerState<TransactionFormScreen> createState() => _TransactionFormScreenState();
}

class _TransactionFormScreenState extends ConsumerState<TransactionFormScreen> {
  final _amount = TextEditingController(); final _description = TextEditingController();
  late TransactionType _type; Account? _account; Account? _destination; Category? _category; bool _saving = false;
  @override void initState() { super.initState(); _type = widget.initialType; }
  @override void dispose() { _amount.dispose(); _description.dispose(); super.dispose(); }

  Future<void> _submit() async {
    if (_account == null || (_type != TransactionType.transfer && _category == null)) return;
    int amount; try { amount = parseMinorUnits(_amount.text); } on FormatException { return; }
    if (amount <= 0 || (_type == TransactionType.transfer && (_destination == null || _destination!.id == _account!.id))) return;
    setState(() => _saving = true);
    try {
      final key = 'mobile-${DateTime.now().microsecondsSinceEpoch}';
      await ref.read(transactionsProvider.notifier).create({
        'transactionType': _type.apiValue, 'accountId': _account!.id, 'currencyCode': _account!.currencyCode,
        'amount': toApiDecimal(amount), 'transactionDate': DateTime.now().toUtc().toIso8601String(),
        'idempotencyKey': key, if (_type == TransactionType.transfer) 'destinationAccountId': _destination!.id,
        if (_category != null) 'categoryId': _category!.id,
        if (_description.text.trim().isNotEmpty) 'description': _description.text.trim(),
      });
      if (mounted) context.pop();
    } catch (e) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString()))); }
    finally { if (mounted) setState(() => _saving = false); }
  }

  @override Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Add transaction')),
    body: ListView(padding: const EdgeInsets.all(20), children: [
      SegmentedButton<TransactionType>(segments: [for (final type in TransactionType.values) ButtonSegment(value: type, label: Text(type.label))], selected: {_type}, onSelectionChanged: (v) => setState(() { _type = v.first; _category = null; _destination = null; })),
      const SizedBox(height: 20), TextField(controller: _amount, keyboardType: const TextInputType.numberWithOptions(decimal: true), decoration: const InputDecoration(labelText: 'Amount', prefixText: '৳ ')),
      const SizedBox(height: 12), ListTile(title: Text(_account?.name ?? 'Choose account'), subtitle: Text(_account?.currencyCode ?? ''), trailing: const Icon(Icons.chevron_right), onTap: () async { final a = await showAccountPicker(context, selectedId: _account?.id, currencyCode: _type == TransactionType.transfer ? _destination?.currencyCode : null); if (a != null) setState(() { _account = a; if (_destination?.id == a.id) _destination = null; }); }),
      if (_type == TransactionType.transfer) ListTile(title: Text(_destination?.name ?? 'Choose destination'), trailing: const Icon(Icons.chevron_right), onTap: () async { final a = await showAccountPicker(context, selectedId: _destination?.id, currencyCode: _account?.currencyCode, excludeId: _account?.id); if (a != null) setState(() => _destination = a); }),
      if (_type != TransactionType.transfer) ListTile(title: Text(_category?.name ?? 'Choose category'), trailing: const Icon(Icons.chevron_right), onTap: () async { final c = await showCategoryPicker(context, type: _type == TransactionType.income ? CategoryType.income : CategoryType.expense); if (c != null) setState(() => _category = c); }),
      const SizedBox(height: 12), TextField(controller: _description, maxLength: 500, decoration: const InputDecoration(labelText: 'Description (optional)')),
      const SizedBox(height: 24), FilledButton(onPressed: _saving ? null : _submit, child: Text(_saving ? 'Saving…' : 'Save transaction')),
    ]),
  );
}
