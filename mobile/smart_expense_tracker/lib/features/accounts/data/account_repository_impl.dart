import 'package:dio/dio.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/network/api_client.dart';
import '../../../core/utils/money.dart';
import '../domain/account.dart';
import '../domain/account_repository.dart';

class AccountRepositoryImpl implements AccountRepository {
  AccountRepositoryImpl(this._api);

  final ApiClient _api;
  Dio get _dio => _api.dio;

  /// Runs a request and converts transport/API failures into user-presentable [AppException]s.
  Future<T> _guard<T>(Future<T> Function() request) async {
    try {
      return await request();
    } on DioException catch (e) {
      throw AppException.fromDio(e);
    }
  }

  Account _account(Response<Map<String, dynamic>> res) =>
      Account.fromJson(res.data!);

  @override
  Future<List<Account>> list() => _guard(() async {
        final res = await _dio.get<List<dynamic>>(
          '/accounts',
          queryParameters: {'includeArchived': true},
        );
        return [
          for (final j in res.data!) Account.fromJson(j as Map<String, dynamic>)
        ];
      });

  @override
  Future<Account> create({
    required String name,
    required AccountType type,
    required String currencyCode,
    required int openingBalanceMinor,
  }) =>
      _guard(() async =>
          _account(await _dio.post<Map<String, dynamic>>('/accounts', data: {
            'accountName': name,
            'accountType': type.apiValue,
            'currencyCode': currencyCode,
            'openingBalance': toApiDecimal(openingBalanceMinor),
          })));

  @override
  Future<Account> update(
    String id, {
    required int rowVersion,
    String? name,
    AccountType? type,
    String? currencyCode,
    int? openingBalanceMinor,
  }) =>
      _guard(() async => _account(
              await _dio.patch<Map<String, dynamic>>('/accounts/$id', data: {
            'rowVersion': rowVersion,
            if (name != null) 'accountName': name,
            if (type != null) 'accountType': type.apiValue,
            if (currencyCode != null) 'currencyCode': currencyCode,
            if (openingBalanceMinor != null)
              'openingBalance': toApiDecimal(openingBalanceMinor),
          })));

  @override
  Future<Account> archive(String id) => _guard(() async =>
      _account(await _dio.post<Map<String, dynamic>>('/accounts/$id/archive')));

  @override
  Future<Account> restore(String id) => _guard(() async =>
      _account(await _dio.post<Map<String, dynamic>>('/accounts/$id/restore')));

  @override
  Future<void> delete(String id) => _guard<void>(() async {
        await _dio.delete<void>('/accounts/$id');
      });
}
