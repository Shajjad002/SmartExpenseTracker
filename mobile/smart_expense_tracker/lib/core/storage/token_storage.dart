import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Secrets (tokens) live only in the platform keystore/keychain.
class TokenStorage {
  TokenStorage([FlutterSecureStorage? storage])
      : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  static const _accessKey = 'access_token';
  static const _refreshKey = 'refresh_token';
  static const _onboardedKey = 'onboarding_seen';

  Future<String?> readAccess() => _storage.read(key: _accessKey);
  Future<String?> readRefresh() => _storage.read(key: _refreshKey);

  Future<void> save({required String access, required String refresh}) async {
    await _storage.write(key: _accessKey, value: access);
    await _storage.write(key: _refreshKey, value: refresh);
  }

  Future<void> clear() async {
    await _storage.delete(key: _accessKey);
    await _storage.delete(key: _refreshKey);
  }

  Future<bool> onboardingSeen() async =>
      (await _storage.read(key: _onboardedKey)) == '1';

  Future<void> markOnboardingSeen() =>
      _storage.write(key: _onboardedKey, value: '1');
}
