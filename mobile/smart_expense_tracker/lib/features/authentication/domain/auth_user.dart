class AuthUser {
  const AuthUser({
    required this.id,
    required this.fullName,
    required this.email,
    required this.emailVerified,
  });

  final String id;
  final String fullName;
  final String email;
  final bool emailVerified;

  factory AuthUser.fromJson(Map<String, dynamic> json) => AuthUser(
        id: json['id'].toString(),
        fullName: json['fullName'] as String,
        email: json['email'] as String,
        emailVerified: json['emailVerified'] as bool? ?? false,
      );
}
