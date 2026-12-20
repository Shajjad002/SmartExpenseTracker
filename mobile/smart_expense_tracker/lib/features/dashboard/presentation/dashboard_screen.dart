import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/money.dart';
import '../../authentication/presentation/auth_controller.dart';
import '../data/mock_data.dart';
import 'widgets/ui_kit.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    final first = (user?.fullName ?? 'there').split(' ').first;
    final recent = mockTransactions.take(3).toList();

    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 26,
                  backgroundColor: AppColors.primarySoft,
                  child: Text(first.isEmpty ? '?' : first[0].toUpperCase(),
                      style: const TextStyle(
                          color: AppColors.primary,
                          fontSize: 20,
                          fontWeight: FontWeight.w800)),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Hello, $first 👋',
                          style: const TextStyle(
                              fontSize: 20, fontWeight: FontWeight.w800)),
                      const Text('Track your finances easily',
                          style: TextStyle(color: AppColors.muted)),
                    ],
                  ),
                ),
                Container(
                  decoration: const BoxDecoration(
                      color: Colors.white, shape: BoxShape.circle),
                  child: IconButton(
                      onPressed: () {},
                      tooltip: 'Notifications',
                      icon: const Icon(Icons.notifications_none_rounded)),
                ),
              ],
            ),
            const SizedBox(height: 20),
            const _BalanceCard(),
            SectionHeader('Quick Overview', action: null),
            const Row(
              children: [
                Expanded(
                    child: _OverviewTile(
                        label: 'Income',
                        minor: mockIncomeMinor,
                        delta: '+8.2%',
                        up: true)),
                SizedBox(width: 14),
                Expanded(
                    child: _OverviewTile(
                        label: 'Expenses',
                        minor: mockExpenseMinor,
                        delta: '+6.1%',
                        up: false)),
              ],
            ),
            SectionHeader('Savings Goal', action: 'View All'),
            const _GoalCard(),
            SectionHeader('Recent Transactions',
                action: 'View All',
                onAction: () => context.go('/analytics/transactions')),
            SoftCard(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              child: Column(
                children: [
                  for (final t in recent)
                    TransactionTile(tx: t, subtitle: formatDateTime(t.when))
                ],
              ),
            ),
            const SizedBox(height: 8),
            const Center(
                child: Text('Sample data — live data arrives in Sprints 4–5',
                    style: TextStyle(color: AppColors.muted, fontSize: 12))),
          ],
        ),
      ),
    );
  }
}

class _BalanceCard extends StatefulWidget {
  const _BalanceCard();
  @override
  State<_BalanceCard> createState() => _BalanceCardState();
}

class _BalanceCardState extends State<_BalanceCard> {
  bool _hidden = false;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: const LinearGradient(
            colors: [Color(0xFF7C4DFF), AppColors.primaryDark],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight),
        boxShadow: const [
          BoxShadow(
              color: Color(0x406D3BF2), blurRadius: 20, offset: Offset(0, 10))
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Text('Total Balance',
                  style: TextStyle(color: Colors.white70, fontSize: 15)),
              const SizedBox(width: 8),
              InkWell(
                onTap: () => setState(() => _hidden = !_hidden),
                child: Icon(_hidden ? Icons.visibility_off : Icons.visibility,
                    color: Colors.white70, size: 18),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: Text(_hidden ? '••••••' : formatMoney(mockBalanceMinor),
                    style: const TextStyle(
                        color: Colors.white,
                        fontSize: 34,
                        fontWeight: FontWeight.w800)),
              ),
              const Sparkline(points: [3, 4, 3.5, 5, 4.5, 6, 5.5, 7.5, 7]),
            ],
          ),
          const SizedBox(height: 10),
          const Row(
            children: [
              Icon(Icons.trending_up, color: Color(0xFF6EE7B7), size: 18),
              SizedBox(width: 6),
              Text('+12.5%',
                  style: TextStyle(
                      color: Color(0xFF6EE7B7), fontWeight: FontWeight.w700)),
              Text(' vs last month', style: TextStyle(color: Colors.white70)),
            ],
          ),
        ],
      ),
    );
  }
}

class _OverviewTile extends StatelessWidget {
  const _OverviewTile(
      {required this.label,
      required this.minor,
      required this.delta,
      required this.up});
  final String label;
  final int minor;
  final String delta;
  final bool up;

  @override
  Widget build(BuildContext context) {
    final color = up ? AppColors.primary : AppColors.orange;
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.14),
                    shape: BoxShape.circle),
                child: Icon(up ? Icons.arrow_upward : Icons.arrow_downward,
                    color: color, size: 20),
              ),
              const SizedBox(width: 10),
              Text(label, style: const TextStyle(color: AppColors.muted)),
            ],
          ),
          const SizedBox(height: 12),
          Text(formatMoneyWhole(minor),
              style:
                  const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text('↗ $delta',
              style: TextStyle(
                  color: up ? AppColors.income : AppColors.orange,
                  fontWeight: FontWeight.w700)),
        ],
      ),
    );
  }
}

class _GoalCard extends StatelessWidget {
  const _GoalCard();

  @override
  Widget build(BuildContext context) {
    final progress = mockGoalSavedMinor / mockGoalTargetMinor;
    return SoftCard(
      color: AppColors.primarySoft,
      child: Row(
        children: [
          const CircleAvatar(
              radius: 24,
              backgroundColor: Colors.white,
              child: Icon(Icons.track_changes, color: AppColors.primary)),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(mockGoalName,
                    style: TextStyle(fontWeight: FontWeight.w700)),
                Text(
                    '${formatMoneyWhole(mockGoalSavedMinor)} / ${formatMoneyWhole(mockGoalTargetMinor)}',
                    style: const TextStyle(
                        fontSize: 16, fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: LinearProgressIndicator(
                      value: progress,
                      minHeight: 7,
                      backgroundColor: Colors.white,
                      color: AppColors.primary),
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Text('${(progress * 100).round()}%',
              style: const TextStyle(fontWeight: FontWeight.w800)),
        ],
      ),
    );
  }
}
