import 'dart:math';
import 'dart:io' show Platform;

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:cloud_functions/cloud_functions.dart';

import 'model.dart';

abstract class Store {
  String get mode;
  Future<Json> account();
  Future<Json> beginCheckout(String id) async =>
      throw Exception("Payment provider is not configured.");
  Future<Json> refreshCheckout(String id) async =>
      throw Exception("Payment provider is not configured.");
  Future<void> createAccount(String email, String password) async =>
      throw Exception("Firebase is not configured.");
  Future<void> signIn(String email, String password) async =>
      throw Exception("Firebase is not configured.");
  Future<void> logout() async => throw Exception("Firebase is not configured.");
  Future<void> resetPassword(String email) async =>
      throw Exception("Password reset requires a connected account service.");
  Future<void> updateProfile(String name) async =>
      throw Exception("Profile editing requires a connected account service.");
  Future<void> resendEmail() async =>
      throw Exception("Firebase is not configured.");
  Future<Json> beginIdentity() async =>
      throw Exception("Identity provider is not configured.");
  Future<Json?> flight(Json leg);
  Future<void> reserve(Json outbound, Json? inbound, int people, String key);
  Future<void> registerInterest(
    List<Json> outbound,
    List<Json>? inbound,
    int people,
    String key,
    String email,
    bool consent,
  );
  Future<void> withdrawInterest(String id);
  Future<void> withdrawAircraft(String id);
  Future<List<Json>> ownerMatches();
  Future<List<Json>> interests();
  Future<void> registerAircraft(Json data);
  Future<List<Json>> aircraftInterests();
  Future<List<Json>> bookings();
  Future<void> approve(String id);
}

String requestKey() =>
    '${DateTime.now().microsecondsSinceEpoch}_${Random.secure().nextInt(1 << 30)}';

class DemoStore extends Store {
  final List<Json> _interests = [], _aircraft = [];
  @override
  String get mode => 'Local preview';
  @override
  Future<Json> account() async => {
    'status': 'not_connected',
    'email': null,
    'emailVerified': false,
  };
  @override
  Future<Json?> flight(Json l) async => null;
  @override
  Future<void> reserve(
    Json outbound,
    Json? inbound,
    int people,
    String key,
  ) async => throw Exception('No verified aircraft available.');
  @override
  Future<void> registerInterest(
    List<Json> out,
    List<Json>? back,
    int n,
    String key,
    String email,
    bool consent,
  ) async {
    validateInterestOptions(out, back, n);
    if (!consent || !RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(email)) {
      throw Exception('Contact email and consent are required.');
    }
    if (!_interests.any((b) => b['id'] == key)) {
      _interests.insert(0, {
        'outbound': out,
        'inbound': back,
        'passengers': n,
        'id': key,
        'status': 'interest',
        'contactEmail': email.trim().toLowerCase(),
        'contactConsent': consent,
        'createdAt': DateTime.now().toIso8601String(),
      });
    }
  }

  @override
  Future<List<Json>> interests() async => List.of(_interests);
  @override
  Future<void> withdrawInterest(String id) async {
    _interests.removeWhere((r) => r['id'] == id);
  }

  @override
  Future<void> withdrawAircraft(String id) async {
    _aircraft.removeWhere((r) => r['id'] == id);
  }

  @override
  Future<List<Json>> ownerMatches() async =>
      localOwnerMatches(_interests, _aircraft);

  @override
  Future<void> registerAircraft(Json data) async {
    _aircraft.removeWhere((a) => a['registration'] == data['registration']);
    _aircraft.insert(0, {
      ...data,
      'status': 'pending_verification',
      'id': data['registration'],
      'locationReportedAt': DateTime.now().toIso8601String(),
    });
  }

  @override
  Future<List<Json>> aircraftInterests() async => List.of(_aircraft);
  @override
  Future<List<Json>> bookings() async => [];
  @override
  Future<void> approve(String id) async =>
      throw Exception('No verified aircraft available.');
}

class FirebaseStore extends Store {
  final FirebaseFirestore db;
  final FirebaseFunctions functions;
  final FirebaseAuth auth;
  String get uid => auth.currentUser!.uid;
  FirebaseStore(this.db, this.functions, this.auth);
  @override
  String get mode => emulatorMode ? 'Firebase emulator' : 'Firebase connected';
  final bool emulatorMode = const bool.fromEnvironment(
    'FIREBASE_USE_EMULATORS',
  );
  static Future<FirebaseStore> connect() async {
    const project = String.fromEnvironment('FIREBASE_PROJECT_ID');
    const key = String.fromEnvironment('FIREBASE_API_KEY');
    const appId = String.fromEnvironment('FIREBASE_APP_ID');
    const sender = String.fromEnvironment('FIREBASE_MESSAGING_SENDER_ID');
    const emulator = bool.fromEnvironment('FIREBASE_USE_EMULATORS');
    const configuredHost = String.fromEnvironment('FIREBASE_EMULATOR_HOST');
    final host = configuredHost.isNotEmpty
        ? configuredHost
        : Platform.isAndroid
        ? '10.0.2.2'
        : '127.0.0.1';
    if ([project, key, appId, sender].any((v) => v.isEmpty)) {
      throw StateError(
        'Firebase requires project ID, API key, platform app ID and messaging sender ID.',
      );
    }
    if (Firebase.apps.isEmpty) {
      await Firebase.initializeApp(
        options: const FirebaseOptions(
          apiKey: key,
          appId: appId,
          messagingSenderId: sender,
          projectId: project,
        ),
      );
    }
    final auth = FirebaseAuth.instance,
        db = FirebaseFirestore.instance,
        functions = FirebaseFunctions.instanceFor(region: 'europe-west2');
    if (emulator) {
      await auth.useAuthEmulator(host, 9099);
      db.useFirestoreEmulator(host, 8080);
      functions.useFunctionsEmulator(host, 5001);
    }
    if (auth.currentUser == null) await auth.signInAnonymously();
    return FirebaseStore(db, functions, auth);
  }

