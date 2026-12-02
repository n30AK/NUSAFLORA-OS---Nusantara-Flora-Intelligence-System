import 'package:flutter/material.dart';

import 'screens/home_screen.dart';
import 'theme/nusa_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const NusaFloraApp());
}

/// NUSAFLORA OS reference client.
///
/// The web app (see repository root) is the production surface; this client
/// consumes the same HTTP API and design tokens (lib/theme/tokens.g.dart is
/// generated from design-tokens/tokens.json).
class NusaFloraApp extends StatelessWidget {
  const NusaFloraApp({super.key, this.seniorMode = false});

  /// "Mode Mbah" — larger type ramp for older users.
  final bool seniorMode;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'NUSAFLORA OS',
      debugShowCheckedModeBanner: false,
      theme: NusaTheme.light(seniorMode: seniorMode),
      home: const HomeScreen(),
    );
  }
}
