const _monthShortNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/// `2026-11` -> `Nov 2026`; returns the input unchanged when it is not a valid month key.
String monthLabel(String month) {
  final parts = month.split('-');
  if (parts.length != 2) return month;
  final year = int.tryParse(parts[0]);
  final value = int.tryParse(parts[1]);
  if (year == null || value == null || value < 1 || value > 12) return month;
  return '${_monthShortNames[value - 1]} $year';
}

/// `2026-11` -> `Nov`; returns the input unchanged when it is not a valid month key.
String monthShort(String month) {
  final parts = month.split('-');
  if (parts.length != 2) return month;
  final value = int.tryParse(parts[1]);
  if (value == null || value < 1 || value > 12) return month;
  return _monthShortNames[value - 1];
}

/// Shifts a `YYYY-MM` key by whole months, rolling over years.
String shiftMonth(String month, int delta) {
  final parts = month.split('-');
  if (parts.length != 2) return month;
  final year = int.tryParse(parts[0]);
  final value = int.tryParse(parts[1]);
  if (year == null || value == null) return month;
  final shifted = DateTime(year, value + delta);
  return monthKey(shifted);
}

/// Formats a date as the `YYYY-MM` key used by the dashboard API.
String monthKey(DateTime date) =>
    '${date.year}-${date.month.toString().padLeft(2, '0')}';
