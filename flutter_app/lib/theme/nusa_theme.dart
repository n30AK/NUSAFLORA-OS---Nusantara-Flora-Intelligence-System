import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class NusaColors {
  static const primaryDeep = Color(0xFF0B3D2E);
  static const primaryLeaf = Color(0xFF1B7A4D);
  static const accentGold = Color(0xFFC9A86A);
  static const bgCream = Color(0xFFF7F8F5);
  static const dangerRed = Color(0xFFDC2626);
  static const warningAmber = Color(0xFFF59E0B);
}

class NusaTheme {
  static ThemeData get light => ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: NusaColors.bgCream,
    colorScheme: ColorScheme.fromSeed(
      seedColor: NusaColors.primaryLeaf,
      primary: NusaColors.primaryLeaf,
      secondary: NusaColors.accentGold,
    ),
    textTheme: GoogleFonts.plusJakartaSansTextTheme(),
    appBarTheme: const AppBarTheme(
      backgroundColor: NusaColors.primaryDeep,
      foregroundColor: Colors.white,
      elevation: 0,
    ),
    floatingActionButtonTheme: const FloatingActionButtonThemeData(
      backgroundColor: NusaColors.primaryLeaf,
      foregroundColor: Colors.white,
    ),
  );
}
