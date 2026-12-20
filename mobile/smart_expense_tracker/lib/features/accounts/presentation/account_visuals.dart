//import 'package:material_ui/material_ui.dart';


import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import '../domain/account.dart';

IconData accountTypeIcon(AccountType type) => switch (type) {
      AccountType.cash => Icons.payments_outlined,
      AccountType.bank => Icons.account_balance,
      AccountType.wallet => Icons.account_balance_wallet_outlined,
      AccountType.creditCard => Icons.credit_card,
    };

Color accountTypeColor(AccountType type) => switch (type) {
      AccountType.cash => AppColors.income,
      AccountType.bank => AppColors.blue,
      AccountType.wallet => AppColors.orange,
      AccountType.creditCard => AppColors.violet,
    };

/// Round tinted icon, consistent with the category avatars.
class AccountAvatar extends StatelessWidget {
  const AccountAvatar(this.type, {super.key, this.size = 48});

  final AccountType type;
  final double size;

  @override
  Widget build(BuildContext context) {
    final color = accountTypeColor(type);
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
          color: color.withValues(alpha: 0.13), shape: BoxShape.circle),
      child: Icon(accountTypeIcon(type), color: color, size: size * 0.5),
    );
  }
}
