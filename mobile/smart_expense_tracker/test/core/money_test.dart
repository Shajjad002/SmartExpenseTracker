import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/core/utils/money.dart';

void main() {
  test('formats minor units with grouping and sign', () {
    expect(formatMoney(5976500), r'$59,765.00');
    expect(formatMoney(-3250), r'-$32.50');
    expect(formatMoney(500000, showSign: true), r'+$5,000.00');
    expect(formatMoney(5), r'$0.05');
    expect(formatMoneyWhole(454300), r'$4,543');
  });

  test('formats dates', () {
    expect(formatDateTime(DateTime(2025, 4, 24, 14, 30)),
        'Apr 24, 2025 • 2:30 PM');
    expect(formatTime(DateTime(2025, 1, 1, 0, 5)), '12:05 AM');
  });

  test('parses API/user decimals into minor units without floats', () {
    expect(parseMinorUnits('1500'), 150000);
    expect(parseMinorUnits('1500.5'), 150050);
    expect(parseMinorUnits('1500.5000'), 150050);
    expect(parseMinorUnits('-12.345'), -1235);
    expect(parseMinorUnits('0.004'), 0);
    expect(parseMinorUnits('0.005'), 1);
    expect(() => parseMinorUnits('1e3'), throwsFormatException);
    expect(() => parseMinorUnits('abc'), throwsFormatException);
  });

  test('toApiDecimal is the inverse format', () {
    expect(toApiDecimal(150050), '1500.50');
    expect(toApiDecimal(-3250), '-32.50');
    expect(toApiDecimal(5), '0.05');
  });

  test('formats money per currency', () {
    expect(formatAccountMoney(150000, 'BDT'), '৳1,500.00');
    expect(formatAccountMoney(-5000, 'USD'), r'-$50.00');
    expect(formatAccountMoney(100, 'AUD'), 'AUD 1.00');
  });
}
