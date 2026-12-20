import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/state_views.dart';
import '../domain/category.dart';
import 'categories_controller.dart';
import 'category_visuals.dart';

class CategoriesScreen extends ConsumerWidget {
  const CategoriesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final categories = ref.watch(categoriesProvider);
    return DefaultTabController(
      length: CategoryType.values.length,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Categories'),
          actions: [
            Builder(
              builder: (ctx) => IconButton(
                tooltip: 'Add category',
                icon: const Icon(Icons.add),
                onPressed: () => _add(ctx,
                    CategoryType.values[DefaultTabController.of(ctx).index]),
              ),
            ),
          ],
          bottom: TabBar(
            labelColor: AppColors.primary,
            indicatorColor: AppColors.primary,
            tabs: [for (final t in CategoryType.values) Tab(text: t.label)],
          ),
        ),
        body: categories.when(
          loading: () => const LoadingView(),
          error: (e, _) => ErrorView(
            message: e is AppException
                ? e.message
                : 'Could not load your categories.',
            onRetry: () => ref.invalidate(categoriesProvider),
          ),
          data: (all) => TabBarView(
            children: [
              for (final t in CategoryType.values)
                _CategoryList(type: t, all: all)
            ],
          ),
        ),
      ),
    );
  }
}

void _add(BuildContext context, CategoryType type) =>
    context.push('/categories/new?type=${type.apiValue}');

class _CategoryList extends StatelessWidget {
  const _CategoryList({required this.type, required this.all});

  final CategoryType type;
  final List<Category> all;

  @override
  Widget build(BuildContext context) {
    final ofType = all.where((c) => c.type == type).toList();
    final custom = ofType.where((c) => !c.isSystem && c.isActive).toList();
    final system = ofType.where((c) => c.isSystem).toList();
    final archived = ofType.where((c) => !c.isSystem && !c.isActive).toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
      children: [
        ListTile(
          contentPadding: EdgeInsets.zero,
          leading: const CircleAvatar(
            backgroundColor: AppColors.primarySoft,
            child: Icon(Icons.add, color: AppColors.primary),
          ),
          title: Text('New ${type.label.toLowerCase()} category',
              style: const TextStyle(
                  fontWeight: FontWeight.w700, color: AppColors.primary)),
          onTap: () => _add(context, type),
        ),
        if (custom.isNotEmpty) ...[
          const _Label('Your categories'),
          for (final c in custom) _CategoryTile(c),
        ],
        const _Label('Default categories'),
        for (final c in system) _CategoryTile(c),
        if (archived.isNotEmpty) ...[
          const _Label('Archived'),
          for (final c in archived)
            Opacity(opacity: 0.6, child: _CategoryTile(c)),
        ],
      ],
    );
  }
}

class _Label extends StatelessWidget {
  const _Label(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 20, bottom: 4),
        child: Text(text,
            style: const TextStyle(
                color: AppColors.muted, fontWeight: FontWeight.w700)),
      );
}

class _CategoryTile extends StatelessWidget {
  const _CategoryTile(this.category);

  final Category category;

  @override
  Widget build(BuildContext context) => ListTile(
        contentPadding: EdgeInsets.zero,
        leading: CategoryAvatar(icon: category.icon, color: category.color),
        title: Text(category.name,
            style: const TextStyle(fontWeight: FontWeight.w600)),
        trailing: category.isSystem
            ? const Icon(Icons.lock_outline, size: 18, color: AppColors.muted)
            : const Icon(Icons.chevron_right, color: AppColors.muted),
        // Default categories are read-only; only custom ones open the editor.
        onTap: category.isSystem
            ? null
            : () => context.push('/categories/${category.id}/edit'),
      );
}
