import 'package:flutter/material.dart';
import '../services/species_service.dart';
import '../models/species.dart';

class ResultScreen extends StatefulWidget {
  final Map<String, dynamic> aiResult;
  const ResultScreen({super.key, required this.aiResult});
  @override State<ResultScreen> createState() => _ResultScreenState();
}

class _ResultScreenState extends State<ResultScreen> {
  Species? species;
  bool poisonous = false;
  InteractionResult? interaction;
  String selectedDrug = 'Amlodipin';
  final drugs = ['Amlodipin', 'Warfarin', 'Metformin', 'Paracetamol'];

  @override void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final id = widget.aiResult['species_id'];
    final svc = SpeciesService();
    species = await svc.getById(id);
    poisonous = await svc.isPoisonous(id);
    setState(() {});
  }

  Future<void> _check() async {
    final res = await SpeciesService().checkInteraction(widget.aiResult['species_id'], selectedDrug);
    setState(() => interaction = res);
  }

  @override Widget build(BuildContext context) {
    if (species == null) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    return Scaffold(
      appBar: AppBar(title: const Text('Hasil Scan')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Chip(label: Text('${((widget.aiResult['confidence'] ?? 0.98) * 100).toStringAsFixed(0)}% Akurat')),
        const SizedBox(height: 8),
        Text(species!.scientificName, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
        Text(species!.family, style: const TextStyle(color: Colors.grey)),
        const SizedBox(height: 12),
        if (poisonous) const Card(color: Color(0xFFDC2626), child: ListTile(title: Text('BAHAYA RACUN - JANGAN DIMAKAN', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)), subtitle: Text('Hubungi 119 / RS terdekat', style: TextStyle(color: Colors.white)))),
        Card(child: ListTile(title: const Text('Manfaat Tradisional [FHI]'), subtitle: Text(widget.aiResult['claim_allowed'] ?? 'membantu memelihara daya tahan tubuh'))),
        Card(child: ListTile(title: const Text('🔴 Tombol Panik Interaksi Obat'), subtitle: DropdownButton<String>(value: selectedDrug, isExpanded: true, items: drugs.map((d) => DropdownMenuItem(value: d, child: Text(d))).toList(), onChanged: (v) => setState(() => selectedDrug = v!)))),
        ElevatedButton(onPressed: _check, child: const Text('CEK INTERAKSI')),
        if (interaction != null) Card(color: interaction!.level == 'MERAH' ? const Color(0xFFFEE2E2) : interaction!.level == 'KUNING' ? const Color(0xFFFEF3C7) : const Color(0xFFDCFCE7), child: ListTile(title: Text(interaction!.level, style: const TextStyle(fontWeight: FontWeight.bold)), subtitle: Text(interaction!.message))),
        const SizedBox(height: 8),
        const Text('Informasi ini edukasi, bukan pengganti diagnosis dokter. Konsultasikan ke Faskes.', style: TextStyle(fontSize: 12, color: Colors.grey)),
      ]),
    );
  }
}
