import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../authentication/presentation/auth_controller.dart';

final budgetAlertsProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  ref.watch(currentUserIdProvider);
  final response =
      await ref.watch(apiClientProvider).dio.get('/dashboard/alerts');
  return [
    for (final row in response.data as List)
      Map<String, dynamic>.from(row as Map)
  ];
});

class BudgetAlertsScreen extends ConsumerWidget {
  const BudgetAlertsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final alerts = ref.watch(budgetAlertsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Budget alerts')),
      body: alerts.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => Center(
            child: TextButton(
                onPressed: () => ref.invalidate(budgetAlertsProvider),
                child: const Text('Retry'))),
        data: (items) => items.isEmpty
            ? const Center(child: Text('No budget alerts yet'))
            : ListView(children: [
                for (final alert in items)
                  ListTile(
                    leading: Icon(alert['read'] == true
                        ? Icons.notifications_none
                        : Icons.notifications_active),
                    title: Text('${alert['name']} · ${alert['currency']}'),
                    subtitle: Text(
                        '${alert['month']} · ${alert['threshold']}% threshold reached'),
                    trailing:
                        alert['read'] == true ? null : const Text('Unread'),
                    onTap: alert['read'] == true
                        ? null
                        : () async {
                            try {
                              await ref.read(apiClientProvider).dio.patch(
                                  '/dashboard/alerts/${alert['id']}/read');
                              ref.invalidate(budgetAlertsProvider);
                            } catch (_) {
                              if (context.mounted)
                                ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(
                                        content: Text(
                                            'Could not mark alert as read.')));
                            }
                          },
                  ),
              ]),
      ),
    );
  }
}
