import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/money.dart';
import '../../../core/utils/validators.dart';
import '../../../shared/widgets/state_views.dart';
import '../domain/account.dart';
import 'accounts_controller.dart';

const _currencies = ['BDT', 'USD', 'EUR', 'GBP', 'INR', 'AED'];

/// Create (accountId == null) or edit an account.
class AccountFormScreen extends ConsumerStatefulWidget {
  const AccountFormScreen({super.key, this.accountId});

  final String? accountId;

  @override
  ConsumerState<AccountFormScreen> createState() => _AccountFormScreenState();
}

class _AccountFormScreenState extends ConsumerState<AccountFormScreen> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _opening = TextEditingController();
  AccountType _type = AccountType.cash;
  String _currency = 'BDT';
  Account? _original;
  bool _loaded = false;
  bool _busy = false;
  String? _error;

  bool get _isEdit => widget.accountId != null;

  @override
  void dispose() {
    _name.dispose();
    _opening.dispose();
    super.dispose();
  }

  void _load(Account a) {
    _original = a;
    _name.text = a.name;
    _type = a.type;
    _currency = a.currencyCode;
    _opening.text = toApiDecimal(a.openingBalanceMinor);
    _loaded = true;
  }

  Future<void> _save() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final text = _opening.text.trim();
    final opening = text.isEmpty ? 0 : parseMinorUnits(text);
    final notifier = ref.read(accountsProvider.notifier);
    final original = _original;
    await _run(() async {
      if (original != null) {
        // Send currency / opening balance only when they changed: the server refuses to change
        // them once the account has transactions.
        await notifier.updateAccount(
          original.id,
          rowVersion: original.rowVersion,
          name: _name.text.trim(),
          type: _type,
          currencyCode: _currency != original.currencyCode ? _currency : null,
          openingBalanceMinor:
              opening != original.openingBalanceMinor ? opening : null,
        );
      } else {
        await notifier.create(
          name: _name.text.trim(),
          type: _type,
          currencyCode: _currency,
          openingBalanceMinor: opening,
        );
      }
    });
  }

  Future<void> _confirmDelete(Account a) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete account?'),
        content: Text(
            '"${a.name}" will be removed. Accounts with transactions cannot be deleted; archive them instead.'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Delete')),
        ],
      ),
    );
    if (ok == true)
      await _run(() => ref.read(accountsProvider.notifier).delete(a.id));
  }

  /// Shared busy/error handling. Pops the screen on success.
  Future<void> _run(Future<void> Function() action) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await action();
      if (mounted) await Navigator.of(context).maybePop();
    } on AppException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isEdit && !_loaded) {
      return Scaffold(
        appBar: AppBar(title: const Text('Edit account')),
        body: ref.watch(accountsProvider).when(
              loading: () => const LoadingView(),
              error: (e, _) => ErrorView(
                message: e is AppException
                    ? e.message
                    : 'Could not load this account.',
                onRetry: () => ref.invalidate(accountsProvider),
              ),
              data: (all) {
                final matches = all.where((a) => a.id == widget.accountId);
                if (matches.isEmpty) {
                  return const EmptyView(
                      icon: Icons.search_off, title: 'Account not found');
                }
                _load(matches.first);
                return _form(context);
              },
            ),
      );
    }
    return Scaffold(
      appBar: AppBar(title: Text(_isEdit ? 'Edit account' : 'New account')),
      body: _form(context),
    );
  }

  Widget _form(BuildContext context) {
    final original = _original;
    final currencies = {..._currencies, _currency}.toList();
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          if (original != null) ...[
            Text(
              'Current balance  ${formatAccountMoney(original.currentBalanceMinor, original.currencyCode)}',
              style: const TextStyle(
                  color: AppColors.muted, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 16),
          ],
          Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                TextFormField(
                  controller: _name,
                  textCapitalization: TextCapitalization.words,
                  decoration: const InputDecoration(labelText: 'Account name'),
                  validator: (v) =>
                      Validators.required(v, 'Account name') ??
                      Validators.maxLength(v, 120, 'Account name'),
                ),
                const SizedBox(height: 20),
                const Text('Account type',
                    style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final t in AccountType.values)
                      ChoiceChip(
                        label: Text(t.label),
                        selected: _type == t,
                        onSelected: (_) => setState(() => _type = t),
                      ),
                  ],
                ),
                const SizedBox(height: 20),
                const Text('Currency',
                    style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final c in currencies)
                      ChoiceChip(
                        label: Text(c),
                        selected: _currency == c,
                        onSelected: (_) => setState(() => _currency = c),
                      ),
                  ],
                ),
                const SizedBox(height: 20),
                TextFormField(
                  controller: _opening,
                  keyboardType: const TextInputType.numberWithOptions(
                      decimal: true, signed: true),
                  decoration: InputDecoration(
                    labelText: 'Opening balance',
                    prefixText: currencySymbolFor(_currency),
                    helperText: _isEdit
                        ? 'Currency and opening balance are locked once the account has transactions.'
                        : 'Optional. Defaults to 0.',
                    helperMaxLines: 2,
                  ),
                  validator: (v) => Validators.openingBalance(v,
                      allowNegative: _type == AccountType.creditCard),
                ),
              ],
            ),
          ),
          if (_error != null) ...[
            const SizedBox(height: 16),
            Text(_error!, style: const TextStyle(color: AppColors.expense)),
          ],
          const SizedBox(height: 24),
          FilledButton(
            onPressed: _busy ? null : _save,
            child: _busy
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(strokeWidth: 2.5))
                : Text(_isEdit ? 'Save changes' : 'Create account'),
          ),
          if (original != null) ...[
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: _busy
                  ? null
                  : () => _run(() => original.isActive
                      ? ref.read(accountsProvider.notifier).archive(original.id)
                      : ref
                          .read(accountsProvider.notifier)
                          .restore(original.id)),
              icon: Icon(original.isActive
                  ? Icons.archive_outlined
                  : Icons.unarchive_outlined),
              label: Text(
                  original.isActive ? 'Archive account' : 'Restore account'),
            ),
            TextButton.icon(
              onPressed: _busy ? null : () => _confirmDelete(original),
              icon: const Icon(Icons.delete_outline, color: AppColors.expense),
              label: const Text('Delete account',
                  style: TextStyle(color: AppColors.expense)),
            ),
          ],
        ],
      ),
    );
  }
}
