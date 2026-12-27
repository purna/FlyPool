import 'package:flutter/material.dart';

import 'model.dart';
import 'store.dart';
import 'owner.dart';
import 'account.dart';
import 'network_painter.dart' show NetworkPainter;
import 'airport_directory.dart';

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
      final configured =
          const String.fromEnvironment('FIREBASE_PROJECT_ID').isNotEmpty;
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

class SkyPool extends StatelessWidget {
  final Catalog catalog;
  final Store store;
  const SkyPool({super.key, required this.catalog, required this.store});
  @override
  Widget build(BuildContext context) => MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'FlyPool',
        theme: ThemeData(
          useMaterial3: true,
          colorScheme: ColorScheme.fromSeed(seedColor: green),
          scaffoldBackgroundColor: const Color(0xfff1f5f3),
          inputDecorationTheme: InputDecorationTheme(
            filled: true,
            fillColor: Colors.white,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
          ),
        ),
        home: LaunchHome(catalog: catalog, store: store),
      );
}

class LaunchHome extends StatefulWidget {
  final Catalog catalog;
  final Store store;
  const LaunchHome({super.key, required this.catalog, required this.store});
  @override
  State<LaunchHome> createState() => _LaunchHomeState();
}

class _LaunchHomeState extends State<LaunchHome> {
  int tab = 0, slot = 4, backSlot = 4, people = 1;
  bool returning = true, consent = false, busy = false;
  String from = 'ESH', to = 'NQY', message = '', key = '';
  DateTime out = DateTime.now().add(const Duration(days: 1)),
      back = DateTime.now().add(const Duration(days: 3));
  final email = TextEditingController();
  List<Json> interests = [];
  Catalog get cat => widget.catalog;
  @override
  void dispose() {
    email.dispose();
    super.dispose();
  }

  Future<void> showTab(int n) async {
    setState(() => tab = n);
    if (n == 1) {
      try {
        final r = await widget.store.interests();
        if (mounted) setState(() => interests = r);
      } catch (e) {
        if (mounted) setState(() => message = e.toString());
      }
    }
  }

  Future<void> pick(bool inbound) async {
    final d = await showDatePicker(
      context: context,
      initialDate: inbound ? back : out,
      firstDate: inbound
          ? DateUtils.dateOnly(out)
          : DateUtils.dateOnly(DateTime.now()),
      lastDate: DateTime.now().add(const Duration(days: 730)),
    );
    if (d != null && mounted) {
      setState(() {
        if (inbound) {
          back = d;
        } else {
          out = d;
          if (back.isBefore(out)) back = out;
        }
        key = '';
      });
    }
  }

