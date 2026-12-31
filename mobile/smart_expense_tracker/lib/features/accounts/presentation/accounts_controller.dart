import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../authentication/presentation/auth_controller.dart';
import '../data/account_repository_impl.dart';
import '../domain/account.dart';
import '../domain/account_repository.dart';

final accountRepositoryProvider = Provider<AccountRepository>(
  (ref) => AccountRepositoryImpl(ref.watch(apiClientProvider)),
);

/// All accounts (active and archived) of the signed-in user.
final accountsProvider = AsyncNotifierProvider<AccountsNotifier, List<Account>>(
    AccountsNotifier.new);

/// Active accounts only: what pickers (e.g. "add transaction") should offer.
final activeAccountsProvider = Provider<AsyncValue<List<Account>>>(
  (ref) => ref
      .watch(accountsProvider)
      .whenData((all) => all.where((a) => a.isActive).toList()),
);

class AccountsNotifier extends AsyncNotifier<List<Account>> {
  AccountRepository get _repo => ref.read(accountRepositoryProvider);

  @override
  Future<List<Account>> build() async {
    // Rebuild (and drop the cache) when a different user signs in.
    final userId = ref.watch(currentUserIdProvider);
    if (userId == null) return const [];
    return ref.watch(accountRepositoryProvider).list();
  }

  // Mutations let errors propagate to the caller (the form shows them) instead of replacing the
  // list with an error state, then reload the list from the server.
  Future<Account> create({
    required String name,
    required AccountType type,
    required String currencyCode,
    required int openingBalanceMinor,
  }) async {
    final created = await _repo.create(
      name: name,
      type: type,
      currencyCode: currencyCode,
      openingBalanceMinor: openingBalanceMinor,
    );
    ref.invalidateSelf();
    return created;
  }

  Future<Account> updateAccount(
    String id, {
    required int rowVersion,
    String? name,
    AccountType? type,
    String? currencyCode,
    int? openingBalanceMinor,
  }) async {
    final updated = await _repo.update(
      id,
      rowVersion: rowVersion,
      name: name,
      type: type,
      currencyCode: currencyCode,
      openingBalanceMinor: openingBalanceMinor,
    );
    ref.invalidateSelf();
    return updated;
  }

  Future<void> archive(String id) async {
    await _repo.archive(id);
    ref.invalidateSelf();
  }

  Future<void> restore(String id) async {
    await _repo.restore(id);
    ref.invalidateSelf();
  }

  Future<void> delete(String id) async {
    await _repo.delete(id);
    ref.invalidateSelf();
  }
}
