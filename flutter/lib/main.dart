import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'model.dart';
import 'store.dart';
import 'owner.dart';
import 'account.dart';
import 'network_painter.dart' show NetworkPainter;
import 'airport_directory.dart';
import 'mobile_ui.dart';

const ink = Color(0xff14333a),
    green = Color(0xff08785c),
    mint = Color(0xffd3f3dd);
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const FlyPoolStartup());
}

class FlyPoolStartup extends StatefulWidget {
  const FlyPoolStartup({super.key});
  @override
  State<FlyPoolStartup> createState() => _FlyPoolStartupState();
}

class _FlyPoolStartupState extends State<FlyPoolStartup> {
  Catalog? catalog;
  Store? store;
  String? error;
  bool loading = true;
  @override
  void initState() {
    super.initState();
    connect();
  }

  Future<void> connect() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final c = await Catalog.load();
      catalog = c;
      final configured = const String.fromEnvironment(
        'FIREBASE_PROJECT_ID',
      ).isNotEmpty;
      final next = configured ? await FirebaseStore.connect() : DemoStore();
      if (mounted) setState(() => store = next);
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (catalog != null && store != null) {
      return SkyPool(catalog: catalog!, store: store!);
    }
    return MaterialApp(
      title: 'FlyPool',
      debugShowCheckedModeBanner: false,
      home: Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text(
                    'FlyPool',
                    style: TextStyle(fontSize: 32, fontWeight: FontWeight.bold),
                  ),
                  if (loading)
                    const Padding(
                      padding: EdgeInsets.all(20),
                      child: CircularProgressIndicator(),
                    )
                  else ...[
                    const Text(
                      'Unable to start with the configured connection.',
                      textAlign: TextAlign.center,
                    ),
                    if (error != null)
                      Text(error!, textAlign: TextAlign.center),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: connect,
                      child: const Text('Retry'),
                    ),
                    if (catalog != null)
                      OutlinedButton(
                        onPressed: () => setState(() => store = DemoStore()),
                        child: const Text('Open local preview (not submitted)'),
                      ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class SkyPool extends StatefulWidget {
  final Catalog catalog;
  final Store store;
  const SkyPool({super.key, required this.catalog, required this.store});
  @override
  State<SkyPool> createState() => _SkyPoolState();
}

class _SkyPoolState extends State<SkyPool> {
  MobileSettings settings = const MobileSettings();
  bool changed = false;
  @override
  void initState() {
    super.initState();
    restore();
  }

  Future<void> restore() async {
    try {
      final p = await SharedPreferences.getInstance();
      if (!mounted || changed) return;
      final theme = p.getString('flypool.theme');
      final scale = p.getDouble('flypool.textScale') ?? 1;
      setState(
        () => settings = MobileSettings(
          theme: ThemeMode.values.firstWhere(
            (v) => v.name == theme,
            orElse: () => ThemeMode.system,
          ),
          textScale: scale.clamp(1.0, 1.3).toDouble(),
          contrast: p.getBool('flypool.contrast') ?? false,
          reducedMotion: p.getBool('flypool.reducedMotion') ?? false,
        ),
      );
    } catch (_) {
      /* System defaults remain available. */
    }
  }

  Future<void> update(MobileSettings value) async {
    changed = true;
    setState(() => settings = value);
    try {
      final p = await SharedPreferences.getInstance();
      await p.setString('flypool.theme', value.theme.name);
      await p.setDouble('flypool.textScale', value.textScale);
      await p.setBool('flypool.contrast', value.contrast);
      await p.setBool('flypool.reducedMotion', value.reducedMotion);
    } catch (_) {
      /* Current session settings still work. */
    }
  }

  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    title: 'FlyPool',
    theme: flyPoolTheme(Brightness.light, contrast: settings.contrast),
    darkTheme: flyPoolTheme(Brightness.dark, contrast: settings.contrast),
    themeMode: settings.theme,
    themeAnimationDuration: settings.reducedMotion
        ? Duration.zero
        : const Duration(milliseconds: 180),
    builder: (context, child) {
      final media = MediaQuery.of(context);
      return MediaQuery(
        data: media.copyWith(
          textScaler: TextScaler.linear(
            media.textScaler.scale(1) * settings.textScale,
          ),
          disableAnimations: media.disableAnimations || settings.reducedMotion,
        ),
        child: child!,
      );
    },
    home: LaunchHome(
      catalog: widget.catalog,
      store: widget.store,
      settings: settings,
      onSettingsChanged: update,
    ),
  );
}

class LaunchHome extends StatefulWidget {
  final Catalog catalog;
  final Store store;
  final MobileSettings settings;
  final ValueChanged<MobileSettings> onSettingsChanged;
  const LaunchHome({
    super.key,
    required this.catalog,
    required this.store,
    required this.settings,
    required this.onSettingsChanged,
  });
  @override
  State<LaunchHome> createState() => _LaunchHomeState();
}

class _LaunchHomeState extends State<LaunchHome> {
  int tab = 0, people = 1;
  final outWindows = <int>{}, backWindows = <int>{};
  // Keep the old live backend safe until the matching functions are deployed.
  bool get multipleWindows =>
      widget.store.mode == 'Local preview' ||
      const bool.fromEnvironment('FLYPOOL_MULTI_WINDOWS');
  Json windowPayload(Set<int> selected) => {
    'slot': selected.length == 1 ? selected.first : null,
    if (selected.length > 1) 'slots': selected.toList()..sort(),
  };
  bool returning = true,
      consent = false,
      busy = false,
      loadingInterests = false;
  String message = '', key = '', interestError = '';
  late Set<String> origins = {
    cat.airports.any((a) => a['id'] == 'ESH')
        ? 'ESH'
        : cat.airports.first['id'] as String,
  };
  late Set<String> destinations = {
    cat.airports.any((a) => a['id'] == 'NQY')
        ? 'NQY'
        : cat.airports.firstWhere((a) => !origins.contains(a['id']))['id']
              as String,
  };
  DateTime out = DateTime.now().add(const Duration(days: 1)),
      back = DateTime.now().add(const Duration(days: 3));
  final email = TextEditingController();
  final formScroll = ScrollController();
  final visited = <int>{0};
  List<Json> interests = [];
  int interestEpoch = 0, accountEpoch = 0;
  void accountChanged() {
    setState(() {
      interestEpoch++;
      accountEpoch++;
      interests = [];
      interestError = '';
      loadingInterests = false;
      visited.remove(1);
      visited.remove(2);
      email.clear();
      consent = false;
      key = '';
      message = '';
    });
    if (tab == 1 || tab == 2) showTab(tab);
  }

  Catalog get cat => widget.catalog;
  @override
  void dispose() {
    email.dispose();
    formScroll.dispose();
    super.dispose();
  }

  void change(VoidCallback action) => setState(() {
    action();
    key = '';
    message = '';
  });
  Future<void> showTab(int n) async {
    FocusManager.instance.primaryFocus?.unfocus();
    setState(() {
      tab = n;
      visited.add(n);
    });
    if (n == 1) await loadInterests();
  }

  Future<void> loadInterests() async {
    final epoch = ++interestEpoch;
    setState(() {
      loadingInterests = true;
      interestError = '';
    });
    try {
      final r = await widget.store.interests();
      if (mounted && epoch == interestEpoch) setState(() => interests = r);
    } catch (e) {
      if (mounted && epoch == interestEpoch) {
        setState(() => interestError = e.toString());
      }
    } finally {
      if (mounted && epoch == interestEpoch) {
        setState(() => loadingInterests = false);
      }
    }
  }

  Future<void> select(bool departure) async {
    final selected = await selectAirports(
      context,
      cat,
      departure ? origins : destinations,
      title: departure ? 'Departure airports' : 'Destination airports',
      excluded: departure ? destinations : origins,
    );
    if (selected != null && mounted) {
      change(() {
        if (departure) {
          origins = selected;
        } else {
          destinations = selected;
        }
      });
    }
  }

  Future<void> pick(bool inbound) async {
    final d = await showDatePicker(
      context: context,
      initialDate: inbound ? back : out,
      firstDate: inbound
          ? DateUtils.dateOnly(out)
          : DateUtils.dateOnly(DateTime.now()),
      lastDate: DateUtils.dateOnly(
        DateTime.now().add(const Duration(days: 730)),
      ),
    );
    if (d != null && mounted) {
      change(() {
        if (inbound) {
          back = d;
        } else {
          out = d;
          if (back.isBefore(out)) back = out;
        }
      });
    }
  }

  Future<void> submit() async {
    if (busy) return;
    FocusManager.instance.primaryFocus?.unfocus();
    setState(() {
      busy = true;
      message = '';
    });
    try {
      if (!consent ||
          !RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(email.text.trim())) {
        throw Exception(
          'Enter your contact email and permission to contact you.',
        );
      }
      final outward = <Json>[
        for (final from in origins)
          for (final to in destinations)
            {
              'from': from,
              'to': to,
              'date': dateText(out),
              ...windowPayload(outWindows),
            },
      ];
      final inbound = returning
          ? <Json>[
              for (final l in outward)
                {
                  'from': l['to'],
                  'to': l['from'],
                  'date': dateText(back),
                  ...windowPayload(backWindows),
                },
            ]
          : null;
      validateInterestOptions(outward, inbound, people);
      if (key.isEmpty) key = requestKey();
      await widget.store.registerInterest(
        outward,
        inbound,
        people,
        key,
        email.text.trim(),
        consent,
      );
      if (!mounted) return;
      key = '';
      await showTab(1);
    } catch (e) {
      if (mounted) setState(() => message = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget airportField(bool departure) {
    final selection = departure ? origins : destinations;
    final c = Theme.of(context).colorScheme;
    return Material(
      color: c.surfaceContainerLow,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: c.outlineVariant),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: busy ? null : () => select(departure),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              CircleAvatar(
                backgroundColor: c.secondaryContainer,
                foregroundColor: c.onSecondaryContainer,
                child: Icon(
                  departure ? Icons.flight_takeoff : Icons.flight_land,
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      departure ? 'From' : 'To',
                      style: TextStyle(color: c.onSurfaceVariant, fontSize: 12),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      selection.map(cat.city).join(', '),
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 16,
                      ),
                    ),
                    Text(
                      selection.length == 1
                          ? 'Tap to add alternatives'
                          : '${selection.length} airports selected',
                      style: TextStyle(color: c.onSurfaceVariant, fontSize: 12),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right),
            ],
          ),
        ),
      ),
    );
  }

