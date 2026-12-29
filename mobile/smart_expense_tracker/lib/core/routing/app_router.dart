import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/accounts/presentation/account_form_screen.dart';
import '../../features/accounts/presentation/accounts_screen.dart';
import '../../features/authentication/presentation/auth_controller.dart';
import '../../features/categories/domain/category.dart';
import '../../features/categories/presentation/categories_screen.dart';
import '../../features/categories/presentation/category_form_screen.dart';
import '../../features/authentication/presentation/forgot_password_screen.dart';
import '../../features/authentication/presentation/login_screen.dart';
import '../../features/authentication/presentation/onboarding_screen.dart';
import '../../features/authentication/presentation/register_screen.dart';
import '../../features/authentication/presentation/reset_password_screen.dart';
import '../../features/authentication/presentation/verify_email_screen.dart';
import '../../features/authentication/presentation/splash_screen.dart';
import '../../features/dashboard/presentation/dashboard_screen.dart';
import '../../features/reports/presentation/analytics_screen.dart';
import '../../features/reports/presentation/reports_screen.dart';
import '../../features/savings_goals/presentation/goals_screen.dart';
import '../../features/transactions/presentation/transactions_screen.dart';
import '../../features/transactions/presentation/transaction_form_screen.dart';
import '../../features/transactions/domain/transaction.dart';
import '../../features/profile/presentation/profile_screen.dart';
import '../../shared/widgets/main_shell.dart';

const _publicRoutes = {
  '/onboarding',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email'
};

final routerProvider = Provider<GoRouter>((ref) {
  // Re-evaluate redirects whenever auth state changes.
  final refresh = ValueNotifier<int>(0);
  ref.listen<AuthState>(authControllerProvider, (_, __) => refresh.value++);
  ref.onDispose(refresh.dispose);

  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: refresh,
    redirect: (context, state) {
      final auth = ref.read(authControllerProvider);
      final location = state.matchedLocation;

      switch (auth.status) {
        case AuthStatus.unknown:
          return location == '/splash' ? null : '/splash';
        case AuthStatus.unauthenticated:
          if (location == '/splash') {
            return auth.onboardingSeen ? '/login' : '/onboarding';
          }
          return _publicRoutes.contains(location) ? null : '/login';
        case AuthStatus.authenticated:
          return (location == '/splash' ||
                  (_publicRoutes.contains(location) &&
                      location != '/verify-email'))
              ? '/home'
              : null;
      }
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, __) => const SplashScreen()),
      GoRoute(
          path: '/onboarding', builder: (_, __) => const OnboardingScreen()),
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/register', builder: (_, __) => const RegisterScreen()),
      GoRoute(
          path: '/forgot-password',
          builder: (_, __) => const ForgotPasswordScreen()),
      GoRoute(
          path: '/verify-email',
          builder: (_, state) => VerifyEmailScreen(
              initialToken: state.uri.queryParameters['token'])),
      GoRoute(
        path: '/reset-password',
        builder: (_, state) => ResetPasswordScreen(
            initialToken: state.uri.queryParameters['token']),
      ),
      // Full-screen management routes (outside the bottom-bar shell). Still behind the auth redirect.
      GoRoute(path: '/reports', builder: (_, __) => const ReportsScreen()),
      GoRoute(path: '/goals', builder: (_, __) => const GoalsScreen()),
      GoRoute(
          path: '/accounts/new', builder: (_, __) => const AccountFormScreen()),
      GoRoute(
        path: '/accounts/:id/edit',
        builder: (_, state) =>
            AccountFormScreen(accountId: state.pathParameters['id']),
      ),
      GoRoute(
          path: '/categories', builder: (_, __) => const CategoriesScreen()),
      GoRoute(
          path: '/transactions/new',
          builder: (_, state) => TransactionFormScreen(
                initialType: switch (state.uri.queryParameters['type']) {
                  'Transfer' => TransactionType.transfer,
                  'Income' => TransactionType.income,
                  _ => TransactionType.expense,
                },
              )),
      GoRoute(
          path: '/transactions/:id/edit',
          builder: (_, state) => TransactionFormScreen(
              transaction: state.extra as FinancialTransaction)),
      GoRoute(
        path: '/categories/new',
        builder: (_, state) => CategoryFormScreen(
          initialType: state.uri.queryParameters['type'] == 'Income'
              ? CategoryType.income
              : CategoryType.expense,
        ),
      ),
      GoRoute(
        path: '/categories/:id/edit',
        builder: (_, state) =>
            CategoryFormScreen(categoryId: state.pathParameters['id']),
      ),
      StatefulShellRoute.indexedStack(
        builder: (_, __, shell) => MainShell(shell: shell),
        branches: [
          StatefulShellBranch(routes: [
            GoRoute(path: '/home', builder: (_, __) => const DashboardScreen()),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: '/analytics',
              builder: (_, __) => const AnalyticsScreen(),
              routes: [
                GoRoute(
                    path: 'transactions',
                    builder: (_, __) => const TransactionsScreen())
              ],
            ),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
                path: '/accounts', builder: (_, __) => const AccountsScreen()),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
                path: '/settings', builder: (_, __) => const ProfileScreen()),
          ]),
        ],
      ),
    ],
  );
});
