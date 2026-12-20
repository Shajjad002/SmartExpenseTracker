import 'package:flutter/material.dart';

import '../../../shared/widgets/state_views.dart';

/// Temporary tab body for modules delivered in later sprints.
class PlaceholderTab extends StatelessWidget {
  const PlaceholderTab(
      {super.key,
      required this.title,
      required this.icon,
      required this.sprint});

  final String title;
  final IconData icon;
  final String sprint;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(title)),
        body: EmptyView(
            icon: icon,
            title: '$title is coming soon',
            message: 'Planned for $sprint.'),
      );
}
