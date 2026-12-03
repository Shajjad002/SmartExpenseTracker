import 'package:dio/dio.dart';

/// User-presentable error. Built from RFC 7807 Problem Details returned by the API.
class AppException implements Exception {
  const AppException(this.message, {this.statusCode, this.isNetwork = false});

  final String message;
  final int? statusCode;
  final bool isNetwork;

  factory AppException.fromDio(DioException e) {
    const network = {
      DioExceptionType.connectionError,
      DioExceptionType.connectionTimeout,
      DioExceptionType.sendTimeout,
      DioExceptionType.receiveTimeout,
    };
    if (network.contains(e.type)) {
      return const AppException(
        'Unable to reach the server. Check your connection and try again.',
        isNetwork: true,
      );
    }

    String? message;
    final data = e.response?.data;
    if (data is Map) {
      final errors = data['errors'];
      if (errors is List && errors.isNotEmpty) {
        message = errors.map((x) => x.toString()).join('\n');
      } else if (data['detail'] is String) {
        message = data['detail'] as String;
      }
    }
    return AppException(
      message ?? 'Something went wrong. Please try again.',
      statusCode: e.response?.statusCode,
    );
  }

  @override
  String toString() => message;
}
