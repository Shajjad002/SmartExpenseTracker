import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../authentication/presentation/auth_controller.dart';
import '../domain/dashboard_summary.dart';

final dashboardMonthProvider = StateProvider.autoDispose<String>((ref) {
  final now = DateTime.now();
  return '${now.year}-${now.month.toString().padLeft(2, '0')}';
});

final dashboardProvider =
    FutureProvider.autoDispose<DashboardSummary>((ref) async {
  ref.watch(currentUserIdProvider);
  final month = ref.watch(dashboardMonthProvider);
  final response = await ref
      .watch(apiClientProvider)
      .dio
      .get('/dashboard', queryParameters: {'month': month});
  return DashboardSummary.fromJson(
      Map<String, dynamic>.from(response.data as Map));
});
