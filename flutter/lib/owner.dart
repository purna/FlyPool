import 'package:flutter/material.dart';

import 'model.dart';
import 'store.dart';

class OwnerPage extends StatefulWidget {
  final Catalog catalog;
  final Store store;
  const OwnerPage({super.key, required this.catalog, required this.store});
  @override
  State<OwnerPage> createState() => _OwnerPageState();
}

class _OwnerPageState extends State<OwnerPage> {
  final form = GlobalKey<FormState>();
  final fields = {
    for (final key in [
      'registration',
      'aircraftType',
      'ownerName',
      'email',
      'operatorName',
      'aocNumber',
    ])
      key: TextEditingController(),
  };
  String home = 'ESH', current = 'ESH', message = '';
  Set<String> preferred = {};
  int seats = 4;
  DateTime start = DateTime.now().add(const Duration(days: 1)),
      end = DateTime.now().add(const Duration(days: 31));
  Set<int> weekdays = {0, 1, 2, 3, 4, 5, 6}, windows = {0, 1, 2, 3};
  bool locationConfirmed = false, contactConsent = false, busy = false;
  List<Json> records = [], matches = [];
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    for (final c in fields.values) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> load() async {
    try {
      final r = await widget.store.aircraftInterests();
      final m = await widget.store.ownerMatches();
      if (mounted) {
        setState(() {
          records = r;
          matches = m;
        });
      }
    } catch (e) {
      if (mounted) setState(() => message = e.toString());
    }
  }

  Future<void> pickDate(bool isEnd) async {
    final value = await showDatePicker(
      context: context,
      initialDate: isEnd ? end : start,
      firstDate: DateUtils.dateOnly(DateTime.now()),
      lastDate: DateTime.now().add(const Duration(days: 730)),
    );
    if (value != null && mounted) {
      setState(() {
        if (isEnd) {
          end = value;
        } else {
          start = value;
          if (end.isBefore(start)) end = start;
        }
      });
    }
  }

