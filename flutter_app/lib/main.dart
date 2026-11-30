import 'package:flutter/material.dart';
import 'config/supabase_config.dart';
import 'theme/nusa_theme.dart';
import 'screens/home_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SupabaseConfig.initialize();
  runApp(const NusaFloraApp());
}

class NusaFloraApp extends StatelessWidget {
  const NusaFloraApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'NUSAFLORA OS',
      debugShowCheckedModeBanner: false,
      theme: NusaTheme.light,
      home: const HomeScreen(),
    );
  }
}
