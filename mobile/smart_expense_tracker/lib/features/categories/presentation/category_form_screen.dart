import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/validators.dart';
import '../../../shared/widgets/state_views.dart';
import '../domain/category.dart';
import 'categories_controller.dart';
import 'category_visuals.dart';

/// Create (categoryId == null) or edit a custom category. The type is fixed after creation.
class CategoryFormScreen extends ConsumerStatefulWidget {
  const CategoryFormScreen(
      {super.key, this.categoryId, this.initialType = CategoryType.expense});

  final String? categoryId;
  final CategoryType initialType;

  @override
  ConsumerState<CategoryFormScreen> createState() => _CategoryFormScreenState();
}

class _CategoryFormScreenState extends ConsumerState<CategoryFormScreen> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  late CategoryType _type = widget.initialType;
  String _icon = 'category';
  String _color = categoryPalette.first;
  Category? _original;
  bool _loaded = false;
  bool _busy = false;
  String? _error;

  bool get _isEdit => widget.categoryId != null;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  void _load(Category c) {
    _original = c;
    _name.text = c.name;
    _type = c.type;
    _icon = c.icon ?? 'category';
    _color = c.color ?? categoryPalette.first;
    _loaded = true;
  }

  Future<void> _save() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final notifier = ref.read(categoriesProvider.notifier);
    final original = _original;
    await _run(() async {
      if (original != null) {
        await notifier.updateCategory(original.id,
            name: _name.text.trim(), icon: _icon, color: _color);
      } else {
        await notifier.create(
            name: _name.text.trim(), type: _type, icon: _icon, color: _color);
      }
    });
  }

  Future<void> _confirmDelete(Category c) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete category?'),
        content: Text(
            '"${c.name}" will be removed. Categories used by transactions cannot be deleted; archive them instead.'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Delete')),
        ],
      ),
    );
    if (ok == true) {
      await _run(() => ref.read(categoriesProvider.notifier).delete(c.id));
    }
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await action();
      if (mounted) await Navigator.of(context).maybePop();
    } on AppException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isEdit && !_loaded) {
      return Scaffold(
        appBar: AppBar(title: const Text('Edit category')),
        body: ref.watch(categoriesProvider).when(
              loading: () => const LoadingView(),
              error: (e, _) => ErrorView(
                message: e is AppException
                    ? e.message
                    : 'Could not load this category.',
                onRetry: () => ref.invalidate(categoriesProvider),
              ),
              data: (all) {
                final matches =
                    all.where((c) => c.id == widget.categoryId && !c.isSystem);
                if (matches.isEmpty) {
                  return const EmptyView(
                      icon: Icons.search_off, title: 'Category not found');
                }
                _load(matches.first);
                return _form(context);
              },
            ),
      );
    }
    return Scaffold(
      appBar: AppBar(title: Text(_isEdit ? 'Edit category' : 'New category')),
      body: _form(context),
    );
  }

  Widget _form(BuildContext context) {
    final original = _original;
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          Center(child: CategoryAvatar(icon: _icon, color: _color, size: 72)),
          const SizedBox(height: 20),
          Form(
            key: _formKey,
            child: TextFormField(
              controller: _name,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(labelText: 'Category name'),
              onChanged: (_) => setState(() {}),
              validator: (v) =>
                  Validators.required(v, 'Category name') ??
                  Validators.maxLength(v, 100, 'Category name'),
            ),
          ),
          const SizedBox(height: 20),
          const Text('Type', style: TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: [
              for (final t in CategoryType.values)
                ChoiceChip(
                  label: Text(t.label),
                  selected: _type == t,
                  // Fixed once created: transactions and reports rely on it.
                  onSelected: _isEdit ? null : (_) => setState(() => _type = t),
                ),
            ],
          ),
          const SizedBox(height: 20),
          const Text('Colour', style: TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          Wrap(
            spacing: 12,
            runSpacing: 12,
            children: [
              for (final hex in categoryPalette)
                Semantics(
                  button: true,
                  selected: _color == hex,
                  label: 'Colour $hex',
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: () => setState(() => _color = hex),
                    child: Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        color: categoryColor(hex),
                        shape: BoxShape.circle,
                        border: _color == hex
                            ? Border.all(color: AppColors.ink, width: 3)
                            : null,
                      ),
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 20),
          const Text('Icon', style: TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              for (final entry in categoryIcons.entries)
                Semantics(
                  button: true,
                  selected: _icon == entry.key,
                  label: 'Icon ${entry.key}',
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: () => setState(() => _icon = entry.key),
                    child: Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: _icon == entry.key
                            ? AppColors.primarySoft
                            : Colors.white,
                        border: _icon == entry.key
                            ? Border.all(color: AppColors.primary, width: 2)
                            : null,
                      ),
                      child: Icon(entry.value,
                          color: _icon == entry.key
                              ? AppColors.primary
                              : AppColors.muted),
                    ),
                  ),
                ),
            ],
          ),
          if (_error != null) ...[
            const SizedBox(height: 16),
            Text(_error!, style: const TextStyle(color: AppColors.expense)),
          ],
          const SizedBox(height: 24),
          FilledButton(
            onPressed: _busy ? null : _save,
            child: _busy
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(strokeWidth: 2.5))
                : Text(_isEdit ? 'Save changes' : 'Create category'),
          ),
          if (original != null) ...[
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: _busy
                  ? null
                  : () => _run(() => original.isActive
                      ? ref
                          .read(categoriesProvider.notifier)
                          .archive(original.id)
                      : ref
                          .read(categoriesProvider.notifier)
                          .restore(original.id)),
              icon: Icon(original.isActive
                  ? Icons.archive_outlined
                  : Icons.unarchive_outlined),
              label: Text(
                  original.isActive ? 'Archive category' : 'Restore category'),
            ),
            TextButton.icon(
              onPressed: _busy ? null : () => _confirmDelete(original),
              icon: const Icon(Icons.delete_outline, color: AppColors.expense),
              label: const Text('Delete category',
                  style: TextStyle(color: AppColors.expense)),
            ),
          ],
        ],
      ),
    );
  }
}
