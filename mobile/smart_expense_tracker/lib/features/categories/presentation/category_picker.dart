import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/state_views.dart';
import '../domain/category.dart';
import 'categories_controller.dart';
import 'category_visuals.dart';

/// Bottom sheet that lets the user choose an active category of [type]. Returns null if dismissed.
Future<Category?> showCategoryPicker(
  BuildContext context, {
  required CategoryType type,
  String? selectedId,
}) =>
    showModalBottomSheet<Category>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (_) => _CategoryPickerSheet(type: type, selectedId: selectedId),
    );

class _CategoryPickerSheet extends ConsumerWidget {
  const _CategoryPickerSheet({required this.type, this.selectedId});

  final CategoryType type;
  final String? selectedId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final categories = ref.watch(activeCategoriesProvider(type));
    return SafeArea(
      child: ConstrainedBox(
        constraints:
            BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.7),
        child: categories.when(
          loading: () => const SizedBox(height: 160, child: LoadingView()),
          error: (_, __) => const SizedBox(
            height: 160,
            child: ErrorView(message: 'Could not load your categories.'),
          ),
          data: (options) => ListView(
            shrinkWrap: true,
            children: [
              for (final c in options)
                ListTile(
                  leading:
                      CategoryAvatar(icon: c.icon, color: c.color, size: 40),
                  title: Text(c.name,
                      style: const TextStyle(fontWeight: FontWeight.w600)),
                  trailing: c.id == selectedId
                      ? const Icon(Icons.check_circle, color: AppColors.primary)
                      : null,
                  onTap: () => Navigator.of(context).pop(c),
                ),
              ListTile(
                leading: const CircleAvatar(
                  backgroundColor: AppColors.primarySoft,
                  child: Icon(Icons.add, color: AppColors.primary),
                ),
                title: Text('New ${type.label.toLowerCase()} category',
                    style: const TextStyle(
                        fontWeight: FontWeight.w600, color: AppColors.primary)),
                onTap: () {
                  Navigator.of(context).pop();
                  context.push('/categories/new?type=${type.apiValue}');
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
