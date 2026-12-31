import 'category.dart';

abstract class CategoryRepository {
  /// System + the user's own categories, including archived ones.
  Future<List<Category>> list();

  Future<Category> create({
    required String name,
    required CategoryType type,
    String? icon,
    String? color,
  });

  /// The type cannot be changed after creation.
  Future<Category> update(String id,
      {String? name, String? icon, String? color});

  Future<Category> archive(String id);
  Future<Category> restore(String id);
  Future<void> delete(String id);
}
