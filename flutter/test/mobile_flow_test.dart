import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:skypool/main.dart';
import 'package:skypool/model.dart';
import 'package:skypool/store.dart';

Catalog fixture() => Catalog(
  [
    {'id': 'ESH', 'city': 'Shoreham', 'name': 'Brighton City', 'icao': 'EGKA'},
    {
      'id': 'NQY',
      'city': 'Newquay',
      'name': 'Cornwall Airport',
      'icao': 'EGHQ',
    },
    {'id': 'BRS', 'city': 'Bristol', 'name': 'Bristol Airport', 'icao': 'EGGD'},
  ],
  ['Morning', 'Midday', 'Afternoon', 'Evening'],
);

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  testWidgets(
    'phone layout supports airport alternatives and account settings',
    (tester) async {
      tester.view.physicalSize = const Size(360, 780);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(SkyPool(catalog: fixture(), store: DemoStore()));
      await tester.pumpAndSettle();
      final from = find.text('Shoreham');
      await tester.ensureVisible(from);
      await tester.tap(from);
      await tester.pumpAndSettle();
      await tester.tap(find.text('Bristol'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Apply selection (2)'));
      await tester.pumpAndSettle();
      expect(
        find.text('2 route options · one interest request'),
        findsOneWidget,
      );
      await tester.tap(find.text('Account'));
      await tester.pumpAndSettle();
      expect(find.text('Forgot password?'), findsOneWidget);
      final contrast = find.text('Higher contrast');
      await tester.ensureVisible(contrast);
      await tester.tap(contrast);
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      await tester.tap(find.text('Travel'));
      await tester.pumpAndSettle();
      expect(
        find.text('2 route options · one interest request'),
        findsOneWidget,
      );
    },
  );

  test(
    'demo stores one interest with multiple routes and time windows',
    () async {
      final store = DemoStore();
      final date = dateText(DateTime.now().add(const Duration(days: 1)));
      final out = <Json>[
        {
          'from': 'ESH',
          'to': 'NQY',
          'date': date,
          'slot': null,
          'slots': [0, 2],
        },
        {
          'from': 'BRS',
          'to': 'NQY',
          'date': date,
          'slot': null,
          'slots': [0, 2],
        },
      ];
      await store.registerInterest(
        out,
        null,
        2,
        'test-key-123',
        'test@example.invalid',
        true,
      );
      final records = await store.interests();
      expect(records.length, 1);
      expect(interestLegs(records.single['outbound']).length, 2);
      expect(
        interestTimeLabels(fixture(), records.single['outbound']),
        'Morning, Afternoon',
      );
    },
  );
}
