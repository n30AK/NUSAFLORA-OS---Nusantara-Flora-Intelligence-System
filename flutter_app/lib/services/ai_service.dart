import 'dart:convert';
import '../config/supabase_config.dart';
import '../models/codex.dart';

/// Klien edge function `ai-scan` (7 agen).
///
/// Catatan penting: bila model visi belum dipasang di project, fungsi akan
/// menjawab `mode: demo` dengan confidence rendah. Jangan pernah menampilkan
/// hasil demo sebagai "98% akurat".
class AIService {
  Future<ScanResult> scan({
    String? imageBase64,
    String? hint,
    String? drug,
  }) async {
    try {
      final res = await SupabaseConfig.client.functions.invoke(
        'ai-scan',
        body: {
          if (imageBase64 != null) 'image_base64': imageBase64,
          if (hint != null) 'hint': hint,
          if (drug != null) 'drug': drug,
        },
      );
      final data = res.data;
      final map = data is String
          ? jsonDecode(data) as Map<String, dynamic>
          : data as Map<String, dynamic>;
      return ScanResult.fromJson(map);
    } catch (e) {
      return ScanResult(
        mode: 'offline',
        confidence: 0,
        needsManualConfirmation: true,
        verdict: 'BLOKIR',
        blocked: true,
        claimNote: 'Tidak dapat menghubungi layanan AI. Periksa koneksi internet.',
        agents: const [],
        citations: const [],
        message: e.toString(),
        disclaimer:
            'Informasi edukasi, bukan pengganti diagnosis dokter. Konsultasikan ke tenaga kesehatan.',
      );
    }
  }

  /// Uji pipeline tanpa foto (dipakai tombol demo di layar scan).
  Future<ScanResult> scanByHint(String hint, {String? drug}) =>
      scan(hint: hint, drug: drug);
}
