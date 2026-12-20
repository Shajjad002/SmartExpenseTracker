import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/core/errors/app_exception.dart';
import 'package:smart_expense_tracker/core/storage/token_storage.dart';
import 'package:smart_expense_tracker/features/authentication/domain/auth_repository.dart';
import 'package:smart_expense_tracker/features/authentication/domain/auth_user.dart';
import 'package:smart_expense_tracker/features/authentication/presentation/auth_controller.dart';
import 'package:smart_expense_tracker/features/authentication/presentation/login_screen.dart';

class FakeAuthRepository implements AuthRepository {
  int loginCalls = 0;
  bool fail = false;

  @override
  Future<AuthUser> login(String email, String password) async {
    loginCalls++;
    if (fail) {
      throw const AppException('Invalid email or password.', statusCode: 401);
    }
    return const AuthUser(
        id: '1', fullName: 'Test', email: 'a@b.co', emailVerified: false);
  }

  @override
  Future<bool> hasSession() async => false;
  @override
  Future<AuthUser> currentUser() => throw UnimplementedError();
  @override
  Future<AuthUser> register(
          {required String fullName,
          required String email,
          required String password}) =>
      throw UnimplementedError();
  @override
  Future<void> logout() async {}
  @override
  Future<void> forgotPassword(String email) async {}
  @override
  Future<void> resetPassword(
      {required String token, required String newPassword}) async {}
  @override
  Future<void> verifyEmail(String token) async {}
  @override
  Future<void> resendVerification(String email) async {}
}

class _MemoryStorage extends TokenStorage {
  @override
  Future<bool> onboardingSeen() async => true;
}

Widget _app(FakeAuthRepository repo) => ProviderScope(
      overrides: [
        authRepositoryProvider.overrideWithValue(repo),
        tokenStorageProvider.overrideWithValue(_MemoryStorage()),
      ],
      child: const MaterialApp(home: LoginScreen()),
    );

void main() {
  testWidgets(
      'shows validation errors and does not call the API when the form is empty',
      (tester) async {
    final repo = FakeAuthRepository();
    await tester.pumpWidget(_app(repo));

    await tester.tap(find.text('Sign in').last);
    await tester.pump();

    expect(find.text('Email is required'), findsOneWidget);
    expect(find.text('Password is required'), findsOneWidget);
    expect(repo.loginCalls, 0);
  });

  testWidgets('shows the server error message when login fails',
      (tester) async {
    final repo = FakeAuthRepository()..fail = true;
    await tester.pumpWidget(_app(repo));

    await tester.enterText(
        find.widgetWithText(TextFormField, 'Email'), 'a@b.co');
    await tester.enterText(
        find.widgetWithText(TextFormField, 'Password'), 'Passw0rd123');
    await tester.tap(find.text('Sign in').last);
    await tester.pumpAndSettle();

    expect(repo.loginCalls, 1);
    expect(find.text('Invalid email or password.'), findsOneWidget);
  });
}
