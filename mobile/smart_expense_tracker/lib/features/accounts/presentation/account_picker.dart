import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/money.dart';
import '../../../shared/widgets/state_views.dart';
import '../domain/account.dart';
import 'account_visuals.dart';
import 'accounts_controller.dart';

/// Bottom sheet that lets the user choose one of their active accounts.
///
/// [currencyCode] limits the list to one currency (e.g. the destination of a same-currency
/// transfer); [excludeId] hides an account (e.g. the transfer source). Returns null if dismissed.
Future<Account?> showAccountPicker(
  BuildContext context, {
  String? selectedId,
  String? currencyCode,
  String? excludeId,
}) =>
    showModalBottomSheet<Account>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (_) => _AccountPickerSheet(
        selectedId: selectedId,
        currencyCode: currencyCode,
        excludeId: excludeId,
      ),
    );

class _AccountPickerSheet extends ConsumerWidget {
  const _AccountPickerSheet(
      {this.selectedId, this.currencyCode, this.excludeId});

  final String? selectedId;
  final String? currencyCode;
  final String? excludeId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final accounts = ref.watch(activeAccountsProvider);
    return SafeArea(
      child: ConstrainedBox(
        constraints:
            BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.7),
        child: accounts.when(
          loading: () => const SizedBox(height: 160, child: LoadingView()),
          error: (_, __) => const SizedBox(
            height: 160,
            child: ErrorView(message: 'Could not load your accounts.'),
          ),
          data: (all) {
            final options = all
                .where((a) =>
                    (currencyCode == null || a.currencyCode == currencyCode) &&
                    a.id != excludeId)
                .toList();
            if (options.isEmpty) {
              return Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text('No accounts available'),
                    const SizedBox(height: 12),
                    FilledButton(
                      onPressed: () {
                        Navigator.of(context).pop();
                        context.push('/accounts/new');
                      },
                      child: const Text('Add account'),
                    ),
                  ],
                ),
              );
            }
            return ListView(
              shrinkWrap: true,
              children: [
                for (final a in options)
                  ListTile(
                    leading: AccountAvatar(a.type, size: 40),
                    title: Text(a.name,
                        style: const TextStyle(fontWeight: FontWeight.w600)),
                    subtitle: Text(formatAccountMoney(
                        a.currentBalanceMinor, a.currencyCode)),
                    trailing: a.id == selectedId
                        ? const Icon(Icons.check_circle,
                            color: AppColors.primary)
                        : null,
                    onTap: () => Navigator.of(context).pop(a),
                  ),
              ],
            );
          },
        ),
      ),
    );
  }
}
