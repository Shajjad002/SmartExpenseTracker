import 'package:flutter_test/flutter_test.dart';
import 'package:smart_expense_tracker/core/utils/validators.dart';

void main() {
  group('Validators.email', () {
    test('rejects empty and malformed', () {
      expect(Validators.email(''), isNotNull);
      expect(Validators.email('nope'), isNotNull);
      expect(Validators.email('a@b'), isNotNull);
    });
    test('accepts valid, trimming whitespace', () {
      expect(Validators.email(' user@example.com '), isNull);
    });
  });

  group('Validators.password', () {
    test('enforces length and letter+digit', () {
      expect(Validators.password('short1'), isNotNull);
      expect(Validators.password('onlyletters'), isNotNull);
      expect(Validators.password('12345678'), isNotNull);
      expect(Validators.password('Passw0rd123'), isNull);
    });
  });

  test('confirmPassword compares against the live value', () {
    var pw = 'abc12345';
    final v = Validators.confirmPassword(() => pw);
    expect(v('abc12345'), isNull);
    pw = 'changed123';
    expect(v('abc12345'), isNotNull);
  });

  group('openingBalance', () {
    test(
        'is optional',
        () => expect(
            Validators.openingBalance('', allowNegative: false), isNull));
    test('accepts up to 2 decimals', () {
      expect(
          Validators.openingBalance('1500.50', allowNegative: false), isNull);
      expect(Validators.openingBalance('1500.505', allowNegative: false),
          isNotNull);
      expect(Validators.openingBalance('abc', allowNegative: false), isNotNull);
    });
    test('negative only when allowed', () {
      expect(Validators.openingBalance('-5', allowNegative: false), isNotNull);
      expect(Validators.openingBalance('-5', allowNegative: true), isNull);
    });
  });
}