  Widget tripDate(bool inbound) {
    final l = MaterialLocalizations.of(context);
    final value = inbound ? back : out;
    final selected = inbound ? backWindows : outWindows;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          inbound ? 'Return' : 'Departure',
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        OutlinedButton.icon(
          onPressed: busy ? null : () => pick(inbound),
          icon: const Icon(Icons.calendar_month_outlined),
          label: Text(l.formatFullDate(value)),
        ),
        const SizedBox(height: 8),
        Text(
          multipleWindows
              ? 'Choose one or more time windows'
              : 'Choose a time window',
        ),
        Wrap(
          spacing: 8,
          runSpacing: 4,
          children: [
            for (final i in [4, 0, 1, 2, 3])
              FilterChip(
                label: Text(i == 4 ? 'Any time' : cat.slots[i]),
                selected: i == 4 ? selected.isEmpty : selected.contains(i),
                onSelected: busy
                    ? null
                    : (v) => change(() {
                        if (i == 4) {
                          selected.clear();
                        } else if (!multipleWindows) {
                          selected.clear();
                          if (v) selected.add(i);
                        } else if (v) {
                          selected.add(i);
                        } else {
                          selected.remove(i);
                        }
                      }),
              ),
          ],
        ),
      ],
    );
  }

  Widget search() {
    final c = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xff14333a), Color(0xff086a56)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(22),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.travel_explore, color: mint, size: 26),
              const SizedBox(height: 10),
              const Text(
                'Fly local. Fly together.',
                style: TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w900,
                  fontSize: 29,
                  height: 1.12,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Tell us where you want to go and help shape new regional routes.',
                style: TextStyle(color: Colors.white, fontSize: 15),
              ),
              const SizedBox(height: 12),
              TextButton.icon(
                onPressed: busy ? null : () => showTab(3),
                style: TextButton.styleFrom(foregroundColor: mint),
                icon: const Icon(Icons.map_outlined),
                label: const Text('Explore airports'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        MobileSection(
          title: 'Your journey',
          icon: Icons.flight,
          children: [
            SegmentedButton<bool>(
              segments: const [
                ButtonSegment(value: true, label: Text('Return')),
                ButtonSegment(value: false, label: Text('One way')),
              ],
              selected: {returning},
              onSelectionChanged: busy
                  ? null
                  : (v) => change(() => returning = v.first),
            ),
            const SizedBox(height: 14),
            airportField(true),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton.icon(
                onPressed: busy
                    ? null
                    : () => change(() {
                        final temp = origins;
                        origins = destinations;
                        destinations = temp;
                      }),
                icon: const Icon(Icons.swap_vert),
                label: const Text('Swap airports'),
              ),
            ),
            airportField(false),
            const SizedBox(height: 14),
            Text(
              '${origins.length * destinations.length} route option${origins.length * destinations.length == 1 ? '' : 's'} · one interest request',
              style: TextStyle(color: c.onSurfaceVariant),
            ),
            if (origins.length == 1 && destinations.length == 1)
              ExpansionTile(
                tilePadding: EdgeInsets.zero,
                title: const Text('View route map'),
                leading: const Icon(Icons.map_outlined),
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: SizedBox(
                      height: 185,
                      width: double.infinity,
                      child: CustomPaint(
                        painter: NetworkPainter(
                          cat,
                          origins.first,
                          destinations.first,
                        ),
                      ),
                    ),
                  ),
                  const Padding(
                    padding: EdgeInsets.all(8),
                    child: Text('Reference map · not for navigation'),
                  ),
                ],
              ),
          ],
        ),
        MobileSection(
          title: 'When are you travelling?',
          icon: Icons.calendar_month_outlined,
          children: [
            tripDate(false),
            if (returning) ...[
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 12),
                child: Divider(),
              ),
              tripDate(true),
            ],
            const Divider(height: 28),
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Passengers',
                        style: TextStyle(fontWeight: FontWeight.w700),
                      ),
                      Text(
                        people == 1 ? '1 traveller' : '$people travellers',
                        style: TextStyle(color: c.onSurfaceVariant),
                      ),
                    ],
                  ),
                ),
                IconButton.filledTonal(
                  tooltip: 'Remove passenger',
                  onPressed: busy || people == 1
                      ? null
                      : () => change(() => people--),
                  icon: const Icon(Icons.remove),
                ),
                SizedBox(
                  width: 34,
                  child: Text(
                    '$people',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 18,
                    ),
                  ),
                ),
                IconButton.filledTonal(
                  tooltip: 'Add passenger',
                  onPressed: busy || people == 12
                      ? null
                      : () => change(() => people++),
                  icon: const Icon(Icons.add),
                ),
              ],
            ),
          ],
        ),
        MobileSection(
          title: 'Stay in the loop',
          icon: Icons.mail_outline,
          description:
              'We will only contact you about this journey if you agree.',
          children: [
            TextField(
              controller: email,
              enabled: !busy,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              textInputAction: TextInputAction.done,
              decoration: const InputDecoration(
                labelText: 'Contact email',
                prefixIcon: Icon(Icons.alternate_email),
              ),
              onChanged: (_) {
                key = '';
              },
            ),
            const SizedBox(height: 8),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              value: consent,
              onChanged: busy
                  ? null
                  : (v) => change(() => consent = v ?? false),
              title: const Text(
                'FlyPool may contact me about this requested journey.',
              ),
            ),
            if (message.isNotEmpty) ...[
              MobileNotice(message, error: true),
              const SizedBox(height: 12),
            ],
            FilledButton.icon(
              onPressed: busy ? null : submit,
              icon: busy
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.arrow_forward),
              label: Text(busy ? 'Registering…' : 'Register travel interest'),
            ),
            const SizedBox(height: 12),
            const MobileNotice(
              'This is an expression of interest, not a flight booking. No payment or seat reservation.',
            ),
          ],
        ),
      ],
    );
  }

  Future<void> withdraw(Json i) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Withdraw travel interest?'),
        content: const Text(
          'This journey will no longer be included in your interests.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Keep'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Withdraw'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    try {
      await widget.store.withdrawInterest(i['id'] as String);
      if (mounted) await loadInterests();
    } catch (e) {
      if (mounted) setState(() => interestError = e.toString());
    }
  }

  Widget myInterests() => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Row(
        children: [
          Expanded(
            child: Text(
              'My travel interests',
              style: Theme.of(
                context,
              ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
            ),
          ),
          IconButton(
            tooltip: 'Refresh interests',
            onPressed: loadingInterests ? null : loadInterests,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      const SizedBox(height: 6),
      const Text('Track your requests and withdraw them if your plans change.'),
      const SizedBox(height: 16),
      if (loadingInterests) const LinearProgressIndicator(),
      if (interestError.isNotEmpty) MobileNotice(interestError, error: true),
      if (!loadingInterests && interests.isEmpty && interestError.isEmpty)
        MobileSection(
          title: 'No interests yet',
          icon: Icons.flight_takeoff,
          description:
              'Register a route to help us understand demand for regional flights.',
          children: [
            FilledButton(
              onPressed: () => showTab(0),
              child: const Text('Plan a journey'),
            ),
          ],
        ),
      for (final i in interests)
        MobileSection(
          title: interestLegs(i['outbound']).length > 1
              ? '${interestLegs(i['outbound']).length} route options'
              : interestRoute(cat, i['outbound']),
          icon: Icons.flight_takeoff,
          children: [
            if (interestLegs(i['outbound']).length > 1)
              Text(interestRoute(cat, i['outbound'])),
            Text(
              '${interestDates(i['outbound'])} · ${i['passengers']} passenger(s)',
            ),
            Text(interestTimeLabels(cat, i['outbound'])),
            if (i['inbound'] != null) ...[
              Text('Return: ${interestDates(i['inbound'])}'),
              Text(interestTimeLabels(cat, i['inbound'])),
            ],
            const SizedBox(height: 10),
            MobileNotice(
              widget.store.mode == 'Local preview'
                  ? 'Saved in local memory only.'
                  : 'Interest registered. No seat or payment.',
            ),
            TextButton(
              onPressed: () => withdraw(i),
              child: const Text('Withdraw interest'),
            ),
          ],
        ),
    ],
  );

  Widget page(int n) {
    if (!visited.contains(n)) return const SizedBox.shrink();
    return SingleChildScrollView(
      key: PageStorageKey('flypool-tab-$n'),
      controller: n == 0 ? formScroll : null,
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 640),
          child: switch (n) {
            0 => search(),
            1 => myInterests(),
            2 => OwnerPage(
              key: ValueKey(accountEpoch),
              catalog: cat,
              store: widget.store,
            ),
            3 => AirportDirectory(
              catalog: cat,
              onUse: (id, departure) {
                change(() {
                  final other = departure ? destinations : origins;
                  if (other.contains(id)) {
                    final alternate = (departure ? origins : destinations)
                        .firstWhere(
                          (value) => value != id,
                          orElse: () =>
                              cat.airports.firstWhere(
                                    (a) => a['id'] != id,
                                  )['id']
                                  as String,
                        );
                    other.remove(id);
                    if (other.isEmpty) other.add(alternate);
                  }
                  if (departure) {
                    origins = {id};
                  } else {
                    destinations = {id};
                  }
                  tab = 0;
                });
                if (formScroll.hasClients) formScroll.jumpTo(0);
              },
            ),
            _ => AccountPage(
              store: widget.store,
              settings: widget.settings,
              onSettingsChanged: widget.onSettingsChanged,
              onAccountChanged: accountChanged,
            ),
          },
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(
        title: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(
                color: scheme.primary,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(
                Icons.flight_takeoff,
                color: scheme.onPrimary,
                size: 20,
              ),
            ),
            const SizedBox(width: 9),
            const Text(
              'FlyPool',
              style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: -.7),
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 14),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 95),
              child: Text(
                widget.store.mode,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: scheme.onSurfaceVariant,
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: busy ? null : showTab,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.flight_takeoff),
            selectedIcon: Icon(Icons.flight_takeoff),
            label: 'Travel',
          ),
          NavigationDestination(
            icon: Icon(Icons.bookmark_outline),
            selectedIcon: Icon(Icons.bookmark),
            label: 'Interests',
          ),
          NavigationDestination(
            icon: Icon(Icons.airplanemode_active),
            selectedIcon: Icon(Icons.airplanemode_active),
            label: 'Aircraft',
          ),
          NavigationDestination(
            icon: Icon(Icons.map_outlined),
            selectedIcon: Icon(Icons.map),
            label: 'Airports',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'Account',
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        bottom: false,
        child: IndexedStack(index: tab, children: List.generate(5, page)),
      ),
    );
  }
}