  Future<void> submit() async {
    if (busy) return;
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
      final l = {
        'from': from,
        'to': to,
        'date': dateText(out),
        'slot': slot == 4 ? null : slot,
      };
      final r = returning
          ? {
              'from': to,
              'to': from,
              'date': dateText(back),
              'slot': backSlot == 4 ? null : backSlot,
            }
          : null;
      validateJourney(l, r, people);
      if (key.isEmpty) key = requestKey();
      await widget.store.registerInterest(
        l,
        r,
        people,
        key,
        email.text.trim(),
        consent,
      );
      key = '';
      await showTab(1);
    } catch (e) {
      if (mounted) setState(() => message = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget airport(String label, String v, ValueChanged<String?> onChange) =>
      DropdownButtonFormField<String>(
        key: ValueKey('$label:$v'),
        initialValue: v,
        isExpanded: true,
        decoration: InputDecoration(labelText: label),
        items: cat.airports
            .map(
              (a) => DropdownMenuItem(
                value: a['id'] as String,
                child: Text(
                  "${a['city']} · ${a['icao']}",
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            )
            .toList(),
        onChanged: busy ? null : onChange,
      );
  Widget window(bool inbound) => DropdownButtonFormField<int>(
        initialValue: inbound ? backSlot : slot,
        isExpanded: true,
        decoration: const InputDecoration(labelText: 'Time window'),
        items: List.generate(
          5,
          (i) => DropdownMenuItem(
            value: i,
            child: Text(i == 4 ? 'Any window' : cat.slots[i]),
          ),
        ),
        onChanged: busy
            ? null
            : (v) => setState(() {
                  if (inbound) {
                    backSlot = v!;
                  } else {
                    slot = v!;
                  }
                  key = '';
                }),
      );
  Widget dateRow(bool inbound) => Row(
        children: [
          Expanded(
            child: OutlinedButton.icon(
              onPressed: busy ? null : () => pick(inbound),
              icon: const Icon(Icons.calendar_today_outlined),
              label: Text(dateText(inbound ? back : out)),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(child: window(inbound)),
        ],
      );
  Widget search() => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: ink,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'REGISTER YOUR INTEREST',
                  style: TextStyle(
                    color: mint,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 1.5,
                  ),
                ),
                const SizedBox(height: 10),
                const Text(
                  'Fly local. Fly direct.\nFly together.',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 38,
                    fontWeight: FontWeight.w900,
                    height: 1.03,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Tell us where you want to fly. We’ll explore compatible aircraft and routes.',
                  style: TextStyle(color: Colors.white70),
                ),
                SizedBox(
                  height: 170,
                  width: double.infinity,
                  child: CustomPaint(painter: NetworkPainter(cat, from, to)),
                ),
                const Text(
                  'UK airport reference network · Not for navigation',
                  style: TextStyle(color: Colors.white54, fontSize: 11),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text(
                    'Register travel interest',
                    style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 12),
                  SegmentedButton<bool>(
                    segments: const [
                      ButtonSegment(value: true, label: Text('Return')),
                      ButtonSegment(value: false, label: Text('One way')),
                    ],
                    selected: {returning},
                    onSelectionChanged: busy
                        ? null
                        : (v) => setState(() {
                              returning = v.first;
                              key = '';
                            }),
                  ),
                  const SizedBox(height: 14),
                  airport(
                    'From',
                    from,
                    (v) => setState(() {
                      from = v!;
                      key = '';
                    }),
                  ),
                  const SizedBox(height: 10),
                  airport(
                    'To',
                    to,
                    (v) => setState(() {
                      to = v!;
                      key = '';
                    }),
                  ),
                  const SizedBox(height: 14),
                  const Text('Departure'),
                  dateRow(false),
                  if (returning) ...[
                    const SizedBox(height: 12),
                    const Text('Return'),
                    dateRow(true),
                  ],
                  const SizedBox(height: 12),
                  DropdownButtonFormField<int>(
                    initialValue: people,
                    decoration: const InputDecoration(labelText: 'Passengers'),
                    items: List.generate(
                      12,
                      (i) => DropdownMenuItem(
                          value: i + 1, child: Text('${i + 1}')),
                    ),
                    onChanged: busy
                        ? null
                        : (v) => setState(() {
                              people = v!;
                              key = '';
                            }),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: email,
                    enabled: !busy,
                    keyboardType: TextInputType.emailAddress,
                    decoration:
                        const InputDecoration(labelText: 'Contact email'),
                    onChanged: (_) => key = '',
                  ),
                  CheckboxListTile(
                    value: consent,
                    onChanged: busy
                        ? null
                        : (v) => setState(() {
                              consent = v ?? false;
                              key = '';
                            }),
                    title: const Text(
                      'FlyPool may contact me about this requested journey.',
                    ),
                  ),
                  const SizedBox(height: 10),
                  FilledButton(
                    onPressed: busy ? null : submit,
                    child: const Text('Register travel interest'),
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'No seat reservation, payment or identity documents. We’ll contact you if a route becomes viable.',
                  ),
                ],
              ),
            ),
          ),
        ],
      );
  Widget myInterests() => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            'My travel interests',
            style: TextStyle(fontSize: 26, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 14),
          if (interests.isEmpty) const Text('No travel interests yet.'),
          for (final i in interests)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      interestRoute(cat, i['outbound']),
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      "${interestDates(i['outbound'])} · ${i['passengers']} passenger(s)",
                    ),
                    if (i['inbound'] != null)
                      Text("Return: ${interestDates(i['inbound'])}"),
                    Text(
                      widget.store.mode == 'Local preview'
                          ? 'Saved in local memory only.'
                          : 'Interest registered. No seat or payment.',
                    ),
                    TextButton(
                      onPressed: () async {
                        try {
                          await widget.store
                              .withdrawInterest(i['id'] as String);
                          await showTab(1);
                        } catch (e) {
                          if (mounted) setState(() => message = e.toString());
                        }
                      },
                      child: const Text('Withdraw interest'),
                    ),
                  ],
                ),
              ),
            ),
        ],
      );
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: const Text(
            'FlyPool',
            style: TextStyle(fontWeight: FontWeight.w900),
          ),
          actions: [
            Padding(
              padding: const EdgeInsets.all(10),
              child: Chip(label: Text(widget.store.mode)),
            ),
          ],
        ),
        bottomNavigationBar: NavigationBar(
          selectedIndex: tab,
          onDestinationSelected: busy ? null : showTab,
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.flight_takeoff),
              label: 'Travel',
            ),
            NavigationDestination(
                icon: Icon(Icons.list_alt), label: 'Interests'),
            NavigationDestination(icon: Icon(Icons.flight), label: 'Aircraft'),
            NavigationDestination(
              icon: Icon(Icons.map_outlined),
              label: 'Airports',
            ),
            NavigationDestination(
              icon: Icon(Icons.person_outline),
              label: 'Account',
            ),
          ],
        ),
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 820),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (tab == 0)
                      search()
                    else if (tab == 1)
                      myInterests()
                    else if (tab == 2)
                      OwnerPage(catalog: cat, store: widget.store)
                    else if (tab == 3)
                      AirportDirectory(
                        catalog: cat,
                        onUse: (id, departure) {
                          setState(() {
                            if (departure) {
                              from = id;
                            } else {
                              to = id;
                            }
                            key = '';
                            tab = 0;
                          });
                        },
                      )
                    else
                      AccountPage(store: widget.store),
                    if (busy) const LinearProgressIndicator(),
                    if (message.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.all(10),
                        child: Text(
                          message,
                          style: const TextStyle(color: Colors.red),
                        ),
                      ),
                    const SizedBox(height: 18),
                    const Text(
                      'Expressions of interest only · No bookings or payments',
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
}
