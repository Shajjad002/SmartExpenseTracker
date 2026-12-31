import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../authentication/presentation/auth_controller.dart';

String _newContributionId() {
  final random = Random.secure();
  final bytes = List<int>.generate(16, (_) => random.nextInt(256));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  final hex = bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

class GoalsScreen extends ConsumerStatefulWidget {
  const GoalsScreen({super.key});

  @override
  ConsumerState<GoalsScreen> createState() => _GoalsScreenState();
}

class _GoalsScreenState extends ConsumerState<GoalsScreen> {
  late Future<List<dynamic>> _goals = _load();

  Future<List<dynamic>> _load() async {
    final response =
        await ref.read(apiClientProvider).dio.get('/planning/goals');
    return List<dynamic>.from(response.data as List);
  }

  void _refresh() => setState(() {
        _goals = _load();
      });

  Future<void> _edit(
      [Map<String, dynamic>? goal, bool contribution = false]) async {
    final saved = await showDialog<bool>(
      context: context,
      builder: (_) => _GoalDialog(goal: goal, contribution: contribution),
    );
    if (saved == true && mounted) _refresh();
  }

  Future<void> _delete(Map<String, dynamic> goal) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete goal?'),
        content: const Text('This also removes its contribution history.'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Cancel')),
          FilledButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Delete')),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    try {
      await ref
          .read(apiClientProvider)
          .dio
          .delete('/planning/goals/${goal['id']}');
      if (mounted) _refresh();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Could not delete goal.')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Savings goals')),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _edit(),
        child: const Icon(Icons.add),
      ),
      body: FutureBuilder<List<dynamic>>(
        future: _goals,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError)
            return Center(
                child: TextButton(
                    onPressed: _refresh, child: const Text('Retry')));
          final goals = snapshot.data ?? [];
          if (goals.isEmpty)
            return const Center(
                child: Text('Create a savings goal to track contributions.'));
          return RefreshIndicator(
            onRefresh: () async {
              _refresh();
              await _goals;
            },
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 88),
              children: [
                for (final raw in goals)
                  _goalCard(Map<String, dynamic>.from(raw as Map)),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _goalCard(Map<String, dynamic> goal) {
    final saved = double.tryParse('${goal['saved']}') ?? 0;
    final target = double.tryParse('${goal['target']}') ?? 0;
    final entries = List<dynamic>.from(goal['contributions'] as List? ?? []);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
                child: Text('${goal['name']}',
                    style: Theme.of(context).textTheme.titleLarge)),
            PopupMenuButton<String>(
              onSelected: (value) =>
                  value == 'edit' ? _edit(goal) : _delete(goal),
              itemBuilder: (_) => const [
                PopupMenuItem(value: 'edit', child: Text('Edit')),
                PopupMenuItem(value: 'delete', child: Text('Delete')),
              ],
            ),
          ]),
          Text('${goal['currency']} ${goal['saved']} of ${goal['target']}'),
          const SizedBox(height: 8),
          LinearProgressIndicator(
              value:
                  target > 0 ? (saved / target).clamp(0.0, 1.0).toDouble() : 0),
          TextButton.icon(
            onPressed: () => _edit(goal, true),
            icon: const Icon(Icons.add),
            label: const Text('Add contribution'),
          ),
          if (entries.isNotEmpty)
            ExpansionTile(
              title: const Text('Contribution history'),
              children: [
                for (final entry in entries.reversed)
                  ListTile(
                    title: Text('${goal['currency']} ${entry['amount']}'),
                    subtitle: Text('${entry['createdAt']}'),
                  ),
              ],
            ),
        ]),
      ),
    );
  }
}

class _GoalDialog extends ConsumerStatefulWidget {
  const _GoalDialog({this.goal, this.contribution = false});
  final Map<String, dynamic>? goal;
  final bool contribution;

  @override
  ConsumerState<_GoalDialog> createState() => _GoalDialogState();
}

class _GoalDialogState extends ConsumerState<_GoalDialog> {
  late final _name =
      TextEditingController(text: widget.goal?['name'] as String?);
  late final _amount = TextEditingController(
    text: widget.contribution ? '' : widget.goal?['target'] as String?,
  );
  late String _currency = widget.goal?['currency'] as String? ?? 'BDT';
  final _id = _newContributionId();
  bool _busy = false;
  bool _submitted = false;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _amount.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final amount = _amount.text.trim();
    if (!RegExp(r'^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$').hasMatch(amount) ||
        !RegExp(r'[1-9]').hasMatch(amount) ||
        (!widget.contribution && _name.text.trim().isEmpty)) {
      setState(() => _error =
          'Enter a name and a positive amount with up to four decimal places.');
      return;
    }
    setState(() {
      _busy = true;
      _submitted = true;
      _error = null;
    });
    try {
      final dio = ref.read(apiClientProvider).dio;
      if (widget.contribution) {
        await dio.post('/planning/goals/${widget.goal!['id']}/contributions',
            data: {'id': _id, 'amount': amount});
      } else if (widget.goal == null) {
        await dio.post('/planning/goals', data: {
          'name': _name.text.trim(),
          'target': amount,
          'currency': _currency,
        });
      } else {
        await dio.patch('/planning/goals/${widget.goal!['id']}',
            data: {'name': _name.text.trim(), 'target': amount});
      }
      if (mounted) Navigator.pop(context, true);
    } catch (_) {
      if (mounted)
        setState(() => _error =
            'Could not save. Retry to use the same contribution reference.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: !_busy,
      child: AlertDialog(
        title: Text(widget.contribution
            ? 'Add contribution'
            : widget.goal == null
                ? 'Create goal'
                : 'Edit goal'),
        content: SingleChildScrollView(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            if (!widget.contribution)
              TextField(
                  controller: _name,
                  maxLength: 100,
                  decoration: const InputDecoration(labelText: 'Goal name')),
            TextField(
              controller: _amount,
              enabled: !(widget.contribution && _submitted),
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              decoration: InputDecoration(
                  labelText:
                      widget.contribution ? 'Amount ($_currency)' : 'Target'),
            ),
            if (!widget.contribution && widget.goal == null)
              DropdownButton<String>(
                value: _currency,
                items: [
                  for (final code in ['BDT', 'USD', 'EUR', 'GBP', 'INR', 'AED'])
                    DropdownMenuItem(value: code, child: Text(code)),
                ],
                onChanged: (value) =>
                    setState(() => _currency = value ?? _currency),
              ),
            if (_error != null)
              Text(_error!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error)),
          ]),
        ),
        actions: [
          TextButton(
              onPressed: _busy ? null : () => Navigator.pop(context),
              child: const Text('Cancel')),
          FilledButton(
              onPressed: _busy ? null : _save,
              child: Text(_busy ? 'Saving…' : 'Save')),
        ],
      ),
    );
  }
}
