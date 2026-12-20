import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// Icons a category can use. The API stores only the name; the system categories use the first
/// block (see the SeedSystemCategories migration), the rest are offered for custom categories.
const categoryIcons = <String, IconData>{
  'restaurant': Icons.restaurant,
  'directions_bus': Icons.directions_bus,
  'shopping_bag': Icons.shopping_bag,
  'receipt_long': Icons.receipt_long,
  'home': Icons.home,
  'local_hospital': Icons.local_hospital,
  'school': Icons.school,
  'movie': Icons.movie,
  'flight': Icons.flight,
  'category': Icons.category,
  'payments': Icons.payments,
  'storefront': Icons.storefront,
  'trending_up': Icons.trending_up,
  'card_giftcard': Icons.card_giftcard,
  'pets': Icons.pets,
  'fitness_center': Icons.fitness_center,
  'local_cafe': Icons.local_cafe,
  'shopping_cart': Icons.shopping_cart,
  'savings': Icons.savings,
  'work': Icons.work,
  'sports_esports': Icons.sports_esports,
  'local_gas_station': Icons.local_gas_station,
  'child_care': Icons.child_care,
  'phone_android': Icons.phone_android,
  'wifi': Icons.wifi,
  'build': Icons.build,
  'volunteer_activism': Icons.volunteer_activism,
  'spa': Icons.spa,
  'directions_car': Icons.directions_car,
  'celebration': Icons.celebration,
  'music_note': Icons.music_note,
  'medication': Icons.medication,
};

/// Colours offered for custom categories (hex, as stored by the API).
const categoryPalette = <String>[
  '#6D3BF2',
  '#FF8A1F',
  '#F472B6',
  '#5B8DEF',
  '#B57BFF',
  '#0E9F6E',
  '#EF4444',
  '#26A69A',
  '#FFCA28',
  '#8D6E63',
  '#42A5F5',
  '#78909C',
];

IconData categoryIcon(String? name) => categoryIcons[name] ?? Icons.category;

/// Parses `#RRGGBB` or `#RRGGBBAA` (the API format) into a [Color].
Color categoryColor(String? hex, {Color fallback = AppColors.muted}) {
  if (hex == null) return fallback;
  final digits = hex.startsWith('#') ? hex.substring(1) : hex;
  final value = int.tryParse(digits, radix: 16);
  if (value == null) return fallback;
  if (digits.length == 6) return Color(0xFF000000 | value);
  if (digits.length == 8) return Color(((value & 0xFF) << 24) | (value >> 8));
  return fallback;
}

/// Round tinted icon for a category (icon name + hex colour straight from the API model).
class CategoryAvatar extends StatelessWidget {
  const CategoryAvatar({super.key, this.icon, this.color, this.size = 48});

  final String? icon;
  final String? color;
  final double size;

  @override
  Widget build(BuildContext context) {
    final c = categoryColor(color);
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
          color: c.withValues(alpha: 0.13), shape: BoxShape.circle),
      child: Icon(categoryIcon(icon), color: c, size: size * 0.5),
    );
  }
}
