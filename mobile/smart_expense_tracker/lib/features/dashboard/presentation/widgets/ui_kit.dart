import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/money.dart';
import '../../data/mock_data.dart';

/// White rounded surface with the soft purple shadow used across the design.
class SoftCard extends StatelessWidget {
  const SoftCard(
      {super.key,
      required this.child,
      this.padding = const EdgeInsets.all(16),
      this.color});
  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? color;

  @override
  Widget build(BuildContext context) => Container(
        padding: padding,
        decoration: BoxDecoration(
          color: color ?? AppColors.surface,
          borderRadius: BorderRadius.circular(20),
          boxShadow: const [
            BoxShadow(
                color: AppColors.cardShadow,
                blurRadius: 16,
                offset: Offset(0, 6))
          ],
        ),
        child: child,
      );
}

class SectionHeader extends StatelessWidget {
  const SectionHeader(this.title, {super.key, this.action, this.onAction});
  final String title;
  final String? action;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 24, bottom: 12),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(title,
                style: Theme.of(context)
                    .textTheme
                    .titleLarge
                    ?.copyWith(fontWeight: FontWeight.w800)),
            if (action != null)
              InkWell(
                onTap: onAction,
                child: Text('$action  →',
                    style: const TextStyle(
                        color: AppColors.primary, fontWeight: FontWeight.w600)),
              ),
          ],
        ),
      );
}

class CategoryIcon extends StatelessWidget {
  const CategoryIcon(this.category, {super.key, this.size = 48});
  final TxCategory category;
  final double size;

  @override
  Widget build(BuildContext context) => Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: category.color.withValues(alpha: 0.13),
          shape: BoxShape.circle,
        ),
        child: Icon(category.icon, color: category.color, size: size * 0.5),
      );
}

class TransactionTile extends StatelessWidget {
  const TransactionTile(
      {super.key,
      required this.tx,
      required this.subtitle,
      this.colorExpense = false});
  final MockTx tx;
  final String subtitle;

  /// Transactions list tints expenses red; the dashboard keeps them neutral.
  final bool colorExpense;

  @override
  Widget build(BuildContext context) {
    final amountColor = tx.isIncome
        ? AppColors.income
        : (colorExpense ? AppColors.expense : AppColors.ink);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(
        children: [
          CategoryIcon(tx.category),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(tx.title,
                    style: const TextStyle(
                        fontSize: 16, fontWeight: FontWeight.w700)),
                const SizedBox(height: 2),
                Text(subtitle,
                    style:
                        const TextStyle(color: AppColors.muted, fontSize: 13)),
              ],
            ),
          ),
          Text(formatMoney(tx.amountMinor, showSign: true),
              style: TextStyle(
                  color: amountColor,
                  fontSize: 16,
                  fontWeight: FontWeight.w800)),
        ],
      ),
    );
  }
}

class DonutChart extends StatelessWidget {
  const DonutChart(
      {super.key,
      required this.data,
      required this.centerTop,
      required this.centerBottom,
      this.size = 170});
  final List<CategorySpend> data;
  final String centerTop;
  final String centerBottom;
  final double size;

  @override
  Widget build(BuildContext context) => SizedBox(
        width: size,
        height: size,
        child: Stack(
          alignment: Alignment.center,
          children: [
            CustomPaint(
              size: Size.square(size),
              painter: _DonutPainter(
                  [for (final d in data) d.amountMinor.toDouble()],
                  [for (final d in data) d.category.color]),
            ),
            Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(centerTop,
                    style: const TextStyle(
                        fontSize: 22, fontWeight: FontWeight.w800)),
                Text(centerBottom,
                    style:
                        const TextStyle(color: AppColors.muted, fontSize: 12)),
              ],
            ),
          ],
        ),
      );
}

class _DonutPainter extends CustomPainter {
  _DonutPainter(this.values, this.colors);
  final List<double> values;
  final List<Color> colors;

  @override
  void paint(Canvas canvas, Size size) {
    const stroke = 30.0;
    final rect = (Offset.zero & size).deflate(stroke / 2);
    final total = values.fold<double>(0, (a, b) => a + b);
    if (total <= 0) return;
    var start = -math.pi / 2;
    for (var i = 0; i < values.length; i++) {
      final sweep = 2 * math.pi * values[i] / total;
      canvas.drawArc(
        rect,
        start + 0.02,
        math.max(sweep - 0.04, 0.0),
        false,
        Paint()
          ..color = colors[i]
          ..style = PaintingStyle.stroke
          ..strokeWidth = stroke,
      );
      start += sweep;
    }
  }

  @override
  bool shouldRepaint(_DonutPainter old) =>
      old.values != values || old.colors != colors;
}

class Sparkline extends StatelessWidget {
  const Sparkline({super.key, required this.points, this.color = Colors.white});
  final List<double> points;
  final Color color;

  @override
  Widget build(BuildContext context) => CustomPaint(
      painter: _SparkPainter(points, color), size: const Size(120, 50));
}

class _SparkPainter extends CustomPainter {
  _SparkPainter(this.points, this.color);
  final List<double> points;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    if (points.length < 2) return;
    final minV = points.reduce(math.min), maxV = points.reduce(math.max);
    final span = (maxV - minV) == 0 ? 1.0 : maxV - minV;
    final path = Path();
    for (var i = 0; i < points.length; i++) {
      final x = size.width * i / (points.length - 1);
      final y = size.height - (points[i] - minV) / span * size.height;
      i == 0 ? path.moveTo(x, y) : path.lineTo(x, y);
    }
    canvas.drawPath(
      path,
      Paint()
        ..color = color.withValues(alpha: 0.6)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.5
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(_SparkPainter old) => old.points != points;
}
