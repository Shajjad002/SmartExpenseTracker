/// Currency symbol is hard-coded until user settings (CurrencyCode) are wired into the UI.
const currencySymbol = r'$';

/// Formats integer minor units (cents/paisa) — money is never handled as a float.
String formatMoney(int minor, {bool showSign = false, String? symbol}) {
  final abs = minor.abs();
  final whole = (abs ~/ 100)
      .toString()
      .replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
  final frac = (abs % 100).toString().padLeft(2, '0');
  final sign = minor < 0 ? '-' : (showSign && minor > 0 ? '+' : '');
  return '$sign${symbol ?? currencySymbol}$whole.$frac';
}

const _symbols = {
  'BDT': '৳',
  'USD': r'$',
  'EUR': '€',
  'GBP': '£',
  'INR': '₹',
  'AED': 'AED ',
};

/// Symbol for an ISO 4217 code; unknown codes fall back to "CODE " so figures are never ambiguous.
String currencySymbolFor(String code) => _symbols[code] ?? '$code ';

/// Money in a specific account/currency, e.g. `৳1,500.00`.
String formatAccountMoney(int minor, String currencyCode,
        {bool showSign = false}) =>
    formatMoney(minor,
        showSign: showSign, symbol: currencySymbolFor(currencyCode));

/// Parses a decimal string from the API or a text field ("1500", "1500.5", "-12.345") into integer
/// minor units (2 decimal places) without going through a float. A third decimal digit of 5 or more
/// rounds up (half-up). Throws [FormatException] for anything that is not a plain decimal.
int parseMinorUnits(String input) {
  final match = RegExp(r'^(-?)(\d+)(?:\.(\d+))?$').firstMatch(input.trim());
  if (match == null) throw FormatException('Invalid amount: "$input"');
  final fraction = (match.group(3) ?? '').padRight(3, '0');
  var minor =
      int.parse(match.group(2)!) * 100 + int.parse(fraction.substring(0, 2));
  if (int.parse(fraction[2]) >= 5) minor += 1;
  return match.group(1) == '-' ? -minor : minor;
}

/// Inverse of [parseMinorUnits]: `150050` -> `"1500.50"`, the format the API accepts.
String toApiDecimal(int minor) {
  final abs = minor.abs();
  final frac = (abs % 100).toString().padLeft(2, '0');
  return '${minor < 0 ? '-' : ''}${abs ~/ 100}.$frac';
}

/// Same, without cents (for chart totals).
String formatMoneyWhole(int minor) {
  final whole = (minor.abs() ~/ 100)
      .toString()
      .replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
  return '${minor < 0 ? '-' : ''}$currencySymbol$whole';
}

const _months = [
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
  'Dec'
];

String formatTime(DateTime d) {
  final h = d.hour % 12 == 0 ? 12 : d.hour % 12;
  return '$h:${d.minute.toString().padLeft(2, '0')} ${d.hour < 12 ? 'AM' : 'PM'}';
}

String formatDateTime(DateTime d) =>
    '${_months[d.month - 1]} ${d.day}, ${d.year} • ${formatTime(d)}';
