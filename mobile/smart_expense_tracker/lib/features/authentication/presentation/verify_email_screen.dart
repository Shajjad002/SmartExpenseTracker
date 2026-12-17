import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/errors/app_exception.dart';
import '../../../shared/widgets/auth_widgets.dart';
import 'auth_controller.dart';

class VerifyEmailScreen extends ConsumerStatefulWidget {
  const VerifyEmailScreen({super.key, this.initialToken});
  final String? initialToken;
  @override
  ConsumerState<VerifyEmailScreen> createState() => _VerifyEmailScreenState();
}

class _VerifyEmailScreenState extends ConsumerState<VerifyEmailScreen> {
  late final _token = TextEditingController(text: widget.initialToken ?? '');
  late final _email = TextEditingController(
      text: ref.read(authControllerProvider).user?.email ?? '');
  bool _busy = false;
  bool _sent = false;
  bool _verified = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    if (widget.initialToken?.isNotEmpty == true) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _verify());
    }
  }

  @override
  void dispose() {
    _token.dispose();
    _email.dispose();
    super.dispose();
  }

  Future<void> _verify() async {
    if (_token.text.trim().isEmpty) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref
          .read(authControllerProvider.notifier)
          .verifyEmail(_token.text.trim());
      if (mounted) setState(() => _verified = true);
    } on AppException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _resend() async {
    if (_email.text.trim().isEmpty) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref
          .read(authControllerProvider.notifier)
          .resendVerification(_email.text.trim());
      if (mounted) setState(() => _sent = true);
    } on AppException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => AuthScaffold(
        showBack: true,
        title: _verified ? 'Email verified' : 'Verify your email',
        subtitle: _verified
            ? 'Your email address is verified.'
            : _sent
                ? 'If the account needs verification, a new link has been sent.'
                : 'Open the link from your email, or request a fresh one.',
        child:
            Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (_error != null) ErrorBanner(_error!),
          if (!_verified && !_sent) ...[
            TextField(
                controller: _token,
                decoration:
                    const InputDecoration(labelText: 'Verification code')),
            const SizedBox(height: 16),
            BusyButton(label: 'Verify email', busy: _busy, onPressed: _verify),
            const SizedBox(height: 16),
            TextField(
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(labelText: 'Email address')),
            const SizedBox(height: 12),
            OutlinedButton(
                onPressed: _busy ? null : _resend,
                child: const Text('Resend verification link')),
          ],
          if (_verified)
            FilledButton(
                onPressed: () => context.go('/home'),
                child: const Text('Continue')),
        ]),
      );
}
