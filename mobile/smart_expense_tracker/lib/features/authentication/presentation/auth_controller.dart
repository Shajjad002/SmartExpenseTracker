import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/network/api_client.dart';
import '../../../core/storage/token_storage.dart';
import '../data/auth_repository_impl.dart';
import '../domain/auth_repository.dart';
import '../domain/auth_user.dart';

enum AuthStatus { unknown, authenticated, unauthenticated }

class AuthState {
  const AuthState(this.status, {this.user, this.onboardingSeen = false});

  final AuthStatus status;
  final AuthUser? user;
  final bool onboardingSeen;

  AuthState copyWith(
          {AuthStatus? status, AuthUser? user, bool? onboardingSeen}) =>
      AuthState(
        status ?? this.status,
        user: user ?? this.user,
        onboardingSeen: onboardingSeen ?? this.onboardingSeen,
      );
}

final tokenStorageProvider = Provider<TokenStorage>((_) => TokenStorage());

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(
    storage: ref.watch(tokenStorageProvider),
    onSessionExpired: () =>
        ref.read(authControllerProvider.notifier).sessionExpired(),
  );
});

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => AuthRepositoryImpl(
      ref.watch(apiClientProvider), ref.watch(tokenStorageProvider)),
);

final authControllerProvider =
    NotifierProvider<AuthController, AuthState>(AuthController.new);

/// Id of the signed-in user. Per-user data providers watch this so their cache is dropped and
/// reloaded when someone else signs in on the same device.
final currentUserIdProvider = Provider<String?>(
  (ref) => ref.watch(authControllerProvider.select((s) => s.user?.id)),
);

class AuthController extends Notifier<AuthState> {
  AuthRepository get _repo => ref.read(authRepositoryProvider);

  @override
  AuthState build() {
    Future.microtask(restore);
    return const AuthState(AuthStatus.unknown);
  }

  /// Runs at app start: restore the session from secure storage if there is one.
  Future<void> restore() async {
    final onboarded = await ref.read(tokenStorageProvider).onboardingSeen();
    try {
      if (!await _repo.hasSession()) {
        state =
            AuthState(AuthStatus.unauthenticated, onboardingSeen: onboarded);
        return;
      }
      final user = await _repo.currentUser();
      state = AuthState(AuthStatus.authenticated,
          user: user, onboardingSeen: onboarded);
    } on AppException {
      state = AuthState(AuthStatus.unauthenticated, onboardingSeen: onboarded);
    }
  }

  Future<void> login(String email, String password) async {
    final user = await _repo.login(email, password);
    state = state.copyWith(status: AuthStatus.authenticated, user: user);
  }

  Future<void> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    final user = await _repo.register(
        fullName: fullName, email: email, password: password);
    state = state.copyWith(status: AuthStatus.authenticated, user: user);
  }

  Future<void> logout() async {
    await _repo.logout();
    state = AuthState(AuthStatus.unauthenticated,
        onboardingSeen: state.onboardingSeen);
  }

  /// Called by ApiClient when the server rejects the refresh token.
  void sessionExpired() {
    if (state.status == AuthStatus.authenticated) {
      state = AuthState(AuthStatus.unauthenticated,
          onboardingSeen: state.onboardingSeen);
    }
  }

  Future<void> completeOnboarding() async {
    await ref.read(tokenStorageProvider).markOnboardingSeen();
    state = state.copyWith(onboardingSeen: true);
  }

  Future<void> forgotPassword(String email) => _repo.forgotPassword(email);

  Future<void> resetPassword(
          {required String token, required String newPassword}) =>
      _repo.resetPassword(token: token, newPassword: newPassword);

  Future<void> verifyEmail(String token) async {
    await _repo.verifyEmail(token);
    if (state.user != null) {
      final user = await _repo.currentUser();
      state = state.copyWith(user: user);
    }
  }

  Future<void> resendVerification(String email) =>
      _repo.resendVerification(email);
}
