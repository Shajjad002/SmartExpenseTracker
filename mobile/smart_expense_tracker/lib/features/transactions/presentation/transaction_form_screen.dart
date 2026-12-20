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
  const TransactionFormScreen(
      {super.key,
      this.initialType = TransactionType.expense,
      this.transaction});
  final TransactionType initialType;
  final FinancialTransaction? transaction;
  @override
  ConsumerState<TransactionFormScreen> createState() =>
      _TransactionFormScreenState();
}

class _TransactionFormScreenState extends ConsumerState<TransactionFormScreen> {
  final _amount = TextEditingController();
  final _description = TextEditingController();
  final _exchangeRate = TextEditingController();
  late TransactionType _type;
  Account? _account;
  Account? _destination;
  Category? _category;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final tx = widget.transaction;
    _type = tx?.type ?? widget.initialType;
    if (tx != null) {
      _amount.text = toApiDecimal(tx.amountMinor);
      _description.text = tx.description ?? '';
      _exchangeRate.text = tx.exchangeRate ?? '';
    }
  }

  @override
  void dispose() {
    _amount.dispose();
    _description.dispose();
    _exchangeRate.dispose();
    super.dispose();
  }

  String? _convertedAmount(int sourceMinor, String rate) {
    final match =
        RegExp(r'^(\d{1,11})(?:\.(\d{1,8}))?$').firstMatch(rate.trim());
    if (match == null) return null;
    final scaledRate = BigInt.parse(
        '${match.group(1)}${(match.group(2) ?? '').padRight(8, '0')}');
    if (scaledRate <= BigInt.zero) return null;
    final numerator = BigInt.from(sourceMinor) * scaledRate;
    final scaled = (numerator + BigInt.from(500000)) ~/ BigInt.from(1000000);
    if (scaled <= BigInt.zero) return null;
    final fraction = (scaled % BigInt.from(10000)).toString().padLeft(4, '0');
    return '${scaled ~/ BigInt.from(10000)}.$fraction';
  }

  Future<void> _submit() async {
    final tx = widget.transaction;
    if ((_account == null && tx == null) ||
        (_type != TransactionType.transfer &&
            _category == null &&
            tx?.categoryId == null)) {
      return;
    }
    int amount;
    try {
      amount = parseMinorUnits(_amount.text);
    } on FormatException {
      return;
    }
    final accountId = _account?.id ?? tx?.accountId;
    final destinationId = _destination?.id ?? tx?.destinationAccountId;
    final destinationCurrency = _destination?.currencyCode;
    final isCrossCurrency = destinationCurrency == null
        ? tx?.exchangeRate != null
        : destinationCurrency != (_account?.currencyCode ?? tx?.currencyCode);
    final convertedAmount =
        isCrossCurrency ? _convertedAmount(amount, _exchangeRate.text) : null;
    if (amount <= 0 ||
        accountId == null ||
        (_type == TransactionType.transfer &&
            (destinationId == null || destinationId == accountId)) ||
        (isCrossCurrency && convertedAmount == null)) {
      return;
    }
    setState(() => _saving = true);
    try {
      final payload = <String, dynamic>{
        'transactionType': _type.apiValue,
        'accountId': accountId,
        'currencyCode': tx?.currencyCode ?? _account!.currencyCode,
        'amount': toApiDecimal(amount),
        'transactionDate': tx?.date.toUtc().toIso8601String() ??
            DateTime.now().toUtc().toIso8601String(),
        if (tx == null)
          'idempotencyKey': 'mobile-${DateTime.now().microsecondsSinceEpoch}',
        if (_type == TransactionType.transfer)
          'destinationAccountId': destinationId,
        if (_type == TransactionType.transfer && isCrossCurrency)
          'destinationAmount': convertedAmount,
        if (_type == TransactionType.transfer && isCrossCurrency)
          'exchangeRate': _exchangeRate.text.trim(),
        if (_type != TransactionType.transfer)
          'categoryId': _category?.id ?? tx?.categoryId,
        if (_description.text.trim().isNotEmpty)
          'description': _description.text.trim(),
        if (tx != null) 'rowVersion': tx.rowVersion,
      };
      if (tx == null) {
        await ref.read(transactionsProvider.notifier).create(payload);
      } else {
        await ref
            .read(transactionsProvider.notifier)
            .updateTransaction(tx.id, payload);
      }
      if (mounted) context.pop();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final tx = widget.transaction;
    return Scaffold(
      appBar: AppBar(
          title: Text(tx == null ? 'Add transaction' : 'Edit transaction')),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        if (tx == null)
          SegmentedButton<TransactionType>(
              segments: [
                for (final type in TransactionType.values)
                  ButtonSegment(value: type, label: Text(type.label))
              ],
              selected: {
                _type
              },
              onSelectionChanged: (v) => setState(() {
                    _type = v.first;
                    _category = null;
                    _destination = null;
                  })),
        const SizedBox(height: 20),
        TextField(
            controller: _amount,
            onChanged: (_) => setState(() {}),
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            decoration: InputDecoration(
                labelText: 'Amount',
                prefixText:
                    '${tx == null ? '৳' : currencySymbolFor(tx.currencyCode)} ')),
        const SizedBox(height: 12),
        ListTile(
            title: Text(_account?.name ??
                (tx == null ? 'Choose account' : 'Existing account')),
            subtitle: Text(_account?.currencyCode ?? tx?.currencyCode ?? ''),
            trailing: const Icon(Icons.chevron_right),
            onTap: tx == null
                ? () async {
                    final a = await showAccountPicker(context,
                        selectedId: _account?.id,
                        currencyCode: _type == TransactionType.transfer
                            ? _destination?.currencyCode
                            : null);
                    if (a != null) {
                      setState(() {
                        _account = a;
                        if (_destination?.id == a.id) _destination = null;
                      });
                    }
                  }
                : null),
        if (_type == TransactionType.transfer)
          ListTile(
              title: Text(_destination?.name ??
                  (tx?.destinationAccountId == null
                      ? 'Choose destination'
                      : 'Existing destination')),
              subtitle: Text(_destination?.currencyCode ??
                  (tx?.exchangeRate == null ? '' : 'Cross-currency transfer')),
              trailing: const Icon(Icons.chevron_right),
              onTap: () async {
                final a = await showAccountPicker(context,
                    selectedId: _destination?.id ?? tx?.destinationAccountId,
                    excludeId: _account?.id ?? tx?.accountId);
                if (a != null) {
                  setState(() {
                    _destination = a;
                    _exchangeRate.clear();
                  });
                }
              }),
        if (_type == TransactionType.transfer &&
            (_destination != null &&
                    _destination!.currencyCode !=
                        (_account?.currencyCode ?? tx?.currencyCode) ||
                tx?.exchangeRate != null)) ...[
          const SizedBox(height: 12),
          TextField(
              controller: _exchangeRate,
              onChanged: (_) => setState(() {}),
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              decoration: InputDecoration(
                  labelText: 'Exchange rate',
                  helperText:
                      '1 ${_account?.currencyCode ?? tx?.currencyCode ?? ''} = ? ${_destination?.currencyCode ?? ''}')),
          Builder(builder: (context) {
            int? source;
            try {
              source = parseMinorUnits(_amount.text);
            } on FormatException {
              source = null;
            }
            final converted = source == null
                ? null
                : _convertedAmount(source, _exchangeRate.text);
            return Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(converted == null
                    ? 'Enter a valid rate to calculate the destination amount.'
                    : 'Destination amount: ${currencySymbolFor(_destination?.currencyCode ?? '???')}$converted'));
          }),
        ],
        if (_type != TransactionType.transfer)
          ListTile(
              title: Text(_category?.name ??
                  (tx?.categoryId == null
                      ? 'Choose category'
                      : 'Existing category')),
              trailing: const Icon(Icons.chevron_right),
              onTap: () async {
                final c = await showCategoryPicker(context,
                    type: _type == TransactionType.income
                        ? CategoryType.income
                        : CategoryType.expense,
                    selectedId: tx?.categoryId);
                if (c != null) setState(() => _category = c);
              }),
        const SizedBox(height: 12),
        TextField(
            controller: _description,
            maxLength: 500,
            decoration:
                const InputDecoration(labelText: 'Description (optional)')),
        const SizedBox(height: 24),
        FilledButton(
            onPressed: _saving ? null : _submit,
            child: Text(_saving
                ? 'Saving…'
                : tx == null
                    ? 'Save transaction'
                    : 'Update transaction')),
      ]),
    );
  }
}
