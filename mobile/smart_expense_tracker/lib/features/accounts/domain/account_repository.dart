import 'account.dart';

abstract class AccountRepository {
  /// All of the user's accounts, including archived ones.
  Future<List<Account>> list();

  Future<Account> create({
    required String name,
    required AccountType type,
    required String currencyCode,
    required int openingBalanceMinor,
  });

  /// Only non-null fields are sent. The server rejects currency/opening-balance changes once the
  /// account has transactions, and rejects a stale [rowVersion] with a conflict.
  Future<Account> update(
    String id, {
    required int rowVersion,
    String? name,
    AccountType? type,
    String? currencyCode,
    int? openingBalanceMinor,
  });

  Future<Account> archive(String id);
  Future<Account> restore(String id);
  Future<void> delete(String id);
}
