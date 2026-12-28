import '../../dashboard/data/dashboard_provider.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../authentication/presentation/auth_controller.dart';
import '../data/transaction_repository.dart';
import '../domain/transaction.dart';

final transactionRepositoryProvider =
    Provider((ref) => TransactionRepository(ref.watch(apiClientProvider)));
final transactionsProvider =
    AsyncNotifierProvider<TransactionsNotifier, List<FinancialTransaction>>(
        TransactionsNotifier.new);

class TransactionsNotifier extends AsyncNotifier<List<FinancialTransaction>> {
  @override
  Future<List<FinancialTransaction>> build() async {
    if (ref.watch(currentUserIdProvider) == null) return const [];
    return ref.watch(transactionRepositoryProvider).list();
  }

  Future<FinancialTransaction> create(Map<String, dynamic> data) async {
    final transaction =
        await ref.read(transactionRepositoryProvider).create(data);
    ref.invalidate(dashboardProvider);
    ref.invalidateSelf();
    return transaction;
  }

  Future<FinancialTransaction> updateTransaction(
      String id, Map<String, dynamic> data) async {
    final transaction =
        await ref.read(transactionRepositoryProvider).update(id, data);
    ref.invalidate(dashboardProvider);
    ref.invalidateSelf();
    return transaction;
  }

  Future<void> voidTransaction(String id) async {
    await ref.read(transactionRepositoryProvider).voidTransaction(id);
    ref.invalidate(dashboardProvider);
    ref.invalidateSelf();
  }

  Future<void> uploadReceipt(
      String id, List<int> bytes, String fileName) async {
    await ref
        .read(transactionRepositoryProvider)
        .uploadReceipt(id, bytes, fileName);
    ref.invalidate(dashboardProvider);
    ref.invalidateSelf();
  }
}
