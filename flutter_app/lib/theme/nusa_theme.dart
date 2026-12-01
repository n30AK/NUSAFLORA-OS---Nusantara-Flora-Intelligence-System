import 'package:flutter/material.dart';
import 'tokens.g.dart';

/// NUSAFLORA theme built exclusively from generated design tokens, so the
/// Flutter client and the web app can never drift on brand colour or spacing.
abstract final class NusaTheme {
  static ThemeData light({bool seniorMode = false}) {
    final base = ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: NusaTokens.colorPrimaryLeaf,
        primary: NusaTokens.colorPrimaryLeaf,
        secondary: NusaTokens.colorAccentGold,
        surface: NusaTokens.colorBgCream,
      ),
      scaffoldBackgroundColor: NusaTokens.colorBgCream,
    );

    return base.copyWith(
      textTheme: base.textTheme.apply(
        fontFamily: NusaTokens.typographyFontFamily,
        // "Mode Mbah": scale the whole type ramp for older users.
        fontSizeFactor: seniorMode ? 1.18 : 1.0,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: NusaTokens.colorPrimaryDeep,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(NusaTokens.radiusCard),
          side: const BorderSide(color: NusaTokens.colorLine),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: NusaTokens.colorPrimaryLeaf,
          foregroundColor: Colors.white,
          minimumSize: const Size.fromHeight(48),
          textStyle: const TextStyle(fontWeight: FontWeight.w800),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NusaTokens.radiusButton),
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(NusaTokens.radiusButton),
          borderSide: const BorderSide(color: NusaTokens.colorLine),
        ),
      ),
    );
  }
}

/// Semantic risk colours — text labels always accompany colour (WCAG 1.4.1).
abstract final class NusaRisk {
  static const merah = NusaTokens.colorDangerRed;
  static const kuning = NusaTokens.colorWarningAmber;
  static const hijau = NusaTokens.colorSuccessGreen;
  static const unknown = NusaTokens.colorMuted;

  static Color colorFor(String level) => switch (level) {
        'MERAH' => merah,
        'KUNING' => kuning,
        'HIJAU' => hijau,
        _ => unknown,
      };

  static String labelFor(String level) => switch (level) {
        'MERAH' => 'MERAH · Bahaya',
        'KUNING' => 'KUNING · Hati-hati',
        'HIJAU' => 'HIJAU · Aman',
        _ => 'Data belum cukup',
      };
}
