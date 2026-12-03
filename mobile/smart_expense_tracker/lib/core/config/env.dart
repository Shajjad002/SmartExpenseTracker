/// Build-time configuration. Override per environment, e.g.
/// `flutter run --dart-define=API_BASE_URL=https://staging.example.com/api/v1`
///
/// The default targets the Android emulator's alias for the host machine.
/// (iOS simulator: use http://localhost:3000/api/v1)
class Env {
  const Env._();

  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:3000/api/v1',
  );
}
