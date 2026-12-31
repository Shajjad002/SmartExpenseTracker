import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/features/authentication/presentation/auth_controller.dart';
import 'package:smart_expense_tracker/features/categories/domain/category.dart';
import 'package:smart_expense_tracker/features/categories/domain/category_repository.dart';
import 'package:smart_expense_tracker/features/categories/presentation/categories_controller.dart';
import 'package:smart_expense_tracker/features/categories/presentation/categories_screen.dart';
import 'package:smart_expense_tracker/features/categories/presentation/category_form_screen.dart';
import 'package:smart_expense_tracker/features/categories/presentation/category_visuals.dart';

Category _cat(String id, String name, CategoryType type,
        {bool system = false, bool active = true}) =>
    Category(
      id: id,
      name: name,
      type: type,
      icon: 'category',
      color: '#FF7043',
      isSystem: system,
      isActive: active,
    );

class FakeCategoryRepository implements CategoryRepository {
  FakeCategoryRepository(this.items);

  final List<Category> items;
  final created = <Map<String, Object?>>[];

  @override
  Future<List<Category>> list() async => items;

  @override
  Future<Category> create({
    required String name,
    required CategoryType type,
    String? icon,
    String? color,
  }) async {
    created.add({'name': name, 'type': type, 'icon': icon, 'color': color});
    return _cat('99', name, type);
  }

  @override
  Future<Category> update(String id,
          {String? name, String? icon, String? color}) =>
      throw UnimplementedError();
  @override
  Future<Category> archive(String id) => throw UnimplementedError();
  @override
  Future<Category> restore(String id) => throw UnimplementedError();
  @override
  Future<void> delete(String id) => throw UnimplementedError();
}

Widget _app(FakeCategoryRepository repo, Widget home) => ProviderScope(
      overrides: [
        categoryRepositoryProvider.overrideWithValue(repo),
        currentUserIdProvider.overrideWithValue('u1'),
      ],
      child: MaterialApp(home: home),
    );

void main() {
  test('categoryColor parses #RRGGBB and #RRGGBBAA', () {
    expect(categoryColor('#FF7043'), const Color(0xFFFF7043));
    expect(categoryColor('#FF704380'), const Color(0x80FF7043));
    expect(categoryColor('nope'), isNot(const Color(0xFFFF7043)));
    expect(categoryColor(null), isNotNull);
  });

  test('every seeded system icon name has a Flutter icon', () {
    for (final name in [
      'restaurant',
      'directions_bus',
      'shopping_bag',
      'receipt_long',
      'home',
      'local_hospital',
      'school',
      'movie',
      'flight',
      'category',
      'payments',
      'storefront',
      'trending_up',
      'card_giftcard',
    ]) {
      expect(categoryIcons.containsKey(name), isTrue, reason: name);
    }
  });

  testWidgets('list separates default, custom and archived, per type tab',
      (t) async {
    final repo = FakeCategoryRepository([
      _cat('1', 'Food & Dining', CategoryType.expense, system: true),
      _cat('2', 'Salary', CategoryType.income, system: true),
      _cat('3', 'Pets', CategoryType.expense),
      _cat('4', 'Old', CategoryType.expense, active: false),
    ]);
    await t.pumpWidget(_app(repo, const CategoriesScreen()));
    await t.pumpAndSettle();

    expect(find.text('Food & Dining'), findsOneWidget);
    expect(find.text('Pets'), findsOneWidget);
    expect(find.text('Archived'), findsOneWidget);
    expect(find.text('Salary'), findsNothing);
    expect(find.byIcon(Icons.lock_outline),
        findsOneWidget); // system rows are locked

    await t.tap(find.text('Income'));
    await t.pumpAndSettle();
    expect(find.text('Salary'), findsOneWidget);
    expect(find.text('Pets'), findsNothing);
  });

  testWidgets('form requires a name, then creates with the selected type',
      (t) async {
    final repo = FakeCategoryRepository([]);
    await t.pumpWidget(
        _app(repo, const CategoryFormScreen(initialType: CategoryType.income)));
    await t.scrollUntilVisible(find.text('Create category'), 400,
        scrollable: find.byType(Scrollable).first);
    await t.pumpAndSettle();
    await t.tap(find.text('Create category'));
    await t.pump();
    expect(find.text('Category name is required'), findsOneWidget);
    expect(repo.created, isEmpty);

    await t.enterText(
        find.widgetWithText(TextFormField, 'Category name'), 'Freelance');
    await t.scrollUntilVisible(find.text('Create category'), 400,
        scrollable: find.byType(Scrollable).first);
    await t.pumpAndSettle();
    await t.tap(find.text('Create category'));
    await t.pumpAndSettle();
    expect(repo.created.single['name'], 'Freelance');
    expect(repo.created.single['type'], CategoryType.income);
  });
}
