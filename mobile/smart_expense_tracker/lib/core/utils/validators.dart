/// Client-side validation mirrors the API rules for fast feedback; the server remains authoritative.
class Validators {
  const Validators._();

  static String? required(String? value, String label) =>
      (value == null || value.trim().isEmpty) ? '$label is required' : null;

  static String? fullName(String? value) {
    final v = value?.trim() ?? '';
    if (v.isEmpty) return 'Full name is required';
    if (v.length < 2) return 'Enter at least 2 characters';
    return null;
  }

  static String? email(String? value) {
    final v = value?.trim() ?? '';
    if (v.isEmpty) return 'Email is required';
    return RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(v)
        ? null
        : 'Enter a valid email address';
  }

  static String? password(String? value) {
    final v = value ?? '';
    if (v.isEmpty) return 'Password is required';
    if (v.length < 8) return 'Use at least 8 characters';
    if (v.length > 64) return 'Use at most 64 characters';
    if (!RegExp(r'[A-Za-z]').hasMatch(v) || !RegExp(r'\d').hasMatch(v)) {
      return 'Include at least one letter and one number';
    }
    return null;
  }

  static String? Function(String?) confirmPassword(
          String Function() original) =>
      (value) => value == original() ? null : 'Passwords do not match';

  /// Optional amount with at most 2 decimals. Empty is allowed (treated as 0).
  static String? openingBalance(String? value, {required bool allowNegative}) {
    final v = value?.trim() ?? '';
    if (v.isEmpty) return null;
    if (!RegExp(r'^-?\d{1,12}(\.\d{1,2})?$').hasMatch(v)) {
      return 'Enter an amount like 1500 or 1500.50';
    }
    if (v.startsWith('-') && !allowNegative) {
      return 'Only credit cards can have a negative balance';
    }
    return null;
  }

  static String? maxLength(String? value, int max, String label) =>
      (value != null && value.trim().length > max)
          ? '$label must be at most $max characters'
          : null;
}
