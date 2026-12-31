import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/core/errors/app_exception.dart';

DioException _bad(int status, Object? data) {
  final req = RequestOptions(path: '/x');
  return DioException(
    requestOptions: req,
    type: DioExceptionType.badResponse,
    response: Response(requestOptions: req, statusCode: status, data: data),
  );
}

void main() {
  test('uses validation errors from Problem Details', () {
    final e = AppException.fromDio(_bad(400, {
      'detail': 'One or more validation errors occurred.',
      'errors': ['email must be an email', 'password is too short'],
    }));
    expect(e.message, 'email must be an email\npassword is too short');
    expect(e.statusCode, 400);
  });

  test('uses detail when there are no field errors', () {
    final e = AppException.fromDio(
        _bad(401, {'detail': 'Invalid email or password.'}));
    expect(e.message, 'Invalid email or password.');
  });

  test('falls back to a generic message for unexpected bodies', () {
    final e = AppException.fromDio(_bad(500, '<html>oops</html>'));
    expect(e.message, contains('Something went wrong'));
  });

  test('flags network failures', () {
    final e = AppException.fromDio(DioException(
      requestOptions: RequestOptions(path: '/x'),
      type: DioExceptionType.connectionError,
    ));
    expect(e.isNetwork, isTrue);
  });
}
