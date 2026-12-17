import 'package:dio/dio.dart';
import '../../../core/errors/app_exception.dart';
import '../../../core/network/api_client.dart';
import '../domain/transaction.dart';

class TransactionRepository {
  TransactionRepository(this._api);
  final ApiClient _api;

  Future<List<FinancialTransaction>> list(
      {String? search, String? transactionType, int page = 1}) async {
    try {
      final response = await _api.dio
          .get<Map<String, dynamic>>('/transactions', queryParameters: {
        'page': page,
        'pageSize': 50,
        if (search?.isNotEmpty == true) 'search': search,
        if (transactionType != null) 'transactionType': transactionType,
      });
      return [
        for (final item in response.data!['items'] as List)
          FinancialTransaction.fromJson(item as Map<String, dynamic>)
      ];
    } on DioException catch (error) {
      throw AppException.fromDio(error);
    }
  }

  Future<FinancialTransaction> create(Map<String, dynamic> data) async {
    try {
      final response = await _api.dio
          .post<Map<String, dynamic>>('/transactions', data: data);
      return FinancialTransaction.fromJson(response.data!);
    } on DioException catch (error) {
      throw AppException.fromDio(error);
    }
  }

  Future<void> voidTransaction(String id) async {
    try {
      await _api.dio.post<void>('/transactions/$id/void');
    } on DioException catch (error) {
      throw AppException.fromDio(error);
    }
  }

  Future<void> uploadReceipt(
      String id, List<int> bytes, String fileName) async {
    try {
      final form = FormData.fromMap(
          {'file': MultipartFile.fromBytes(bytes, filename: fileName)});
      await _api.dio.post<void>('/transactions/$id/receipt', data: form);
    } on DioException catch (error) {
      throw AppException.fromDio(error);
    }
  }

  Future<FinancialTransaction> update(
      String id, Map<String, dynamic> data) async {
    try {
      final response = await _api.dio
          .patch<Map<String, dynamic>>('/transactions/$id', data: data);
      return FinancialTransaction.fromJson(response.data!);
    } on DioException catch (error) {
      throw AppException.fromDio(error);
    }
  }
}
