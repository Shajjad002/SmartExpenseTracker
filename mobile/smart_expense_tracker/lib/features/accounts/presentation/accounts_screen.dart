import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/money.dart';
import '../../../shared/widgets/state_views.dart';
import '../../dashboard/presentation/widgets/ui_kit.dart';
import '../domain/account.dart';
import 'account_visuals.dart';
import 'accounts_controller.dart';

class AccountsScreen extends ConsumerWidget {
  const AccountsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final accounts = ref.watch(accountsProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Accounts'),
        actions: [
          IconButton(
            tooltip: 'Categories',
            icon: const Icon(Icons.category_outlined),
            onPressed: () => context.push('/categories'),
          ),
          IconButton(
            tooltip: 'Add account',
            icon: const Icon(Icons.add),
            onPressed: () => context.push('/accounts/new'),
          ),
        ],
      ),
      body: accounts.when(
        loading: () => const LoadingView(),
        error: (e, _) => ErrorView(
          message:
              e is AppException ? e.message : 'Could not load your accounts.',
          onRetry: () => ref.invalidate(accountsProvider),
        ),
        data: (all) =>
            all.isEmpty ? const _EmptyAccounts() : _AccountsList(accounts: all),
      ),
    );
  }
}

class _EmptyAccounts extends StatelessWidget {
  const _EmptyAccounts();

  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const EmptyView(
                icon: Icons.account_balance_wallet_outlined,
                title: 'No accounts yet',
                message:
                    'Add your cash, bank or wallet accounts to start tracking.',
              ),
              const SizedBox(height: 16),
              FilledButton.icon(
                onPressed: () => context.push('/accounts/new'),
                icon: const Icon(Icons.add),
                label: const Text('Add account'),
              ),
            ],
          ),
        ),
      );
}

class _AccountsList extends ConsumerWidget {
  const _AccountsList({required this.accounts});

  final List<Account> accounts;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final active = accounts.where((a) => a.isActive).toList();
    final archived = accounts.where((a) => !a.isActive).toList();

    return RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(accountsProvider);
        await ref.read(accountsProvider.future);
      },
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          _TotalsCard(active),
          const SectionHeader('My accounts'),
          if (active.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 8),
              child: Text('All accounts are archived.',
                  style: TextStyle(color: AppColors.muted)),
            ),
          for (final a in active) ...[
            _AccountTile(a),
            const SizedBox(height: 12),
          ],
          if (archived.isNotEmpty)
            Theme(
              data:
                  Theme.of(context).copyWith(dividerColor: Colors.transparent),
              child: ExpansionTile(
                tilePadding: EdgeInsets.zero,
                title: Text('Archived (${archived.length})',
                    style: const TextStyle(
                        fontWeight: FontWeight.w700, color: AppColors.muted)),
                children: [
                  for (final a in archived) ...[
                    Opacity(opacity: 0.6, child: _AccountTile(a)),
                    const SizedBox(height: 12),
                  ],
                ],
              ),
            ),
        ],
      ),
    );
  }
}

/// Totals are grouped per currency: amounts in different currencies are never added together.
class _TotalsCard extends StatelessWidget {
  const _TotalsCard(this.active);

  final List<Account> active;

  @override
  Widget build(BuildContext context) {
    final byCurrency = <String, int>{};
    for (final a in active) {
      byCurrency[a.currencyCode] =
          (byCurrency[a.currencyCode] ?? 0) + a.currentBalanceMinor;
    }
    final currencies = byCurrency.keys.toList()..sort();

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: const LinearGradient(
          colors: [AppColors.primary, AppColors.violet],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Total balance', style: TextStyle(color: Colors.white70)),
          const SizedBox(height: 6),
          if (currencies.isEmpty)
            const Text('—',
                style: TextStyle(
                    color: Colors.white,
                    fontSize: 30,
                    fontWeight: FontWeight.w800)),
          for (final c in currencies)
            Padding(
              padding: const EdgeInsets.only(bottom: 2),
              child: Text(
                formatAccountMoney(byCurrency[c]!, c),
                style: TextStyle(
                  color: Colors.white,
                  fontSize: currencies.length == 1 ? 32 : 22,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          if (currencies.length > 1)
            const Padding(
              padding: EdgeInsets.only(top: 6),
              child: Text('Shown per currency',
                  style: TextStyle(color: Colors.white70, fontSize: 12)),
            ),
        ],
      ),
    );
  }
}

class _AccountTile extends StatelessWidget {
  const _AccountTile(this.account);

  final Account account;

  @override
  Widget build(BuildContext context) {
    final negative = account.currentBalanceMinor < 0;
    return InkWell(
      borderRadius: BorderRadius.circular(20),
      onTap: () => context.push('/accounts/${account.id}/edit'),
      child: SoftCard(
        child: Row(
          children: [
            AccountAvatar(account.type),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(account.name,
                      style: const TextStyle(
                          fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 2),
                  Text('${account.type.label} • ${account.currencyCode}',
                      style: const TextStyle(
                          color: AppColors.muted, fontSize: 13)),
                ],
              ),
            ),
            Text(
              formatAccountMoney(
                  account.currentBalanceMinor, account.currencyCode),
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: negative ? AppColors.expense : AppColors.ink,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
