import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../authentication/presentation/auth_controller.dart';

final dashboardMonthProvider = StateProvider.autoDispose<String>((ref) {
  final now = DateTime.now();
  return '${now.year}-${now.month.toString().padLeft(2, '0')}';
});

final dashboardProvider = FutureProvider.autoDispose<Map<String, dynamic>>((ref) async {
  final month = ref.watch(dashboardMonthProvider);
  final response = await ref.watch(apiClientProvider).dio.get('/dashboard', queryParameters: {'month': month});
  return Map<String, dynamic>.from(response.data as Map);
});
