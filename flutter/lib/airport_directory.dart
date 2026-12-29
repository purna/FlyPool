import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'model.dart';

const _green = Color(0xff08785c);
const _private = Color(0xffac87d3);
const _candidate = Color(0xff9aa8af);
const _regions = {
  'GB-ENG': 'England',
  'GB-SCT': 'Scotland',
  'GB-WLS': 'Wales',
  'GB-NIR': 'Northern Ireland',
};
String airportTitle(Json a) =>
    (a['catalogueName'] ?? a['name'] ?? a['id']).toString();
bool locatedAirport(Json a) => a['lat'] is num && a['lon'] is num;
Color airportColor(Json a) => a['size'] == 'airstrip_candidate'
    ? _candidate
    : a['directoryOnly'] == true
    ? _private
    : _green;
String airportCategory(Json a) => a['size'] == 'airstrip_candidate'
    ? 'Unverified airstrip candidate'
    : a['directoryOnly'] == true
    ? 'Documented permission-controlled airfield'
    : a['size'] == 'small_airport'
    ? 'Small airfield'
    : a['size'] == 'large_airport'
    ? 'Large airport'
    : 'Regional airport';
Offset mapPoint(Size size, double lon, double lat) {
  final scale = math.min(size.width / 385, size.height / 340);
  return Offset(
    (size.width - 385 * scale) / 2 +
        (192.5 + (lon + 4.3) * 27.2 * math.cos(55 * math.pi / 180)) * scale,
    (size.height - 340 * scale) / 2 + (10 + (61.2 - lat) * 27.2) * scale,
  );
}

Offset airportPoint(Size size, Json a) =>
    mapPoint(size, (a['lon'] as num).toDouble(), (a['lat'] as num).toDouble());

class UKMapPainter extends CustomPainter {
  final List<Json> coastlines, airports;
  final String? selected, from, to;
  final bool dark;
  UKMapPainter(
    this.coastlines,
    this.airports, {
    this.selected,
    this.from,
    this.to,
    this.dark = false,
  });
  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(
      Offset.zero & size,
      Paint()..color = dark ? const Color(0xff14333a) : const Color(0xffe5efee),
    );
    for (final land in coastlines) {
      final path = Path()..fillType = PathFillType.evenOdd;
      for (final polygon in land['polygons'] as List) {
        for (final ring in polygon as List) {
          var first = true;
          for (final xy in ring as List) {
            final p = mapPoint(
              size,
              (xy[0] as num).toDouble(),
              (xy[1] as num).toDouble(),
            );
            if (first) {
              path.moveTo(p.dx, p.dy);
              first = false;
            } else {
              path.lineTo(p.dx, p.dy);
            }
          }
          path.close();
        }
      }
      canvas.drawPath(
        path,
        Paint()
          ..color = dark
              ? const Color(0xff386962)
              : land['uk'] == true
              ? const Color(0xffb5d6c8)
              : const Color(0xffd4e4db),
      );
      canvas.drawPath(
        path,
        Paint()
          ..color = dark ? const Color(0xff80a69b) : const Color(0xff91b8aa)
          ..style = PaintingStyle.stroke
          ..strokeWidth = .6,
      );
    }
    final points = airports.where(locatedAirport);
    final ends = points.where((a) => a['id'] == from || a['id'] == to).toList();
    if (from != null && to != null && ends.length == 2) {
      final p = airportPoint(size, ends.first),
          q = airportPoint(size, ends.last);
      final route = Path()
        ..moveTo(p.dx, p.dy)
        ..quadraticBezierTo(
          (p.dx + q.dx) / 2,
          math.min(p.dy, q.dy) - 16,
          q.dx,
          q.dy,
        );
      canvas.drawPath(
        route,
        Paint()
          ..color = const Color(0xffa5ebc5)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
    }
    for (final a in points) {
      final active = a['id'] == selected || a['id'] == from || a['id'] == to;
      final point = airportPoint(size, a);
      if (active) canvas.drawCircle(point, 7, Paint()..color = Colors.white);
      canvas.drawCircle(
        point,
        active ? 5 : 2.6,
        Paint()
          ..color = active
              ? const Color(0xff08785c)
              : dark
              ? const Color(0xff9cd7c1)
              : airportColor(a),
      );
    }
  }

  @override
  bool shouldRepaint(covariant UKMapPainter old) =>
      old.selected != selected ||
      old.airports != airports ||
      old.from != from ||
      old.to != to ||
      old.dark != dark ||
      old.coastlines != coastlines;
}

class AirportDirectory extends StatefulWidget {
  final Catalog catalog;
  final void Function(String id, bool departure) onUse;
  const AirportDirectory({
    super.key,
    required this.catalog,
    required this.onUse,
  });
  @override
  State<AirportDirectory> createState() => _AirportDirectoryState();
}

class _AirportDirectoryState extends State<AirportDirectory> {
  final _search = TextEditingController();
  final _transform = TransformationController();
  String region = '', kind = '';
  Json? selected;
  int limit = 30;
  @override
  void dispose() {
    _search.dispose();
    _transform.dispose();
    super.dispose();
  }

