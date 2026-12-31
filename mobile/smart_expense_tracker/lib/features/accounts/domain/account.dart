import '../../../core/utils/money.dart';

enum AccountType {
  cash('Cash', 'Cash'),
  bank('Bank', 'Bank account'),
  wallet('Wallet', 'Mobile wallet'),
  creditCard('CreditCard', 'Credit card');

  const AccountType(this.apiValue, this.label);

  /// Value used by the API.
  final String apiValue;
  final String label;

  static AccountType fromApi(String value) => AccountType.values
      .firstWhere((t) => t.apiValue == value, orElse: () => AccountType.cash);
}

/// An account as returned by the API. Balances are integer minor units (2 decimals); the server
/// derives [currentBalanceMinor] from the ledger, the app never computes it.
class Account {
  const Account({
    required this.id,
    required this.name,
    required this.type,
    required this.currencyCode,
    required this.openingBalanceMinor,
    required this.currentBalanceMinor,
    required this.isActive,
    required this.rowVersion,
  });

  final String id;
  final String name;
  final AccountType type;
  final String currencyCode;
  final int openingBalanceMinor;
  final int currentBalanceMinor;
  final bool isActive;

  /// Optimistic-concurrency token; sent back on update so concurrent edits are detected.
  final int rowVersion;

  factory Account.fromJson(Map<String, dynamic> json) => Account(
        id: json['id'].toString(),
        name: json['accountName'] as String,
        type: AccountType.fromApi(json['accountType'] as String),
        currencyCode: json['currencyCode'] as String,
        openingBalanceMinor: parseMinorUnits(json['openingBalance'].toString()),
        currentBalanceMinor: parseMinorUnits(json['currentBalance'].toString()),
        isActive: json['isActive'] as bool? ?? true,
        rowVersion: (json['rowVersion'] as num).toInt(),
      );
}
