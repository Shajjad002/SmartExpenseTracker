import 'package:dio/dio.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/network/api_client.dart';
import '../domain/category.dart';
import '../domain/category_repository.dart';

class CategoryRepositoryImpl implements CategoryRepository {
  CategoryRepositoryImpl(this._api);

  final ApiClient _api;
  Dio get _dio => _api.dio;

  Future<T> _guard<T>(Future<T> Function() request) async {
    try {
      return await request();
    } on DioException catch (e) {
      throw AppException.fromDio(e);
    }
  }

  Category _category(Response<Map<String, dynamic>> res) =>
      Category.fromJson(res.data!);

  @override
  Future<List<Category>> list() => _guard(() async {
        final res = await _dio.get<List<dynamic>>(
          '/categories',
          queryParameters: {'includeArchived': true},
        );
        return [
          for (final j in res.data!)
            Category.fromJson(j as Map<String, dynamic>)
        ];
      });

  @override
  Future<Category> create({
    required String name,
    required CategoryType type,
    String? icon,
    String? color,
  }) =>
      _guard(() async =>
          _category(await _dio.post<Map<String, dynamic>>('/categories', data: {
            'name': name,
            'type': type.apiValue,
            if (icon != null) 'icon': icon,
            if (color != null) 'color': color,
          })));

  @override
  Future<Category> update(String id,
          {String? name, String? icon, String? color}) =>
      _guard(
        () async => _category(
            await _dio.patch<Map<String, dynamic>>('/categories/$id', data: {
          if (name != null) 'name': name,
          if (icon != null) 'icon': icon,
          if (color != null) 'color': color,
        })),
      );

  @override
  Future<Category> archive(String id) => _guard(() async => _category(
      await _dio.post<Map<String, dynamic>>('/categories/$id/archive')));

  @override
  Future<Category> restore(String id) => _guard(() async => _category(
      await _dio.post<Map<String, dynamic>>('/categories/$id/restore')));

  @override
  Future<void> delete(String id) => _guard<void>(() async {
        await _dio.delete<void>('/categories/$id');
      });
}
