import 'package:flutter/material.dart';

import 'model.dart';
import 'store.dart';

class AccountPage extends StatefulWidget {
  final Store store;
  const AccountPage({super.key, required this.store});
  @override
  State<AccountPage> createState() => _AccountPageState();
}

class _AccountPageState extends State<AccountPage> {
  final email = TextEditingController(), password = TextEditingController();
  Json? account;
  String message = '';
  bool busy = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    email.dispose();
    password.dispose();
    super.dispose();
  }

  Future<void> load() async {
    try {
      final a = await widget.store.account();
      if (mounted) setState(() => account = a);
    } catch (e) {
      if (mounted) setState(() => message = e.toString());
    }
  }

  Future<void> act(Future<void> Function() action) async {
    if (busy) return;
    setState(() {
      busy = true;
      message = '';
    });
    try {
      await action();
      await load();
    } catch (e) {
      if (mounted) setState(() => message = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final a = account;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Your account',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 24),
            ),
            const SizedBox(height: 10),
            const Text(
              'Optional account for managing your interests across devices. No passport or driving licence is requested in this phase.',
            ),
            const SizedBox(height: 14),
            if (widget.store.mode == 'Local preview')
              const Text('Account not connected in local preview.')
            else if (a == null)
              const CircularProgressIndicator()
            else if (a['email'] == null) ...[
              const Text(
                'Creating an account preserves guest interests. Signing in switches to an existing account.',
              ),
              const SizedBox(height: 10),
              TextField(
                controller: email,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(labelText: 'Email'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: password,
                obscureText: true,
                decoration: const InputDecoration(
                  labelText: 'Password (8+ characters)',
                ),
              ),
              const SizedBox(height: 10),
              FilledButton(
                onPressed: busy
                    ? null
                    : () => act(() async {
                          await widget.store.createAccount(
                            email.text.trim(),
                            password.text,
                          );
                          password.clear();
                        }),
                child: const Text('Create account'),
              ),
              OutlinedButton(
                onPressed: busy
                    ? null
                    : () => act(() async {
                          await widget.store.signIn(
                            email.text.trim(),
                            password.text,
                          );
                          password.clear();
                        }),
                child: const Text('Sign in'),
              ),
            ] else ...[
              Text(
                a['email'] as String,
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
              Text(
                a['emailVerified'] == true
                    ? 'Email verified'
                    : 'Email verification required',
              ),
              const SizedBox(height: 10),
              if (a['emailVerified'] != true)
                FilledButton(
                  onPressed: busy
                      ? null
                      : () => act(() async {
                            await widget.store.resendEmail();
                            if (mounted) {
                              setState(
                                () => message =
                                    'Check your email, then refresh status.',
                              );
                            }
                          }),
                  child: const Text('Send verification email'),
                ),
              OutlinedButton(
                onPressed: busy ? null : load,
                child: const Text('Refresh status'),
              ),
              TextButton(
                onPressed: busy ? null : () => act(widget.store.logout),
                child: const Text('Sign out'),
              ),
            ],
            if (message.isNotEmpty) Text(message),
            const SizedBox(height: 12),
            const Text(
              'Participation is only an expression of interest. No payments or ID documents are needed.',
            ),
          ],
        ),
      ),
    );
  }
}
