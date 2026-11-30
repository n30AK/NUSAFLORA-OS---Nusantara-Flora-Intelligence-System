import 'package:supabase_flutter/supabase_flutter.dart';

class SupabaseConfig {
  // Project Anda: emewanoimhpualuegduw
  static const url = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://emewanoimhpualuegduw.supabase.co',
  );
  static const anonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: 'GANTI_DENGAN_ANON_PUBLIC_KEY_ANDA',
  );

  static Future<void> initialize() async {
    await Supabase.initialize(url: url, anonKey: anonKey);
  }

  static SupabaseClient get client => Supabase.instance.client;
}
