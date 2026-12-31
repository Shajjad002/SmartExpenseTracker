import 'dart:async';

import 'package:dio/dio.dart';

import '../config/env.dart';
import '../storage/token_storage.dart';

/// Dio wrapper that attaches the access token and transparently refreshes it on 401.
///
/// - Concurrent 401s share ONE refresh call (single-flight), because refresh tokens rotate
///   and a second concurrent refresh with the old token would be treated as token reuse.
/// - The session is only cleared when the server *rejects* the refresh token; a network
///   failure leaves the tokens intact so the user is not logged out while offline.
/// - Requests that set `extra: {'skipAuth': true}` (login, register, ...) bypass all of this.
class ApiClient {
  ApiClient({
    required TokenStorage storage,
    required this.onSessionExpired,
    String? baseUrl,
    Dio? dio,
    Dio? refreshDio,
  })  : _storage = storage,
        dio = dio ?? Dio(_options(baseUrl)),
        _refreshDio = refreshDio ?? Dio(_options(baseUrl)) {
    this.dio.interceptors.add(
          InterceptorsWrapper(onRequest: _onRequest, onError: _onError),
        );
  }

  final TokenStorage _storage;
  final void Function() onSessionExpired;
  final Dio dio;
  final Dio _refreshDio;
  Future<bool>? _refreshing;

  static BaseOptions _options(String? baseUrl) => BaseOptions(
        baseUrl: baseUrl ?? Env.apiBaseUrl,
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 20),
        headers: const {'Accept': 'application/json'},
      );

  Future<void> _onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (options.extra['skipAuth'] != true) {
      final token = await _storage.readAccess();
      if (token != null) options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  Future<void> _onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final req = err.requestOptions;
    final skip = req.extra['skipAuth'] == true;
    final alreadyRetried = req.extra['retried'] == true;

    if (err.response?.statusCode == 401 && !skip && !alreadyRetried) {
      // If another request already rotated the token since this one was sent, just retry with
      // the new token. Refreshing again with a rotated-out token would look like token reuse.
      final current = await _storage.readAccess();
      final stale =
          current != null && req.headers['Authorization'] != 'Bearer $current';
      final refreshed = stale ||
          await (_refreshing ??=
              _refresh().whenComplete(() => _refreshing = null));
      if (refreshed) {
        try {
          req.extra['retried'] = true;
          req.headers['Authorization'] =
              'Bearer ${await _storage.readAccess()}';
          return handler.resolve(await dio.fetch<dynamic>(req));
        } on DioException catch (retryError) {
          return handler.next(retryError);
        }
      }
    }
    handler.next(err);
  }

  Future<bool> _refresh() async {
    final refreshToken = await _storage.readRefresh();
    if (refreshToken == null) {
      await _expire();
      return false;
    }
    try {
      final res = await _refreshDio.post<Map<String, dynamic>>(
        '/auth/refresh-token',
        data: {'refreshToken': refreshToken},
      );
      final data = res.data!;
      await _storage.save(
        access: data['accessToken'] as String,
        refresh: data['refreshToken'] as String,
      );
      return true;
    } on DioException catch (e) {
      final code = e.response?.statusCode;
      if (code == 400 || code == 401) await _expire();
      return false;
    }
  }

  Future<void> _expire() async {
    await _storage.clear();
    onSessionExpired();
  }
}
