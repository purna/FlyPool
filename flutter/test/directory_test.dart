import 'package:flutter_test/flutter_test.dart';
import 'package:skypool/model.dart';
import 'package:skypool/airport_directory.dart';
import 'package:skypool/main.dart';
import 'package:skypool/store.dart';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => SharedPreferences.setMockInitialValues({}));
  test(
    'mobile directory uses web data but never exposes candidates as travel routes',
    () async {
      final c = await Catalog.load();
      expect(c.airports.length, 110);
      expect(c.directory.length, greaterThan(1000));
      expect(c.coastlines.any((a) => a['name'] == 'United Kingdom'), true);
      final strip = c.directory.firstWhere(
        (a) => a['name'] == 'Swanborough Farm Airstrip',
      );
      expect(strip['directoryOnly'], true);
      expect(c.airports.any((a) => a['id'] == strip['id']), false);
    },
  );
  test('web multi-leg records display without crashing', () {
    final c = Catalog([
      {'id': 'ESH', 'city': 'Shoreham'},
      {'id': 'NQY', 'city': 'Newquay'},
    ], []);
    expect(
      interestRoute(c, [
        {'from': 'ESH', 'to': 'NQY', 'date': '2027-01-01'},
      ]),
      'Shoreham → Newquay',
    );
    expect(interestDates({'date': '2027-01-01'}), '2027-01-01');
    validateJourney(
      {'from': 'ESH', 'to': 'NQY', 'date': '2027-01-01'},
      null,
      12,
    );
  });
  testWidgets('airfield directory is accessible in app', (tester) async {
    final c = (await tester.runAsync(Catalog.load))!;
    await tester.pumpWidget(SkyPool(catalog: c, store: DemoStore()));
    await tester.tap(find.text('Airports'));
    await tester.pumpAndSettle();
    expect(find.text('Explore UK airports'), findsOneWidget);
    expect(find.byType(AirportDirectory), findsOneWidget);
    await tester.enterText(
      find
          .descendant(
            of: find.byType(AirportDirectory),
            matching: find.byType(TextField),
          )
          .first,
      'Swanborough',
    );
    await tester.pumpAndSettle();
    expect(find.text('Swanborough Farm Airstrip'), findsOneWidget);
    await tester.ensureVisible(find.text('Swanborough Farm Airstrip'));
    await tester.tap(find.text('Swanborough Farm Airstrip'));
    await tester.pumpAndSettle();
    expect(find.text('Fly from here'), findsNothing);
    expect(find.textContaining('Swanborough Aero Club'), findsOneWidget);
  });
}
