import 'dart:convert';

import 'package:flutter/services.dart';

typedef Json = Map<String, dynamic>;

class Catalog {
  final List<Json> airports;
  final List<String> slots;
  final List<Json> directory;
  final List<Json> coastlines;
  Catalog(
    this.airports,
    this.slots, {
    this.directory = const [],
    this.coastlines = const [],
  });
  static Future<Catalog> load() async {
    final j =
        jsonDecode(await rootBundle.loadString('assets/catalog.json')) as Json;
    final d =
        jsonDecode(await rootBundle.loadString('assets/airport-directory.json'))
            as Json;
    return Catalog(
      (j['airports'] as List).cast<Json>(),
      (j['slots'] as List).cast<String>(),
      directory: (d['airports'] as List).cast<Json>(),
      coastlines: (d['coastlines'] as List).cast<Json>(),
    );
  }

  String city(String id) =>
      airports.firstWhere(
            (a) => a['id'] == id,
            orElse: () => {'city': id},
          )['city']
          as String;
}

String dateText(DateTime d) =>
    '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
String flightId(Json l) => "${l['from']}_${l['to']}_${l['date']}_${l['slot']}";
String money(int pence) => '£${(pence / 100).toStringAsFixed(2)}';
bool isVerifiedOffer(Json? f) =>
    f != null &&
    f['verified'] == true &&
    [
      'operatorId',
      'operatorName',
      'aocNumber',
      'aircraftRegistration',
      'aircraftType',
    ].every((k) => f[k] is String && (f[k] as String).isNotEmpty) &&
    f['capacity'] is int &&
    (f['capacity'] as int) > 0 &&
    (f['capacity'] as int) <= 12 &&
    f['reserved'] is int &&
    (f['reserved'] as int) >= 0 &&
    (f['reserved'] as int) <= (f['capacity'] as int) &&
    f['farePence'] is int &&
    (f['farePence'] as int) > 0 &&
    f['quoteExpiresAtMs'] is num &&
    (f['quoteExpiresAtMs'] as num) > DateTime.now().millisecondsSinceEpoch;
Json reserveFlight(Json f, int n) {
  if (n < 1 || n > 4) throw Exception('Select 1–4 passengers.');
  final reserved = (f['reserved'] as int) + n;
  if (f['status'] != 'filling' || reserved > (f['capacity'] as int)) {
    throw Exception('Not enough seats in this window.');
  }
  return {
    ...f,
    'reserved': reserved,
    'status': reserved == f['capacity'] ? 'awaiting_operator' : 'filling',
  };
}

String bookingStatus(List<Json> flights, [String? paymentStatus]) =>
    flights.any((f) => f['status'] == 'cancelled')
    ? 'cancelled'
    : flights.every((f) => f['status'] == 'confirmed')
    ? (paymentStatus == 'sandbox_paid' ? 'sandbox_paid' : 'payment_due')
    : 'provisional';
String statusLabel(String s) =>
    const {
      'filling': 'Filling seats',
      'awaiting_operator': 'Awaiting operator',
      'confirmed': 'Operator approved',
      'payment_due': 'Payment due',
      'sandbox_paid': 'Sandbox payment complete',
      'provisional': 'Provisional',
      'cancelled': 'Cancelled',
    }[s] ??
    s;
void validateJourney(Json out, Json? back, int n) {
  if (n < 1 || n > 12 || out['from'] == out['to']) {
    throw Exception('Choose different airports and 1–12 passengers.');
  }
  if (back != null &&
      (back['from'] != out['to'] ||
          back['to'] != out['from'] ||
          (back['date'] as String).compareTo(out['date'] as String) < 0 ||
          (back['date'] == out['date'] &&
              back['slot'] != null &&
              out['slot'] != null &&
              (back['slot'] as int) <= (out['slot'] as int)))) {
    throw Exception('Return must follow the outward journey.');
  }
}

// Mirrors the cloud interest contract: one to 36 alternatives in a single
// expression of interest. Return options must mirror outward routes.
void validateInterestOptions(List<Json> out, List<Json>? back, int people) {
  if (out.isEmpty ||
      out.length > 36 ||
      (back != null && back.length != out.length)) {
    throw Exception('Choose between 1 and 36 route options.');
  }
  for (var i = 0; i < out.length; i++) {
    final outward = out[i], inbound = back?[i];
    validateJourney(outward, inbound, people);
    final ow = interestWindows(outward),
        bw = inbound == null ? <int>[] : interestWindows(inbound);
    if (inbound != null &&
        outward['date'] == inbound['date'] &&
        ow.isNotEmpty &&
        bw.isNotEmpty &&
        bw.any((b) => ow.any((o) => b <= o))) {
      throw Exception(
        'For a same-day return, every return window must follow the outward windows.',
      );
    }
  }
}

