import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../authentication/presentation/auth_controller.dart';

String _date(DateTime value) =>
    '${value.year.toString().padLeft(4, '0')}-${value.month.toString().padLeft(2, '0')}-${value.day.toString().padLeft(2, '0')}';

class ReportsScreen extends ConsumerStatefulWidget {
  const ReportsScreen({super.key});

  @override
  ConsumerState<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends ConsumerState<ReportsScreen> {
  late DateTime _from;
  late DateTime _to;
  String _period = 'month';
  late Future<List<dynamic>> _report;
  bool _sharing = false;

  Map<String, String> get _query =>
      {'from': _date(_from), 'to': _date(_to), 'period': _period};

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _from = DateTime(now.year, now.month, 1);
    _to = DateTime(now.year, now.month + 1, 0);
    _report = _load();
  }

  Future<List<dynamic>> _load() async {
    final response = await ref
        .read(apiClientProvider)
        .dio
        .get('/reports', queryParameters: _query);
    return List<dynamic>.from(response.data['rows'] as List);
  }

  void _refresh() => setState(() {
        _report = _load();
      });

  Future<void> _pick(bool start) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: start ? _from : _to,
      firstDate: DateTime(1900),
      lastDate: DateTime(9998, 12, 31),
    );
    if (picked == null || !mounted) return;
    final from = start ? picked : _from;
    final to = start ? _to : picked;
    if (to.isBefore(from) || to.difference(from).inDays > 1830) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('Choose an ordered range of at most 1831 days.')),
      );
      return;
    }
    setState(() {
      _from = from;
      _to = to;
      _report = _load();
    });
  }

  Future<void> _share() async {
    setState(() => _sharing = true);
    try {
      final response = await ref.read(apiClientProvider).dio.get<List<int>>(
            '/reports/export',
            queryParameters: _query,
            options: Options(responseType: ResponseType.bytes),
          );
      await const MethodChannel('expense_tracker/report_share')
          .invokeMethod<void>('shareCsv', Uint8List.fromList(response.data!));
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Could not share the report. Please retry.')),
        );
      }
    } finally {
      if (mounted) setState(() => _sharing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Financial reports'),
        actions: [
          IconButton(
            tooltip: 'Share CSV',
            onPressed: _sharing ? null : _share,
            icon: const Icon(Icons.ios_share),
          ),
        ],
      ),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.all(12),
          child: Wrap(spacing: 8, children: [
            OutlinedButton(
                onPressed: () => _pick(true),
                child: Text('From ${_date(_from)}')),
            OutlinedButton(
                onPressed: () => _pick(false), child: Text('To ${_date(_to)}')),
            DropdownButton<String>(
              value: _period,
              items: const [
                DropdownMenuItem(value: 'day', child: Text('Daily')),
                DropdownMenuItem(value: 'month', child: Text('Monthly')),
                DropdownMenuItem(value: 'year', child: Text('Yearly')),
              ],
              onChanged: (value) {
                if (value != null) {
                  setState(() {
                    _period = value;
                    _report = _load();
                  });
                }
              },
            ),
          ]),
        ),
        Expanded(
            child: FutureBuilder<List<dynamic>>(
          future: _report,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snapshot.hasError) {
              return Center(
                  child: TextButton(
                      onPressed: _refresh, child: const Text('Retry report')));
            }
            final rows = snapshot.data ?? [];
            if (rows.isEmpty)
              return const Center(
                  child: Text('No posted income or expenses in this range.'));
            return ListView.builder(
              itemCount: rows.length,
              itemBuilder: (context, index) {
                final row = Map<String, dynamic>.from(rows[index] as Map);
                final categories =
                    List<dynamic>.from(row['categories'] as List);
                return Card(
                  margin:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                  child: ExpansionTile(
                    title: Text('${row['period']} · ${row['currency']}'),
                    subtitle: Text(
                        'Income ${row['income']}  Expense ${row['expense']}\nNet ${row['net']}'),
                    children: [
                      for (final item in categories)
                        ListTile(
                          title: Text('${item['name']}'),
                          subtitle: Text('${item['type']}'),
                          trailing: Text('${item['amount']}'),
                        ),
                    ],
                  ),
                );
              },
            );
          },
        )),
      ]),
    );
  }
}
