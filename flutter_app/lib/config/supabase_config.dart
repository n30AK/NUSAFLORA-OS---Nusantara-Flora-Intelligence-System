import 'package:supabase_flutter/supabase_flutter.dart';

/// Konfigurasi Supabase NUSAFLORA OS.
///
/// Kunci di bawah adalah **publishable key** — dirancang untuk publik dan
/// dilindungi Row Level Security. JANGAN pernah menaruh service_role key di app.
///
/// Override saat build:
///   flutter run --dart-define=SUPABASE_URL=... --dart-define=SUPABASE_ANON_KEY=...
class SupabaseConfig {
  static const url = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://emewanoimhpualuegduw.supabase.co',
  );

  static const anonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: 'sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_',
  );

  static Future<void> initialize() async {
    await Supabase.initialize(url: url, anonKey: anonKey);
  }

  static SupabaseClient get client => Supabase.instance.client;
}