  Future<void> submit() async {
    if (!form.currentState!.validate()) return;
    if (!locationConfirmed ||
        !contactConsent ||
        weekdays.isEmpty ||
        windows.isEmpty ||
        end.isBefore(start)) {
      setState(
        () => message =
            'Confirm the current airport, dates, days and time windows.',
      );
      return;
    }
    setState(() {
      busy = true;
      message = '';
    });
    try {
      await widget.store.registerAircraft({
        for (final e in fields.entries) e.key: e.value.text.trim(),
        'registration': fields['registration']!.text.trim().toUpperCase(),
        'homeAirport': home,
        'currentAirport': current,
        'seats': seats,
        'startDate': dateText(start),
        'endDate': dateText(end),
        'weekdays': weekdays.toList(),
        'windows': windows.toList(),
        'locationConfirmed': true,
        'contactConsent': true,
        'preferredDestinations': preferred.toList(),
      });
      if (mounted) {
        setState(
          () => message = widget.store.mode == 'Local preview'
              ? 'Saved in local preview memory. Not submitted.'
              : 'Registration received for verification. No aircraft is listed publicly.',
        );
      }
      await load();
    } catch (e) {
      if (mounted) setState(() => message = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> pickDestinations() async {
    final chosen = Set<String>.of(preferred);
    final result = await showDialog<Set<String>>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, update) => AlertDialog(
          title: const Text('Preferred destinations'),
          content: SizedBox(
            width: 420,
            height: 360,
            child: ListView(
              children: [
                for (final a in widget.catalog.airports)
                  CheckboxListTile(
                    title: Text(a['city'] as String),
                    value: chosen.contains(a['id']),
                    onChanged: !chosen.contains(a['id']) && chosen.length >= 12
                        ? null
                        : (v) => update(() {
                              if (v == true) {
                                chosen.add(a['id'] as String);
                              } else {
                                chosen.remove(a['id']);
                              }
                            }),
                  ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(context, chosen),
              child: const Text('Apply'),
            ),
          ],
        ),
      ),
    );
    if (result != null && mounted) setState(() => preferred = result);
  }

  Widget input(String key, String label, {bool mandatory = true}) => Padding(
        padding: const EdgeInsets.only(bottom: 13),
        child: TextFormField(
          controller: fields[key],
          enabled: !busy,
          decoration: InputDecoration(labelText: label),
          keyboardType:
              key == 'email' ? TextInputType.emailAddress : TextInputType.text,
          validator: (v) {
            if (mandatory && (v == null || v.trim().isEmpty)) return 'Required';
            if (key == 'email' &&
                !RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(v ?? '')) {
              return 'Enter an email';
            }
            if (key == 'registration' &&
                !RegExp(r'^[A-Za-z0-9-]{2,20}$').hasMatch(v ?? '')) {
              return 'Check registration mark';
            }
            return null;
          },
        ),
      );
  Widget airport(String label, String value, ValueChanged<String?> change) =>
      Padding(
        padding: const EdgeInsets.only(bottom: 13),
        child: DropdownButtonFormField<String>(
          key: ValueKey('$label:$value'),
          initialValue: value,
          isExpanded: true,
          decoration: InputDecoration(labelText: label),
          items: widget.catalog.airports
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
          onChanged: busy ? null : change,
        ),
      );
  String reportedAt(dynamic value) {
    try {
      if (value is String) {
        return DateTime.parse(value).toLocal().toString().split('.').first;
      }
      return value.toDate().toLocal().toString().split('.').first;
    } catch (_) {
      return 'Not reported';
    }
  }

  void edit(Json r) {
    setState(() {
      for (final e in fields.entries) {
        e.value.text = r[e.key]?.toString() ?? '';
      }
      home = r['homeAirport'] as String;
      current = r['currentAirport'] as String;
      seats = r['seats'] as int;
      start = DateTime.parse(r['startDate'] as String);
      end = DateTime.parse(r['endDate'] as String);
      weekdays = (r['weekdays'] as List).cast<int>().toSet();
      windows = (r['windows'] as List).cast<int>().toSet();
      locationConfirmed = false;
      contactConsent = false;
      preferred = (r['preferredDestinations'] is List
              ? (r['preferredDestinations'] as List).whereType<String>()
              : [r['preferredDestination']].whereType<String>())
          .where(
            (id) =>
                id.isNotEmpty &&
                widget.catalog.airports.any((a) => a['id'] == id),
          )
          .toSet();
    });
  }

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            'Register your aircraft',
            style: TextStyle(fontSize: 27, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 6),
          const Text(
            'Private expression of interest. Aircraft are not bookable until a licensed operator and real offer are verified.',
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Form(
                key: form,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Aircraft details',
                      style:
                          TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 14),
                    input('registration', 'Aircraft registration'),
                    input('aircraftType', 'Aircraft type'),
                    input('ownerName', 'Owner or representative'),
                    input('email', 'Contact email'),
                    input(
                      'operatorName',
                      'Licensed operator (optional)',
                      mandatory: false,
                    ),
                    input('aocNumber', 'AOC number (optional)',
                        mandatory: false),
                    DropdownButtonFormField<int>(
                      key: ValueKey(seats),
                      initialValue: seats,
                      decoration: const InputDecoration(
                        labelText: 'Passenger seats',
                      ),
                      items: List.generate(
                        12,
                        (i) => DropdownMenuItem(
                            value: i + 1, child: Text('${i + 1}')),
                      ),
                      onChanged:
                          busy ? null : (v) => setState(() => seats = v!),
                    ),
                    const SizedBox(height: 17),
                    const Text(
                      'Aircraft location',
                      style:
                          TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 10),
                    airport(
                        'Home airport', home, (v) => setState(() => home = v!)),
                    airport(
                      'Current airport',
                      current,
                      (v) => setState(() {
                        current = v!;
                        locationConfirmed = false;
                      }),
                    ),
                    CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      value: locationConfirmed,
                      onChanged: busy
                          ? null
                          : (v) =>
                              setState(() => locationConfirmed = v ?? false),
                      title: const Text(
                        'I confirm the current airport is accurate.',
                      ),
                    ),
                    const Text(
                      'Self-reported airport location, not GPS tracking. Update by resubmitting.',
                    ),
                    const SizedBox(height: 20),
                    const Text(
                      'Availability',
                      style:
                          TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      onPressed: busy ? null : pickDestinations,
                      icon: const Icon(Icons.flight_land),
                      label: Text(
                        preferred.isEmpty
                            ? 'Any destination'
                            : '${preferred.length} preferred destinations',
                      ),
                    ),
                    if (preferred.isNotEmpty)
                      Wrap(
                        spacing: 6,
                        children: preferred
                            .map(
                              (id) => InputChip(
                                label: Text(widget.catalog.city(id)),
                                onDeleted: busy
                                    ? null
                                    : () =>
                                        setState(() => preferred.remove(id)),
                              ),
                            )
                            .toList(),
                      ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: busy ? null : () => pickDate(false),
                            child: Text('From ${dateText(start)}'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: OutlinedButton(
                            onPressed: busy ? null : () => pickDate(true),
                            child: Text('Until ${dateText(end)}'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    const Text('Days available'),
                    Wrap(
                      spacing: 6,
                      children: List.generate(
                        7,
                        (i) => FilterChip(
                          label: Text(
                            [
                              'Sun',
                              'Mon',
                              'Tue',
                              'Wed',
                              'Thu',
                              'Fri',
                              'Sat'
                            ][i],
                          ),
                          selected: weekdays.contains(i),
                          onSelected: busy
                              ? null
                              : (v) => setState(() {
                                    if (v) {
                                      weekdays.add(i);
                                    } else {
                                      weekdays.remove(i);
                                    }
                                  }),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    const Text('Time windows'),
                    Wrap(
                      spacing: 6,
                      children: List.generate(
                        4,
                        (i) => FilterChip(
                          label: Text(widget.catalog.slots[i]),
                          selected: windows.contains(i),
                          onSelected: busy
                              ? null
                              : (v) => setState(() {
                                    if (v) {
                                      windows.add(i);
                                    } else {
                                      windows.remove(i);
                                    }
                                  }),
                        ),
                      ),
                    ),
                    CheckboxListTile(
                      value: contactConsent,
                      onChanged: busy
                          ? null
                          : (v) => setState(() => contactConsent = v ?? false),
                      title: const Text(
                        'FlyPool may contact me about potential routes and aircraft verification.',
                      ),
                    ),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: busy ? null : submit,
                      child: const Text('Register aircraft interest'),
                    ),
                    if (message.isNotEmpty) Text(message),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 16),
          const Text(
            'Your registrations',
            style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
          ),
          if (records.isEmpty) const Text('No aircraft registered.'),
          for (final r in records)
            Card(
              child: ListTile(
                title: Text("${r['registration']} · ${r['aircraftType']}"),
                subtitle: Text(
                  "Pending verification\nCurrent: ${widget.catalog.city(r['currentAirport'] as String)} (self-reported)\nReported: ${reportedAt(r['locationReportedAt'])}\n${r['startDate']} – ${r['endDate']}",
                ),
                isThreeLine: true,
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    IconButton(
                      icon: const Icon(Icons.edit),
                      onPressed: () => edit(r),
                      tooltip: 'Update registration',
                    ),
                    IconButton(
                      icon: const Icon(Icons.delete_outline),
                      onPressed: () async {
                        await widget.store.withdrawAircraft(r['id'] as String);
                        await load();
                      },
                      tooltip: 'Withdraw registration',
                    ),
                  ],
                ),
              ),
            ),
          const SizedBox(height: 20),
          const Text(
            'Potential route matches',
            style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
          ),
          const Text(
            'Only anonymised demand from at least three contacts in a compatible window. Not an allocation.',
          ),
          if (matches.isEmpty)
            const Text('No compatible demand currently meets the threshold.'),
          for (final m in matches)
            Card(
              child: ListTile(
                title: Text(
                  "${widget.catalog.city(m['from'] as String)} → ${widget.catalog.city(m['to'] as String)}",
                ),
                subtitle: Text(
                  "${m['date']} · ${widget.catalog.slots[m['slot'] as int]} · ${m['interested']} interested · ${m['seats']} aircraft seats",
                ),
              ),
            ),
        ],
      );
}
