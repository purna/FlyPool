import 'package:flutter/material.dart';

import 'model.dart';
import 'store.dart';
import 'mobile_ui.dart';

class AccountPage extends StatefulWidget {
  final Store store;
  final MobileSettings settings;
  final ValueChanged<MobileSettings> onSettingsChanged;
  final VoidCallback onAccountChanged;
  const AccountPage({
    super.key,
    required this.store,
    required this.settings,
    required this.onSettingsChanged,
    required this.onAccountChanged,
  });
  @override
  State<AccountPage> createState() => _AccountPageState();
}

class _AccountPageState extends State<AccountPage> {
  final email = TextEditingController(),
      password = TextEditingController(),
      name = TextEditingController();
  Json? account;
  String message = '';
  bool busy = false,
      error = false,
      loading = true,
      registering = false,
      visible = false;
  bool get preview => widget.store.mode == 'Local preview';
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    email.dispose();
    password.dispose();
    name.dispose();
    super.dispose();
  }

  Future<void> load() async {
    try {
      final a = await widget.store.account();
      if (mounted) {
        setState(() {
          account = a;
          name.text = a['displayName']?.toString() ?? '';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          message = e.toString();
          error = true;
        });
      }
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  bool validEmail() =>
      RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(email.text.trim());
  Future<void> act(
    Future<void> Function() action, {
    String? success,
    bool reload = true,
  }) async {
    if (busy) return;
    FocusManager.instance.primaryFocus?.unfocus();
    setState(() {
      busy = true;
      message = '';
      error = false;
    });
    try {
      await action();
      if (reload) await load();
      if (mounted && success != null) setState(() => message = success);
    } catch (e) {
      if (mounted) {
        setState(() {
          message = e.toString();
          error = true;
        });
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  void auth() => act(() async {
    if (!validEmail() || password.text.isEmpty) {
      throw Exception('Enter your email and password.');
    }
    if (registering && password.text.length < 8) {
      throw Exception('Use at least 8 characters for your password.');
    }
    if (registering) {
      await widget.store.createAccount(email.text.trim(), password.text);
    } else {
      await widget.store.signIn(email.text.trim(), password.text);
    }
    password.clear();
    if (mounted) widget.onAccountChanged();
  });
  void reset() => act(
    () async {
      if (!validEmail()) throw Exception('Enter your account email first.');
      await widget.store.resetPassword(email.text.trim());
    },
    success:
        'If an account exists for this email, check your inbox for reset instructions.',
    reload: false,
  );

  Widget appearance() {
    final s = widget.settings;
    return MobileSection(
      title: 'Appearance & accessibility',
      icon: Icons.accessibility_new,
      description: 'Preferences are saved on this device.',
      children: [
        DropdownButtonFormField<ThemeMode>(
          key: ValueKey(s.theme),
          initialValue: s.theme,
          decoration: const InputDecoration(
            labelText: 'Theme',
            prefixIcon: Icon(Icons.dark_mode_outlined),
          ),
          items: const [
            DropdownMenuItem(
              value: ThemeMode.system,
              child: Text('Follow system'),
            ),
            DropdownMenuItem(value: ThemeMode.light, child: Text('Light')),
            DropdownMenuItem(value: ThemeMode.dark, child: Text('Dark')),
          ],
          onChanged: (value) {
            if (value != null) {
              widget.onSettingsChanged(s.copyWith(theme: value));
            }
          },
        ),
        const SizedBox(height: 14),
        DropdownButtonFormField<double>(
          key: ValueKey(s.textScale),
          initialValue: s.textScale,
          decoration: const InputDecoration(
            labelText: 'Text size',
            prefixIcon: Icon(Icons.format_size),
          ),
          items: const [
            DropdownMenuItem(value: 1.0, child: Text('System default')),
            DropdownMenuItem(value: 1.15, child: Text('Large')),
            DropdownMenuItem(value: 1.3, child: Text('Extra large')),
          ],
          onChanged: (value) {
            if (value != null) {
              widget.onSettingsChanged(s.copyWith(textScale: value));
            }
          },
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Higher contrast'),
          value: s.contrast,
          onChanged: (v) => widget.onSettingsChanged(s.copyWith(contrast: v)),
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Reduce motion'),
          subtitle: const Text('Limit interface animations'),
          value: s.reducedMotion,
          onChanged: (v) =>
              widget.onSettingsChanged(s.copyWith(reducedMotion: v)),
        ),
        OutlinedButton(
          onPressed: () => widget.onSettingsChanged(const MobileSettings()),
          child: const Text('Reset appearance'),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final a = account;
    final c = Theme.of(context).colorScheme;
    final signedIn = a?['email'] != null && !preview;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'Your account',
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 14),
        MobileSection(
          title: signedIn ? 'Profile' : 'Account access',
          icon: Icons.person_outline,
          children: [
            if (preview) ...[
              const MobileNotice(
                'Local preview is not connected to Firebase. Sign-in, account creation, profile editing and password reset need a connected account service.',
              ),
              const SizedBox(height: 12),
            ],
            if (loading)
              const LinearProgressIndicator()
            else if (!preview && a == null)
              OutlinedButton(
                onPressed: load,
                child: const Text('Retry account connection'),
              )
            else if (!signedIn) ...[
              SegmentedButton<bool>(
                segments: const [
                  ButtonSegment(value: false, label: Text('Sign in')),
                  ButtonSegment(value: true, label: Text('Register')),
                ],
                selected: {registering},
                onSelectionChanged: busy
                    ? null
                    : (v) => setState(() {
                        registering = v.first;
                        message = '';
                      }),
              ),
              const SizedBox(height: 14),
              AutofillGroup(
                child: Column(
                  children: [
                    TextField(
                      controller: email,
                      enabled: !busy && !preview,
                      keyboardType: TextInputType.emailAddress,
                      autofillHints: const [AutofillHints.email],
                      textInputAction: TextInputAction.next,
                      decoration: const InputDecoration(
                        labelText: 'Email',
                        prefixIcon: Icon(Icons.mail_outline),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: password,
                      enabled: !busy && !preview,
                      obscureText: !visible,
                      autofillHints: [
                        registering
                            ? AutofillHints.newPassword
                            : AutofillHints.password,
                      ],
                      decoration: InputDecoration(
                        labelText: 'Password',
                        prefixIcon: const Icon(Icons.lock_outline),
                        suffixIcon: IconButton(
                          tooltip: visible ? 'Hide password' : 'Show password',
                          onPressed: () => setState(() => visible = !visible),
                          icon: Icon(
                            visible ? Icons.visibility_off : Icons.visibility,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: busy || preview ? null : auth,
                child: Text(registering ? 'Create account' : 'Sign in'),
              ),
              TextButton(
                onPressed: busy || preview ? null : reset,
                child: const Text('Forgot password?'),
              ),
              Text(
                registering
                    ? 'Creating an account keeps your guest interests.'
                    : 'Sign in to manage your interests across devices.',
                style: TextStyle(color: c.onSurfaceVariant),
              ),
            ] else ...[
              Row(
                children: [
                  CircleAvatar(
                    radius: 25,
                    child: Icon(Icons.person, color: c.primary),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          a?['displayName']?.toString().isNotEmpty == true
                              ? a!['displayName'].toString()
                              : 'FlyPool member',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 17,
                          ),
                        ),
                        Text(
                          a!['email'].toString(),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              MobileNotice(
                a['emailVerified'] == true
                    ? 'Email verified'
                    : 'Your email is not yet verified.',
              ),
              const SizedBox(height: 12),
              if (a['emailVerified'] != true) ...[
                FilledButton(
                  onPressed: busy
                      ? null
                      : () => act(
                          widget.store.resendEmail,
                          success: 'Check your inbox, then refresh status.',
                        ),
                  child: const Text('Send verification email'),
                ),
                const SizedBox(height: 8),
                OutlinedButton(
                  onPressed: busy ? null : load,
                  child: const Text('Refresh verification'),
                ),
                const SizedBox(height: 14),
              ],
              TextField(
                controller: name,
                enabled: !busy,
                maxLength: 80,
                decoration: const InputDecoration(
                  labelText: 'Display name',
                  prefixIcon: Icon(Icons.edit_outlined),
                ),
              ),
              FilledButton(
                onPressed: busy
                    ? null
                    : () => act(
                        () => widget.store.updateProfile(name.text.trim()),
                        success: 'Profile saved.',
                      ),
                child: const Text('Save profile'),
              ),
              TextButton(
                onPressed: busy
                    ? null
                    : () => act(
                        () => widget.store.resetPassword(a['email'].toString()),
                        success: 'Check your email for reset instructions.',
                        reload: false,
                      ),
                child: const Text('Send password reset email'),
              ),
              OutlinedButton(
                onPressed: busy
                    ? null
                    : () => act(() async {
                        await widget.store.logout();
                        if (mounted) widget.onAccountChanged();
                      }),
                child: const Text('Sign out'),
              ),
            ],
            if (busy) const LinearProgressIndicator(),
            if (message.isNotEmpty) ...[
              const SizedBox(height: 10),
              MobileNotice(message, error: error),
            ],
          ],
        ),
        appearance(),
        const MobileNotice(
          'No payments, passport or driving licence are required to express interest.',
        ),
      ],
    );
  }
}
