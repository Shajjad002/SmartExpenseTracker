enum CategoryType {
  expense('Expense', 'Expense'),
  income('Income', 'Income');

  const CategoryType(this.apiValue, this.label);

  final String apiValue;
  final String label;

  static CategoryType fromApi(String value) =>
      CategoryType.values.firstWhere((t) => t.apiValue == value,
          orElse: () => CategoryType.expense);
}

/// A category. System ones (defaults) are read-only; custom ones can be edited, archived or deleted.
class Category {
  const Category({
    required this.id,
    required this.name,
    required this.type,
    required this.icon,
    required this.color,
    required this.isSystem,
    required this.isActive,
  });

  final String id;
  final String name;
  final CategoryType type;

  /// Material icon name (see category_visuals.dart) and hex colour, both optional.
  final String? icon;
  final String? color;
  final bool isSystem;
  final bool isActive;

  factory Category.fromJson(Map<String, dynamic> json) => Category(
        id: json['id'].toString(),
        name: json['name'] as String,
        type: CategoryType.fromApi(json['type'] as String),
        icon: json['icon'] as String?,
        color: json['color'] as String?,
        isSystem: json['isSystem'] as bool? ?? false,
        isActive: json['isActive'] as bool? ?? true,
      );
}
