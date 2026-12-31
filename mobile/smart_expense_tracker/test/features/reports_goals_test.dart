import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/core/network/api_client.dart';
import 'package:smart_expense_tracker/core/storage/token_storage.dart';
import 'package:smart_expense_tracker/features/authentication/presentation/auth_controller.dart';
import 'package:smart_expense_tracker/features/reports/presentation/reports_screen.dart';
import 'package:smart_expense_tracker/features/savings_goals/presentation/goals_screen.dart';

class _Storage extends TokenStorage {
  @override
  Future<String?> readAccess() async => 'test';
}

class _ReportsServer implements HttpClientAdapter {
  final requests = <RequestOptions>[];

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? body,
      Future<void>? cancelFuture) async {
    requests.add(options);
    final Object data;
    if (options.path == '/reports') {
      data = {
        'rows': [
          {
            'period': '2026-02',
            'currency': 'USD',
            'income': '20.0000',
            'expense': '5.0000',
            'net': '15.0000',
            'categories': [
              {'name': 'Food', 'type': 'Expense', 'amount': '5.0000'},
            ],
          },
        ],
      };
    } else if (options.method == 'GET') {
      data = [
        {
          'id': '1',
          'name': 'Reserve',
          'currency': 'USD',
          'target': '100',
          'saved': '10',
          'contributions': []
        },
      ];
    } else {
      data = <String, dynamic>{};
    }
    return ResponseBody.fromString(jsonEncode(data), 200, headers: {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    });
  }

  @override
  void close({bool force = false}) {}
}

Widget _app(_ReportsServer server, Widget screen) {
  final dio = Dio(BaseOptions(baseUrl: 'http://test'))
    ..httpClientAdapter = server;
  final client =
      ApiClient(storage: _Storage(), onSessionExpired: () {}, dio: dio);
  return ProviderScope(
    overrides: [apiClientProvider.overrideWithValue(client)],
    child: MaterialApp(home: screen),
  );
}

void main() {
  testWidgets(
      'report controls meet accessibility target and labeling guidelines',
      (tester) async {
    final semantics = tester.ensureSemantics();
    await tester.pumpWidget(_app(_ReportsServer(), const ReportsScreen()));
    await tester.pumpAndSettle();
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    semantics.dispose();
  });

  testWidgets('reports display period totals and change grouping',
      (tester) async {
    final server = _ReportsServer();
    await tester.pumpWidget(_app(server, const ReportsScreen()));
    await tester.pumpAndSettle();
    expect(find.text('2026-02 · USD'), findsOneWidget);
    await tester.tap(find.byType(DropdownButton<String>));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Yearly').last);
    await tester.pumpAndSettle();
    expect(server.requests.last.queryParameters['period'], 'year');
  });

  testWidgets('goal contribution sends a retry reference and amount',
      (tester) async {
    final server = _ReportsServer();
    await tester.pumpWidget(_app(server, const GoalsScreen()));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Add contribution'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), '12.3456');
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    final request = server.requests.firstWhere((r) => r.method == 'POST');
    expect(request.path, '/planning/goals/1/contributions');
    expect(request.data['amount'], '12.3456');
    expect(request.data['id'], matches(RegExp(r'^[0-9a-f-]{36}$')));
  });
}
