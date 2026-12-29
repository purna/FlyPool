import 'package:flutter/material.dart';
import 'model.dart';

const flyGreen = Color(0xff08785c);
const flyInk = Color(0xff14333a);

class MobileSettings {
  final ThemeMode theme;
  final double textScale;
  final bool contrast, reducedMotion;
  const MobileSettings({
    this.theme = ThemeMode.system,
    this.textScale = 1,
    this.contrast = false,
    this.reducedMotion = false,
  });

  MobileSettings copyWith({
    ThemeMode? theme,
    double? textScale,
    bool? contrast,
    bool? reducedMotion,
  }) => MobileSettings(
    theme: theme ?? this.theme,
    textScale: textScale ?? this.textScale,
    contrast: contrast ?? this.contrast,
    reducedMotion: reducedMotion ?? this.reducedMotion,
  );
}

ThemeData flyPoolTheme(Brightness brightness, {bool contrast = false}) {
  final dark = brightness == Brightness.dark;
  final scheme = ColorScheme.fromSeed(
    seedColor: flyGreen,
    brightness: brightness,
    contrastLevel: contrast ? 0.75 : 0,
    surface: dark ? const Color(0xff10282d) : Colors.white,
  );
  final border = OutlineInputBorder(
    borderRadius: BorderRadius.circular(14),
    borderSide: BorderSide(color: scheme.outlineVariant),
  );
  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: scheme,
    scaffoldBackgroundColor: dark
        ? const Color(0xff0c1f24)
        : const Color(0xffedf4f1),
    appBarTheme: AppBarTheme(
      backgroundColor: scheme.surface,
      foregroundColor: scheme.onSurface,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      centerTitle: false,
    ),
    cardTheme: CardThemeData(
      color: scheme.surface,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: scheme.outlineVariant),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: scheme.surfaceContainerLow,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      border: border,
      enabledBorder: border,
      focusedBorder: border.copyWith(
        borderSide: BorderSide(color: scheme.primary, width: 2),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(0, 52),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(0, 48),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      height: 72,
      backgroundColor: scheme.surface,
      surfaceTintColor: Colors.transparent,
      indicatorColor: scheme.secondaryContainer,
      labelTextStyle: const WidgetStatePropertyAll(
        TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
      ),
    ),
  );
}

class MobileSection extends StatelessWidget {
  final String title;
  final String? description;
  final IconData? icon;
  final List<Widget> children;
  const MobileSection({
    super.key,
    required this.title,
    this.description,
    this.icon,
    required this.children,
  });
  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              if (icon != null) ...[
                Icon(icon, color: Theme.of(context).colorScheme.primary),
                const SizedBox(width: 8),
              ],
              Expanded(
                child: Text(
                  title,
                  style: Theme.of(
                    context,
                  ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
                ),
              ),
            ],
          ),
          if (description != null) ...[
            const SizedBox(height: 6),
            Text(
              description!,
              style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
          ],
          const SizedBox(height: 16),
          ...children,
        ],
      ),
    ),
  );
}

class MobileNotice extends StatelessWidget {
  final String text;
  final bool error;
  const MobileNotice(this.text, {super.key, this.error = false});
  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: error ? c.errorContainer : c.secondaryContainer,
          borderRadius: BorderRadius.circular(14),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(
              error ? Icons.error_outline : Icons.info_outline,
              color: error ? c.onErrorContainer : c.onSecondaryContainer,
              size: 20,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                text,
                style: TextStyle(
                  color: error ? c.onErrorContainer : c.onSecondaryContainer,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

Future<Set<String>?> selectAirports(
  BuildContext context,
  Catalog catalog,
  Set<String> initial, {
  required String title,
  Set<String> excluded = const {},
  int maximum = 6,
  bool allowEmpty = false,
}) {
  return showModalBottomSheet<Set<String>>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: true,
    builder: (_) => _AirportPicker(
      catalog: catalog,
      initial: initial,
      excluded: excluded,
      maximum: maximum,
      title: title,
      allowEmpty: allowEmpty,
    ),
  );
}

class _AirportPicker extends StatefulWidget {
  final Catalog catalog;
  final Set<String> initial, excluded;
  final int maximum;
  final String title;
  final bool allowEmpty;
  const _AirportPicker({
    required this.catalog,
    required this.initial,
    required this.excluded,
    required this.maximum,
    required this.title,
    required this.allowEmpty,
  });
  @override
  State<_AirportPicker> createState() => _AirportPickerState();
}

class _AirportPickerState extends State<_AirportPicker> {
  late final Set<String> picked = Set.of(widget.initial);
  String query = '';
  @override
  Widget build(BuildContext context) {
    final q = query.trim().toLowerCase();
    final airports = widget.catalog.airports
        .where(
          (a) =>
              !widget.excluded.contains(a['id']) &&
              "${a['name']} ${a['city']} ${a['icao']}".toLowerCase().contains(
                q,
              ),
        )
        .toList();
    airports.sort(
      (a, b) => (a['city'] as String).compareTo(b['city'] as String),
    );
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: FractionallySizedBox(
        heightFactor: .86,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.title,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    '${picked.length} selected · choose up to ${widget.maximum}',
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    onChanged: (v) => setState(() => query = v),
                    decoration: const InputDecoration(
                      prefixIcon: Icon(Icons.search),
                      hintText: 'Search town, airport or ICAO',
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: airports.isEmpty
                  ? const Center(child: Text('No matching airports'))
                  : ListView.builder(
                      itemCount: airports.length,
                      itemBuilder: (_, i) {
                        final a = airports[i], id = airports[i]['id'] as String;
                        return CheckboxListTile(
                          title: Text(
                            a['city'] as String,
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                          subtitle: Text('${a['name']} · ${a['icao']}'),
                          value: picked.contains(id),
                          onChanged:
                              picked.contains(id) ||
                                  widget.maximum == 1 ||
                                  picked.length < widget.maximum
                              ? (v) => setState(() {
                                  if (v == true) {
                                    if (widget.maximum == 1) picked.clear();
                                    picked.add(id);
                                  } else {
                                    picked.remove(id);
                                  }
                                })
                              : null,
                          controlAffinity: ListTileControlAffinity.trailing,
                        );
                      },
                    ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
              child: FilledButton(
                onPressed: picked.isEmpty && !widget.allowEmpty
                    ? null
                    : () => Navigator.pop(context, picked),
                child: Text('Apply selection (${picked.length})'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
