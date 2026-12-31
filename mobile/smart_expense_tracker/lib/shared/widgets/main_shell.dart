import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../core/theme/app_colors.dart';

/// Bottom bar: Home | Analytics | (+) | Accounts | Settings.
/// The centre (+) is an action, so branch indexes skip bar position 2.
class MainShell extends StatelessWidget {
  const MainShell({super.key, required this.shell});

  final StatefulNavigationShell shell;

  static const _items = [
    (Icons.home_outlined, Icons.home_rounded, 'Home'),
    (Icons.bar_chart_outlined, Icons.bar_chart_rounded, 'Analytics'),
    (
      Icons.account_balance_wallet_outlined,
      Icons.account_balance_wallet,
      'Accounts'
    ),
    (Icons.settings_outlined, Icons.settings, 'Settings'),
  ];

  void _add(BuildContext context) => showModalBottomSheet<void>(
        context: context,
        builder: (_) => SafeArea(
            child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  ListTile(
                      leading: const Icon(Icons.north_east),
                      title: const Text('Add expense'),
                      onTap: () {
                        Navigator.pop(context);
                        context.push('/transactions/new?type=Expense');
                      }),
                  ListTile(
                      leading: const Icon(Icons.south_west),
                      title: const Text('Add income'),
                      onTap: () {
                        Navigator.pop(context);
                        context.push('/transactions/new?type=Income');
                      }),
                  ListTile(
                      leading: const Icon(Icons.swap_horiz),
                      title: const Text('Transfer between accounts'),
                      onTap: () {
                        Navigator.pop(context);
                        context.push('/transactions/new?type=Transfer');
                      }),
                ]))),
      );

  @override
  Widget build(BuildContext context) {
    Widget item(int branch) {
      final (icon, activeIcon, label) = _items[branch];
      final selected = shell.currentIndex == branch;
      return Expanded(
        child: InkWell(
          onTap: () => shell.goBranch(branch, initialLocation: selected),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(selected ? activeIcon : icon,
                    color: selected ? AppColors.primary : AppColors.muted),
                const SizedBox(height: 4),
                Text(label,
                    style: TextStyle(
                        fontSize: 12,
                        fontWeight:
                            selected ? FontWeight.w700 : FontWeight.w500,
                        color: selected ? AppColors.primary : AppColors.muted)),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      body: shell,
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          boxShadow: [
            BoxShadow(
                color: AppColors.cardShadow,
                blurRadius: 20,
                offset: Offset(0, -4))
          ],
        ),
        child: SafeArea(
          top: false,
          child: Row(
            children: [
              item(0),
              item(1),
              Expanded(
                child: Center(
                  child: Semantics(
                    button: true,
                    label: 'Add transaction',
                    child: InkWell(
                      customBorder: const CircleBorder(),
                      onTap: () => _add(context),
                      child: Container(
                        width: 58,
                        height: 58,
                        decoration: const BoxDecoration(
                          color: AppColors.primary,
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                                color: Color(0x596D3BF2),
                                blurRadius: 14,
                                offset: Offset(0, 6))
                          ],
                        ),
                        child: const Icon(Icons.add,
                            color: Colors.white, size: 30),
                      ),
                    ),
                  ),
                ),
              ),
              item(2),
              item(3),
            ],
          ),
        ),
      ),
    );
  }
}
