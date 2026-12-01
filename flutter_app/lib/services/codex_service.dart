import '../config/supabase_config.dart';
import '../models/codex.dart';

/// Semua baca Codex lewat RPC Postgres (security definer, RLS-friendly).
/// Klien tidak pernah menulis logika medis — itu tanggung jawab database.
class CodexService {
  final _client = SupabaseConfig.client;

  Future<List<FloraSummary>> search(
    String query, {
    String? kingdom,
    bool toxicOnly = false,
    int limit = 30,
  }) async {
    final rows = await _client.rpc('codex_search', params: {
      'q': query.trim().isEmpty ? null : query.trim(),
      'kingdom': kingdom,
      'toxic_only': toxicOnly,
      'max_rows': limit,
    });
    return (rows as List)
        .map((e) => FloraSummary.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<FloraDetail?> detail(String id) async {
    final row = await _client.rpc('codex_detail', params: {'p_id': id});
    if (row == null) return null;
    return FloraDetail.fromJson(row as Map<String, dynamic>);
  }

  Future<InteractionResult> checkInteraction(String floraId, String drug) async {
    final row = await _client.rpc('codex_interaction', params: {
      'p_flora_id': floraId,
      'p_drug': drug,
    });
    return InteractionResult.fromJson(row as Map<String, dynamic>);
  }

  Future<CodexStats?> stats() async {
    final row = await _client.rpc('codex_stats');
    if (row == null) return null;
    return CodexStats.fromJson(row as Map<String, dynamic>);
  }

  Future<Map<String, int>> kingdomIndex() async {
    final rows = await _client.rpc('codex_kingdom_index');
    final out = <String, int>{};
    for (final row in (rows as List)) {
      final m = row as Map<String, dynamic>;
      out[(m['kingdom'] ?? '') as String] = (m['flora_count'] ?? 0) as int;
    }
    return out;
  }
}
