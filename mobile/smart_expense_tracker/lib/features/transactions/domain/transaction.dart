import '../../../core/utils/money.dart';

enum TransactionType { income, expense, transfer }

extension TransactionTypeApi on TransactionType {
  String get apiValue => switch (this) {
        TransactionType.income => 'Income',
        TransactionType.expense => 'Expense',
        TransactionType.transfer => 'Transfer'
      };
  String get label => switch (this) {
        TransactionType.income => 'Income',
        TransactionType.expense => 'Expense',
        TransactionType.transfer => 'Transfer'
      };
}

class FinancialTransaction {
  const FinancialTransaction(
      {required this.id,
      required this.type,
      required this.amountMinor,
      required this.currencyCode,
      required this.date,
      required this.description,
      required this.status,
      required this.accountId,
      this.categoryId,
      this.destinationAccountId,
      this.destinationAmountMinor,
      this.exchangeRate,
      this.receiptFileName,
      required this.rowVersion});
  final String id;
  final TransactionType type;
  final int amountMinor;
  final String currencyCode;
  final DateTime date;
  final String? description;
  final String status;
  final String accountId;
  final String? categoryId;
  final String? destinationAccountId;
  final int? destinationAmountMinor;
  final String? exchangeRate;
  final String? receiptFileName;
  final int rowVersion;

  factory FinancialTransaction.fromJson(Map<String, dynamic> json) =>
      FinancialTransaction(
        id: json['id'].toString(),
        type: switch (json['transactionType']) {
          'Income' => TransactionType.income,
          'Transfer' => TransactionType.transfer,
          _ => TransactionType.expense
        },
        amountMinor: parseMinorUnits(json['amount'].toString()),
        currencyCode: json['currencyCode'] as String,
        date: DateTime.parse(json['transactionDate'] as String),
        description: json['description'] as String?,
        status: json['status'] as String,
        accountId: json['accountId'].toString(),
        categoryId: json['categoryId']?.toString(),
        destinationAccountId: json['destinationAccountId']?.toString(),
        destinationAmountMinor: json['destinationAmount'] == null
            ? null
            : parseMinorUnits(json['destinationAmount'].toString()),
        exchangeRate: json['exchangeRate']?.toString(),
        receiptFileName: json['receiptFileName'] as String?,
        rowVersion: (json['rowVersion'] as num).toInt(),
      );
}
