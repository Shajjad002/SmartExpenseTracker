import 'auth_user.dart';

abstract interface class AuthRepository {
  Future<AuthUser> login(String email, String password);
  Future<AuthUser> register({
    required String fullName,
    required String email,
    required String password,
  });
  Future<void> logout();
  Future<void> forgotPassword(String email);
  Future<void> resetPassword(
      {required String token, required String newPassword});
  Future<void> verifyEmail(String token);
  Future<void> resendVerification(String email);

  /// True when a refresh token is stored (a session *may* be restorable).
  Future<bool> hasSession();

  /// Loads the signed-in user's profile (token refresh is handled by ApiClient).
  Future<AuthUser> currentUser();
}
