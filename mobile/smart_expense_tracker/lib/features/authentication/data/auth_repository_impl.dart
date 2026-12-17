import 'package:dio/dio.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/network/api_client.dart';
import '../../../core/storage/token_storage.dart';
import '../domain/auth_repository.dart';
import '../domain/auth_user.dart';

class AuthRepositoryImpl implements AuthRepository {
  AuthRepositoryImpl(this._api, this._storage);

  final ApiClient _api;
  final TokenStorage _storage;

  Dio get _dio => _api.dio;
  static final _noAuth = Options(extra: {'skipAuth': true});

  @override
  Future<AuthUser> login(String email, String password) =>
      _authenticate('/auth/login', {'email': email, 'password': password});

  @override
  Future<AuthUser> register({
    required String fullName,
    required String email,
    required String password,
  }) =>
      _authenticate('/auth/register', {
        'fullName': fullName,
        'email': email,
        'password': password,
      });

  Future<AuthUser> _authenticate(String path, Map<String, dynamic> body) async {
    try {
      final res = await _dio.post<Map<String, dynamic>>(path,
          data: body, options: _noAuth);
      final data = res.data!;
      await _storage.save(
        access: data['accessToken'] as String,
        refresh: data['refreshToken'] as String,
      );
      return AuthUser.fromJson(data['user'] as Map<String, dynamic>);
    } on DioException catch (e) {
      throw AppException.fromDio(e);
    }
  }

  @override
  Future<void> logout() async {
    final refresh = await _storage.readRefresh();
    try {
      if (refresh != null) {
        await _dio.post<void>('/auth/logout',
            data: {'refreshToken': refresh}, options: _noAuth);
      }
    } on DioException {
      // Best effort: the local session is cleared regardless (server token expires anyway).
    } finally {
      await _storage.clear();
    }
  }

  @override
  Future<void> forgotPassword(String email) async {
    try {
      await _dio.post<void>('/auth/forgot-password',
          data: {'email': email}, options: _noAuth);
    } on DioException catch (e) {
      throw AppException.fromDio(e);
    }
  }

  @override
  Future<void> resetPassword(
      {required String token, required String newPassword}) async {
    try {
      await _dio.post<void>(
        '/auth/reset-password',
        data: {'token': token, 'newPassword': newPassword},
        options: _noAuth,
      );
    } on DioException catch (e) {
      throw AppException.fromDio(e);
    }
  }

  @override
  Future<void> verifyEmail(String token) async {
    try {
      await _dio.post<void>('/auth/verify-email',
          data: {'token': token}, options: _noAuth);
    } on DioException catch (e) {
      throw AppException.fromDio(e);
    }
  }

  @override
  Future<void> resendVerification(String email) async {
    try {
      await _dio.post<void>('/auth/resend-verification',
          data: {'email': email}, options: _noAuth);
    } on DioException catch (e) {
      throw AppException.fromDio(e);
    }
  }

  @override
  Future<bool> hasSession() async => (await _storage.readRefresh()) != null;

  @override
  Future<AuthUser> currentUser() async {
    try {
      final res = await _dio.get<Map<String, dynamic>>('/users/me');
      return AuthUser.fromJson(res.data!);
    } on DioException catch (e) {
      throw AppException.fromDio(e);
    }
  }
}