  List<Json> get results {
    final q = _search.text.trim().toLowerCase();
    return widget.catalog.directory.where((a) {
      final o = a['operatorDetails'] is Map
          ? a['operatorDetails'] as Map
          : const {};
      return (region.isEmpty || a['region'] == region) &&
          (kind.isEmpty ||
              (kind == 'catalog' && a['directoryOnly'] != true) ||
              a['size'] == kind) &&
          (q.isEmpty ||
              [
                airportTitle(a),
                a['name'],
                a['town'],
                a['city'],
                a['icao'],
                o['operator'],
                o['organisation'],
                o['address'],
              ].whereType<String>().join(' ').toLowerCase().contains(q));
    }).toList();
  }

  final _detailKey = GlobalKey();
  void select(Json a) {
    setState(() => selected = a);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final detailContext = _detailKey.currentContext;
      if (mounted && detailContext != null) {
        Scrollable.ensureVisible(
          detailContext,
          alignment: 0.04,
          duration: MediaQuery.disableAnimationsOf(context)
              ? Duration.zero
              : const Duration(milliseconds: 220),
        );
      }
    });
  }

  void changed() {
    setState(() {
      limit = 30;
      selected = null;
    });
  }

  Future<void> openLink(String url) async {
    final u = Uri.tryParse(url);
    if (u == null || u.scheme != 'https') return;
    try {
      if (!await launchUrl(u, mode: LaunchMode.externalApplication) &&
          mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(const SnackBar(content: Text('Could not open link.')));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(const SnackBar(content: Text('Could not open link.')));
      }
    }
  }

  Widget map(List<Json> list) => SizedBox(
    height: 300,
    child: ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: LayoutBuilder(
        builder: (context, box) {
          final size = Size(box.maxWidth, box.maxHeight);
          return Stack(
            children: [
              InteractiveViewer(
                transformationController: _transform,
                minScale: 1,
                maxScale: 8,
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTapUp: (e) {
                    Json? nearest;
                    double best = 16 / _transform.value.getMaxScaleOnAxis();
                    for (final a in list.where(locatedAirport)) {
                      final d =
                          (airportPoint(size, a) - e.localPosition).distance;
                      if (d < best) {
                        best = d;
                        nearest = a;
                      }
                    }
                    if (nearest != null) select(nearest);
                  },
                  child: CustomPaint(
                    size: size,
                    painter: UKMapPainter(
                      widget.catalog.coastlines,
                      list,
                      selected: selected?['id']?.toString(),
                      dark: Theme.of(context).brightness == Brightness.dark,
                    ),
                  ),
                ),
              ),
              Positioned(
                top: 8,
                right: 8,
                child: Material(
                  color: Theme.of(context).colorScheme.surface,
                  borderRadius: BorderRadius.circular(10),
                  child: IconButton(
                    tooltip: 'Reset map zoom',
                    onPressed: () => _transform.value = Matrix4.identity(),
                    icon: const Icon(Icons.center_focus_strong),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    ),
  );
  Widget detail(Json a) {
    final o = a['operatorDetails'] is Map
        ? a['operatorDetails'] as Map
        : const {};
    final d = a['referenceDetails'] is Map
        ? a['referenceDetails'] as Map
        : const {};
    final directions = a['directions'] is Map
        ? a['directions'] as Map
        : const {};
    final runway =
        o['publishedRunway'] ??
        (d['runways'] is List
            ? (d['runways'] as List)
                  .map((r) {
                    final dims = [
                      if (r['lengthFt'] is num)
                        '${(r['lengthFt'] * .3048).round()} m',
                      if (r['widthFt'] is num)
                        '${(r['widthFt'] * .3048).round()} m',
                    ].join(' × ');
                    return [
                      if (dims.isNotEmpty) dims,
                      if (r['surface'] != null) r['surface'],
                      if (r['listedClosed'] == true) 'Listed closed',
                    ].join(' · ');
                  })
                  .where((v) => v.isNotEmpty)
                  .join('; ')
            : null);
    final fields = <String, dynamic>{
      'Type': airportCategory(a),
      'Location': a['town'] ?? a['city'],
      'Country': _regions[a['region']],
      'ICAO': a['icao'],
      'Operator': o['operator'],
      'Based organisation': o['organisation'],
      'Address': o['address'],
      'Access policy': o['publishedAccess'] ?? a['access'],
      'Runway reference': runway,
      'Historical runway reference': o['historicalRunway'],
      'Elevation': (a['elevationFt'] ?? d['elevationFt']) == null
          ? null
          : "${a['elevationFt'] ?? d['elevationFt']} ft",
      'Facilities': o['facilities'],
      'Fuel (published)': o['fuel'],
      'Email': o['contactEmail'],
      'Telephone': o['contactPhone'],
      'Road visits': o['roadVisit'],
      'Source checked': o['checkedDate'],
    };
    final sources = <String, dynamic>{
      'Operator / organisation': o['operatorWebsite'],
      'Historical reference': o['referenceWebsite'],
      'Additional source': o['additionalSource'],
      'Listed website': a['website'] ?? d['website'],
      'Airfield reference': d['sourceUrl'] ?? a['source'],
      'Wikipedia': d['wiki'],
    };
    final eligible =
        a['directoryOnly'] != true &&
        widget.catalog.airports.any((v) => v['id'] == a['id']);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              airportTitle(a),
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            if (o['description'] != null) Text(o['description'].toString()),
            const Divider(),
            for (final e in fields.entries.where(
              (e) => e.value != null && e.value.toString().trim().isNotEmpty,
            ))
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      e.key,
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                    Text(e.value.toString()),
                  ],
                ),
              ),
            if (a['directoryOnly'] == true)
              Text(
                o['sourceType'] == 'historical-reference'
                    ? 'Historical reference only; current access and operations not confirmed.'
                    : 'Directory only. Confirm access with the operator. No passenger journey is available.',
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
            const Text('Reference information, not for flight planning.'),
            for (final e in sources.entries.where(
              (e) =>
                  e.value is String &&
                  (e.value as String).startsWith('https://'),
            ))
              TextButton.icon(
                onPressed: () => openLink(e.value as String),
                icon: const Icon(Icons.open_in_new),
                label: Text(e.key),
              ),
            if (directions.isNotEmpty) ...[
              const SizedBox(height: 8),
              const Text(
                'Visitor directions — confirm permission and entrance first',
              ),
              Wrap(
                spacing: 8,
                children: [
                  if (directions['google'] is String)
                    OutlinedButton(
                      onPressed: () => openLink(directions['google']),
                      child: const Text('Google Maps'),
                    ),
                  if (directions['waze'] is String)
                    OutlinedButton(
                      onPressed: () => openLink(directions['waze']),
                      child: const Text('Waze'),
                    ),
                ],
              ),
            ],
            if (eligible) ...[
              FilledButton(
                onPressed: () => widget.onUse(a['id'] as String, true),
                child: const Text('Fly from here'),
              ),
              OutlinedButton(
                onPressed: () => widget.onUse(a['id'] as String, false),
                child: const Text('Fly to here'),
              ),
            ],
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final list = results;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text(
          'Explore UK airports',
          style: TextStyle(fontSize: 27, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        Text(
          '${widget.catalog.directory.length} airport and airstrip reference locations',
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _search,
          decoration: InputDecoration(
            labelText: 'Search airfield, place or operator',
            prefixIcon: const Icon(Icons.search),
            suffixIcon: IconButton(
              tooltip: 'Clear search',
              onPressed: () {
                _search.clear();
                changed();
              },
              icon: const Icon(Icons.clear),
            ),
          ),
          onChanged: (_) => changed(),
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          initialValue: region,
          isExpanded: true,
          decoration: const InputDecoration(labelText: 'Country'),
          items: [
            const DropdownMenuItem(value: '', child: Text('All UK countries')),
            ..._regions.entries.map(
              (e) => DropdownMenuItem(value: e.key, child: Text(e.value)),
            ),
          ],
          onChanged: (v) {
            region = v ?? '';
            changed();
          },
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          initialValue: kind,
          isExpanded: true,
          decoration: const InputDecoration(labelText: 'Airport type'),
          items: const [
            DropdownMenuItem(value: '', child: Text('All airport types')),
            DropdownMenuItem(
              value: 'catalog',
              child: Text('Travel interest catalogue'),
            ),
            DropdownMenuItem(
              value: 'private_airstrip',
              child: Text('Documented private airfields'),
            ),
            DropdownMenuItem(
              value: 'airstrip_candidate',
              child: Text('Unverified airstrip candidates'),
            ),
          ],
          onChanged: (v) {
            kind = v ?? '';
            changed();
          },
        ),
        const SizedBox(height: 12),
        map(list),
        const SizedBox(height: 6),
        Wrap(
          spacing: 12,
          children: [
            Text(
              '● Catalogue',
              style: TextStyle(color: Theme.of(context).colorScheme.primary),
            ),
            Text(
              '● Private',
              style: TextStyle(color: Theme.of(context).colorScheme.tertiary),
            ),
            Text(
              '● Candidate',
              style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
        const Text(
          'Pinch to zoom; tap a marker or choose a location below. Coastline: Natural Earth · Directory: OurAirports and published sources.',
          style: TextStyle(fontSize: 12),
        ),
        const SizedBox(height: 10),
        if (selected != null)
          KeyedSubtree(key: _detailKey, child: detail(selected!)),
        Text(
          '${list.length} matching locations',
          style: Theme.of(context).textTheme.titleMedium,
        ),
        for (final a in list.take(limit))
          Card(
            child: ListTile(
              title: Text(airportTitle(a)),
              subtitle: Text(
                [
                  a['city'] ?? a['town'],
                  airportCategory(a),
                ].whereType<String>().join(' · '),
              ),
              leading: Icon(Icons.location_on, color: airportColor(a)),
              selected: selected?['id'] == a['id'],
              onTap: () => select(a),
            ),
          ),
        if (list.length > limit)
          OutlinedButton(
            onPressed: () => setState(() => limit += 30),
            child: const Text('Show more'),
          ),
        if (list.isEmpty)
          const Text('No matching airfields. Try another search.'),
      ],
    );
  }
}
