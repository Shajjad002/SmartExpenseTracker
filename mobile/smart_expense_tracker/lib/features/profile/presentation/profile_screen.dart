import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../authentication/presentation/auth_controller.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    final theme = Theme.of(context);

    Future<void> confirmLogout() async {
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Sign out?'),
          content:
              const Text('You will need to sign in again to see your data.'),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: const Text('Cancel')),
            FilledButton(
                onPressed: () => Navigator.pop(ctx, true),
                child: const Text('Sign out')),
          ],
        ),
      );
      if (ok == true) await ref.read(authControllerProvider.notifier).logout();
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: CircleAvatar(
                child: Text((user?.fullName.isNotEmpty ?? false)
                    ? user!.fullName[0].toUpperCase()
                    : '?'),
              ),
              title: Text(user?.fullName ?? ''),
              subtitle: Text(user?.email ?? ''),
              trailing: (user?.emailVerified ?? false)
                  ? Icon(Icons.verified, color: theme.colorScheme.primary)
                  : const Tooltip(
                      message: 'Email not verified',
                      child: Icon(Icons.mark_email_unread_outlined)),
            ),
          ),
          const SizedBox(height: 16),
          if (!(user?.emailVerified ?? false))
            Card(
              child: ListTile(
                leading: const Icon(Icons.mark_email_unread_outlined),
                title: const Text('Verify your email'),
                subtitle: const Text(
                    'Confirm your address to secure account recovery.'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.push('/verify-email'),
              ),
            ),
          if (!(user?.emailVerified ?? false)) const SizedBox(height: 16),
          Card(
            child: ListTile(
              leading: const Icon(Icons.category_outlined),
              title: const Text('Categories'),
              subtitle: const Text('Manage income and expense categories'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push('/categories'),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: ListTile(
              leading: const Icon(Icons.savings_outlined),
              title: const Text('Savings goals'),
              subtitle: const Text('Track targets and contributions'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push('/goals'),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.description_outlined),
              title: const Text('Financial reports'),
              subtitle: const Text('View and share period reports'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push('/reports'),
            ),
          ),
          const SizedBox(height: 16),
          OutlinedButton.icon(
            onPressed: confirmLogout,
            icon: const Icon(Icons.logout),
            label: const Text('Sign out'),
          ),
        ],
      ),
    );
  }
}
