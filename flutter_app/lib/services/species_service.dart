import '../config/supabase_config.dart';
import '../models/species.dart';

class SpeciesService {
  final client = SupabaseConfig.client;

  Future<List<Species>> search(String q) async {
    final res = await client
        .from('species_core')
        .select()
        .ilike('scientific_name', '%$q%')
        .eq('verification_status', 'published')
        .limit(20);
    return (res as List).map((e) => Species.fromJson(e)).toList();
  }

  Future<Species?> getById(String id) async {
    final res = await client.from('species_core').select().eq('species_id', id).maybeSingle();
    if (res == null) return null;
    return Species.fromJson(res);
  }

  Future<bool> isPoisonous(String speciesId) async {
    final res = await client.from('kingdom_venenum').select().eq('species_id', speciesId).maybeSingle();
    return res != null;
  }

  Future<InteractionResult> checkInteraction(String speciesId, String drug) async {
    final res = await client.from('toxicology').select().eq('species_id', speciesId).maybeSingle();
    if (res == null) {
      return InteractionResult('HIJAU', 'Tidak ada data interaksi tercatat. Tetap konsultasikan ke dokter/apoteker. Informasi ini edukasi, bukan pengganti dokter.');
    }
    final interactions = res['interaction_with_drug'] as Map<String, dynamic>? ?? {};
    for (var entry in interactions.entries) {
      if (drug.toLowerCase().contains(entry.key.toLowerCase())) {
        final val = entry.value.toString();
        if (val.contains('MERAH')) return InteractionResult('MERAH', val);
        if (val.contains('KUNING')) return InteractionResult('KUNING', val);
        return InteractionResult('HIJAU', val);
      }
    }
    return InteractionResult('HIJAU', 'Relatif aman untuk obat ini berdasarkan data saat ini. Tetap ikuti dosis anjuran.');
  }
}
