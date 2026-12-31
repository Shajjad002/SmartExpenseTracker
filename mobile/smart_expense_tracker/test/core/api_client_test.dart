import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/core/network/api_client.dart';
import 'package:smart_expense_tracker/core/storage/token_storage.dart';

class MemoryTokenStorage extends TokenStorage {
  String? access;
  String? refresh;
  MemoryTokenStorage({this.access, this.refresh});

  @override
  Future<String?> readAccess() async => access;
  @override
  Future<String?> readRefresh() async => refresh;
  @override
  Future<void> save({required String access, required String refresh}) async {
    this.access = access;
    this.refresh = refresh;
  }

  @override
  Future<void> clear() async {
    access = null;
    refresh = null;
  }
}

/// Fake server: only 'new-access' is accepted; /auth/refresh-token behaviour is configurable.
class FakeServer implements HttpClientAdapter {
  FakeServer({required this.refreshStatus});
  final int refreshStatus;
  int refreshCalls = 0;
  int apiCalls = 0;

  ResponseBody _json(int status, Object body) => ResponseBody.fromString(
        jsonEncode(body),
        status,
        headers: {
          Headers.contentTypeHeader: [Headers.jsonContentType],
        },
      );

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? body,
      Future<void>? cancel) async {
    if (options.path == '/auth/refresh-token') {
      refreshCalls++;
      return refreshStatus == 200
          ? _json(
              200, {'accessToken': 'new-access', 'refreshToken': 'new-refresh'})
          : _json(
              refreshStatus, {'detail': 'Invalid or expired refresh token.'});
    }
    apiCalls++;
    return options.headers['Authorization'] == 'Bearer new-access'
        ? _json(200, {'ok': true})
        : _json(401, {'detail': 'Unauthorized'});
  }

  @override
  void close({bool force = false}) {}
}

ApiClient _client(
    MemoryTokenStorage storage, FakeServer server, void Function() onExpired) {
  final dio = Dio(BaseOptions(baseUrl: 'http://test'))
    ..httpClientAdapter = server;
  final refreshDio = Dio(BaseOptions(baseUrl: 'http://test'))
    ..httpClientAdapter = server;
  return ApiClient(
      storage: storage,
      onSessionExpired: onExpired,
      dio: dio,
      refreshDio: refreshDio);
}

void main() {
  test(
      'refreshes once on 401, stores the rotated tokens and retries the request',
      () async {
    final storage =
        MemoryTokenStorage(access: 'old-access', refresh: 'old-refresh');
    final server = FakeServer(refreshStatus: 200);
    final client =
        _client(storage, server, () => fail('session should not expire'));

    final res = await client.dio.get<Map<String, dynamic>>('/users/me');

    expect(res.data!['ok'], isTrue);
    expect(server.refreshCalls, 1);
    expect(storage.refresh, 'new-refresh');
  });

  test('concurrent 401s share a single refresh call', () async {
    final storage =
        MemoryTokenStorage(access: 'old-access', refresh: 'old-refresh');
    final server = FakeServer(refreshStatus: 200);
    final client = _client(storage, server, () {});

    await Future.wait([
      client.dio.get<dynamic>('/a'),
      client.dio.get<dynamic>('/b'),
      client.dio.get<dynamic>('/c'),
    ]);

    expect(server.refreshCalls, 1);
  });

  test('clears the session when the server rejects the refresh token',
      () async {
    final storage =
        MemoryTokenStorage(access: 'old-access', refresh: 'old-refresh');
    final server = FakeServer(refreshStatus: 401);
    var expired = false;
    final client = _client(storage, server, () => expired = true);

    await expectLater(
        client.dio.get<dynamic>('/users/me'), throwsA(isA<DioException>()));

    expect(expired, isTrue);
    expect(storage.refresh, isNull);
  });

  test('skipAuth requests never trigger a refresh', () async {
    final storage =
        MemoryTokenStorage(access: 'old-access', refresh: 'old-refresh');
    final server = FakeServer(refreshStatus: 200);
    final client = _client(storage, server, () {});

    await expectLater(
      client.dio.post<dynamic>('/auth/login',
          options: Options(extra: {'skipAuth': true})),
      throwsA(isA<DioException>()),
    );
    expect(server.refreshCalls, 0);
  });
}