List<int> interestWindows(Json l) {
  if (l['slots'] is List) {
    return (l['slots'] as List).whereType<int>().toSet().toList()..sort();
  }
  return l['slot'] is int ? [l['slot'] as int] : [];
}

String interestTimeLabels(Catalog catalog, dynamic value) => interestLegs(value)
    .map((leg) {
      final windows = interestWindows(leg);
      return windows.isEmpty
          ? 'Any time'
          : windows
                .where((w) => w >= 0 && w < catalog.slots.length)
                .map((w) => catalog.slots[w])
                .join(', ');
    })
    .toSet()
    .join(' / ');

List<Json> interestLegs(dynamic value) {
  if (value is Map) return [Map<String, dynamic>.from(value)];
  if (value is List) {
    return value
        .whereType<Map>()
        .map((m) => Map<String, dynamic>.from(m))
        .toList();
  }
  return [];
}

String interestRoute(Catalog cat, dynamic value) {
  final routes = interestLegs(value)
      .map(
        (l) =>
            "${cat.city(l['from']?.toString() ?? 'Unknown')} → ${cat.city(l['to']?.toString() ?? 'Unknown')}",
      )
      .toSet()
      .toList();
  return routes.isEmpty ? 'Unknown route' : routes.join(' / ');
}

String interestDates(dynamic value) => interestLegs(
  value,
).map((l) => l['date']?.toString() ?? 'Unknown date').toSet().join(' / ');
List<String> preferredDestinations(Json a) => a['preferredDestinations'] is List
    ? (a['preferredDestinations'] as List).whereType<String>().toList()
    : a['preferredDestination'] is String && a['preferredDestination'] != ''
    ? [a['preferredDestination'] as String]
    : [];
// Local preview only; cloud matching is authoritative.
List<Json> localOwnerMatches(List<Json> interests, List<Json> aircraft) {
  final unique = <String, Json>{};
  for (final i in interests) {
    if (i['contactConsent'] != true || i['contactEmail'] == null) continue;
    for (final l in [
      ...interestLegs(i['outbound']),
      ...interestLegs(i['inbound']),
    ]) {
      if ((l['date'] as String).compareTo(dateText(DateTime.now())) < 0) {
        continue;
      }
      final k = "${i['contactEmail']}_${l['from']}_${l['to']}_${l['date']}";
      unique.putIfAbsent(k, () => {...l, 'passengers': i['passengers']});
    }
  }
  final groups = <String, List<Json>>{};
  for (final l in unique.values) {
    final k = "${l['from']}_${l['to']}_${l['date']}";
    groups.putIfAbsent(k, () => []).add(l);
  }
  final matches = <Json>[];
  for (final a in aircraft) {
    if (a['contactConsent'] != true) continue;
    for (final ls in groups.values) {
      final l = ls.first,
          date = l['date'] as String,
          from = l['from'],
          to = l['to'];
      if (date.compareTo(a['startDate'] as String) < 0 ||
          date.compareTo(a['endDate'] as String) > 0 ||
          !(a['weekdays'] as List).contains(DateTime.parse(date).weekday % 7) ||
          (preferredDestinations(a).isNotEmpty &&
              !preferredDestinations(a).contains(to))) {
        continue;
      }
      if (a['currentAirport'] != from && a['homeAirport'] != from) continue;
      int best = 0, bestSlot = 0, contacts = 0;
      for (final w in (a['windows'] as List).cast<int>()) {
        final candidates = ls
            .where(
              (l) =>
                  interestWindows(l).isEmpty || interestWindows(l).contains(w),
            )
            .toList();
        final count = candidates.fold<int>(
          0,
          (sum, l) => sum + (l['passengers'] as int),
        );
        if (candidates.length >= 3 && count > best) {
          best = count;
          bestSlot = w;
          contacts = candidates.length;
        }
      }
      if (best > 0) {
        matches.add({
          'from': from,
          'to': to,
          'date': date,
          'slot': bestSlot,
          'interested': best,
          'requestCount': contacts,
          'registration': a['registration'],
          'seats': a['seats'],
          'capacityFit': best >= (a['seats'] as int),
          'location': a['currentAirport'] == from
              ? 'reported_current_airport'
              : 'home_base_requires_position_check',
        });
      }
    }
  }
  return matches;
}
