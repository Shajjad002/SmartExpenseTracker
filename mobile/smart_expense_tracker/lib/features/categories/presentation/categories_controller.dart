import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../authentication/presentation/auth_controller.dart';
import '../data/category_repository_impl.dart';
import '../domain/category.dart';
import '../domain/category_repository.dart';

final categoryRepositoryProvider = Provider<CategoryRepository>(
  (ref) => CategoryRepositoryImpl(ref.watch(apiClientProvider)),
);

/// System + custom categories (active and archived) of the signed-in user.
final categoriesProvider =
    AsyncNotifierProvider<CategoriesNotifier, List<Category>>(
        CategoriesNotifier.new);

/// Active categories of one type: what pickers (e.g. "add transaction") should offer.
final activeCategoriesProvider =
    Provider.family<AsyncValue<List<Category>>, CategoryType>(
  (ref, type) => ref.watch(categoriesProvider).whenData(
      (all) => all.where((c) => c.isActive && c.type == type).toList()),
);

class CategoriesNotifier extends AsyncNotifier<List<Category>> {
  CategoryRepository get _repo => ref.read(categoryRepositoryProvider);

  @override
  Future<List<Category>> build() async {
    final userId = ref.watch(currentUserIdProvider);
    if (userId == null) return const [];
    return ref.watch(categoryRepositoryProvider).list();
  }

  Future<Category> create({
    required String name,
    required CategoryType type,
    String? icon,
    String? color,
  }) async {
    final created =
        await _repo.create(name: name, type: type, icon: icon, color: color);
    ref.invalidateSelf();
    return created;
  }

  Future<Category> updateCategory(String id,
      {String? name, String? icon, String? color}) async {
    final updated =
        await _repo.update(id, name: name, icon: icon, color: color);
    ref.invalidateSelf();
    return updated;
  }

  Future<void> archive(String id) async {
    await _repo.archive(id);
    ref.invalidateSelf();
  }

  Future<void> restore(String id) async {
    await _repo.restore(id);
    ref.invalidateSelf();
  }

  Future<void> delete(String id) async {
    await _repo.delete(id);
    ref.invalidateSelf();
  }
}