  @override
  Future<Json> beginCheckout(String id) async {
    final r = await functions.httpsCallable('beginCheckout').call({
      'bookingId': id,
    });
    return Map<String, dynamic>.from(r.data as Map);
  }

  @override
  Future<Json> refreshCheckout(String id) async {
    final r = await functions.httpsCallable('refreshCheckout').call({
      'bookingId': id,
    });
    return Map<String, dynamic>.from(r.data as Map);
  }

  @override
  Future<Json> account() async {
    await auth.currentUser!.reload();
    final u = auth.currentUser!;
    await u.getIdToken(true);
    return {
      'email': u.email,
      'emailVerified': u.emailVerified,
      'displayName': u.displayName,
    };
  }

  @override
  Future<void> createAccount(String email, String password) async {
    if (!auth.currentUser!.isAnonymous) {
      throw Exception('You already have an account.');
    }
    await auth.currentUser!.linkWithCredential(
      EmailAuthProvider.credential(email: email, password: password),
    );
    await auth.currentUser!.sendEmailVerification();
  }

  @override
  Future<void> signIn(String email, String password) async {
    await auth.signInWithEmailAndPassword(email: email, password: password);
  }

  @override
  Future<void> logout() async {
    await auth.signOut();
    await auth.signInAnonymously();
  }

  @override
  Future<void> resetPassword(String email) =>
      auth.sendPasswordResetEmail(email: email);

  @override
  Future<void> updateProfile(String name) async {
    final user = auth.currentUser;
    if (user == null || user.isAnonymous) throw StateError("Sign in first.");
    await user.updateDisplayName(name);
  }

  @override
  Future<void> resendEmail() async {
    await auth.currentUser!.sendEmailVerification();
  }

  @override
  Future<Json> beginIdentity() async {
    final r = await functions.httpsCallable('beginIdentityVerification').call();
    return Map<String, dynamic>.from(r.data as Map);
  }

  @override
  Future<Json?> flight(Json leg) async {
    final s = await db.collection('flights').doc(flightId(leg)).get();
    final f = s.data();
    return isVerifiedOffer(f) ? f : null;
  }

  @override
  Future<void> reserve(
    Json outbound,
    Json? inbound,
    int people,
    String key,
  ) async {
    await functions.httpsCallable('reserveJourney').call({
      'outbound': outbound,
      'inbound': inbound,
      'passengers': people,
      'requestId': key,
    });
  }

  @override
  Future<void> registerInterest(
    List<Json> out,
    List<Json>? back,
    int people,
    String key,
    String email,
    bool consent,
  ) async {
    await functions.httpsCallable('registerInterest').call({
      'outbound': out,
      'inbound': back,
      'passengers': people,
      'requestId': key,
      'contactEmail': email,
      'contactConsent': consent,
    });
  }

  @override
  Future<void> withdrawInterest(String id) async {
    await functions.httpsCallable('withdrawInterest').call({'id': id});
  }

  @override
  Future<void> withdrawAircraft(String id) async {
    await functions.httpsCallable('withdrawAircraftInterest').call({'id': id});
  }

  @override
  Future<List<Json>> ownerMatches() async {
    final r = await functions.httpsCallable('ownerMatches').call();
    return (r.data['matches'] as List)
        .map((m) => Map<String, dynamic>.from(m as Map))
        .toList();
  }

  @override
  Future<List<Json>> interests() async {
    final s = await db
        .collection('interests')
        .where('uid', isEqualTo: uid)
        .get();
    return s.docs.map((d) => {...d.data(), 'id': d.id}).toList();
  }

  @override
  Future<void> registerAircraft(Json data) async {
    await functions.httpsCallable('registerAircraftInterest').call(data);
  }

  @override
  Future<List<Json>> aircraftInterests() async {
    final s = await db
        .collection('aircraftInterests')
        .where('uid', isEqualTo: uid)
        .get();
    return s.docs.map((d) => {...d.data(), 'id': d.id}).toList();
  }

  @override
  Future<List<Json>> bookings() async {
    final ss = await db
        .collection('bookings')
        .where('uid', isEqualTo: uid)
        .get();
    return Future.wait(
      ss.docs.map((d) async {
        final b = d.data();
        final fs = await Future.wait(
          (b['flightIds'] as List).map(
            (id) async =>
                (await db.collection('flights').doc(id as String).get())
                    .data()!,
          ),
        );
        return {
          ...b,
          'id': d.id,
          'flights': fs,
          'status': bookingStatus(fs, b['paymentStatus'] as String?),
        };
      }),
    );
  }

  @override
  Future<void> approve(String id) async {
    await functions.httpsCallable('approveFullFlight').call({'flightId': id});
  }
}
