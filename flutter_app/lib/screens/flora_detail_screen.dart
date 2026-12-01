import 'package:flutter/material.dart';
import '../models/codex.dart';
import '../services/codex_service.dart';
import '../theme/nusa_theme.dart';

class FloraDetailScreen extends StatefulWidget {
  final String floraId;
  final String title;

  const FloraDetailScreen({super.key, required this.floraId, required this.title});

  @override
  State<FloraDetailScreen> createState() => _FloraDetailScreenState();
}

class _FloraDetailScreenState extends State<FloraDetailScreen> {
  final _codex = CodexService();
  static const _drugs = <String>[
    'Warfarin (Pengencer Darah)',
    'Amlodipin (Darah Tinggi)',
    'Metformin (Diabetes)',
    'Parasetamol',
    'Diazepam (Sedatif)',
  ];

  FloraDetail? _detail;
  InteractionResult? _interaction;
  String _drug = _drugs.first;
  bool _loading = true;
  bool _checking = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final detail = await _codex.detail(widget.floraId);
      if (!mounted) return;
      setState(() {
        _detail = detail;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Gagal memuat detail flora.';
        _loading = false;
      });
    }
  }

  Future<void> _check() async {
    setState(() => _checking = true);
    try {
      final result = await _codex.checkInteraction(widget.floraId, _drug);
      if (!mounted) return;
      setState(() => _interaction = result);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _interaction = InteractionResult(
          level: 'TIDAK_DIKETAHUI',
          drug: _drug,
          drugClass: '',
          findings: ['Gagal menghubungi server. Periksa koneksi internet.'],
          sources: const [],
          disclaimer: '',
        );
      });
    } finally {
      if (mounted) setState(() => _checking = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.title)),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : _buildContent(_detail!),
    );
  }

  Widget _buildContent(FloraDetail d) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          color: d.toxic ? const Color(0xFFFEE2E2) : null,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(d.commonName,
                              style: const TextStyle(
                                  fontSize: 22, fontWeight: FontWeight.bold)),
                          Text(d.scientificName,
                              style: const TextStyle(
                                  fontStyle: FontStyle.italic,
                                  fontSize: 12.5,
                                  color: Colors.grey)),
                        ],
                      ),
                    ),
                    Container(
                      padding:
                          const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: d.toxic
                            ? NusaColors.dangerRed
                            : const Color(0xFFDCFCE7),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        d.toxic ? 'TOKSIK' : 'TERVERIFIKASI',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          color: d.toxic ? Colors.white : const Color(0xFF166534),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    _pill(d.family),
                    ...d.kingdoms.map(_pill),
                    if (d.partsUsed.isNotEmpty) _pill('Bagian: ${d.partsUsed.join(', ')}'),
                  ],
                ),
                if (d.localNames.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Text('Nama lokal: ${d.localNames.join(', ')}',
                      style: const TextStyle(fontSize: 12, color: Colors.grey)),
                ],
              ],
            ),
          ),
        ),

        if (d.toxic)
          Card(
            color: const Color(0xFFFEE2E2),
            child: const ListTile(
              leading: Icon(Icons.warning_amber, color: NusaColors.dangerRed),
              title: Text('JANGAN DIKONSUMSI',
                  style: TextStyle(
                      fontWeight: FontWeight.bold, color: Color(0xFF991B1B))),
              subtitle: Text('Hubungi 119 / IGD terdekat bila tertelan. '
                  'Jangan paksa muntah.'),
            ),
          )
        else
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Manfaat yang boleh diklaim',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                  const SizedBox(height: 6),
                  Text(d.claimAllowed.isEmpty
                      ? 'Belum ada klaim terverifikasi.'
                      : d.claimAllowed),
                  if (d.doseNote.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text('Dosis: ${d.doseNote}',
                        style: const TextStyle(fontSize: 12, color: Colors.grey)),
                  ],
                  if (d.contraindications.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text('Jangan dipakai bila: ${d.contraindications.join(', ')}',
                        style: const TextStyle(
                            fontSize: 12, color: NusaColors.dangerRed)),
                  ],
                ],
              ),
            ),
          ),

        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('🔴 Tombol Panik Interaksi Obat',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                const SizedBox(height: 4),
                const Text('Pilih obat yang sedang Anda konsumsi.',
                    style: TextStyle(fontSize: 12, color: Colors.grey)),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  value: _drug,
                  isExpanded: true,
                  decoration: InputDecoration(
                    border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12)),
                    contentPadding:
                        const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  ),
                  items: _drugs
                      .map((d2) => DropdownMenuItem(value: d2, child: Text(d2)))
                      .toList(),
                  onChanged: (v) => setState(() => _drug = v ?? _drugs.first),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: NusaColors.dangerRed,
                      foregroundColor: Colors.white,
                    ),
                    onPressed: _checking ? null : _check,
                    child: Text(_checking ? 'MEMERIKSA…' : 'CEK INTERAKSI'),
                  ),
                ),
                if (_interaction != null) ...[
                  const SizedBox(height: 12),
                  _interactionCard(_interaction!),
                ],
              ],
            ),
          ),
        ),

        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Sitasi (${d.citations.length})',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                const SizedBox(height: 2),
                Text('${d.peerReviewCount} telaah sejawat · '
                    '${d.certificates.length} sertifikat',
                    style: const TextStyle(fontSize: 11, color: Colors.grey)),
                const Divider(height: 20),
                if (d.citations.isEmpty)
                  const Text('Belum ada sitasi tersimpan.',
                      style: TextStyle(fontSize: 12, color: Colors.grey))
                else
                  ...d.citations.map((c) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(c.title,
                                style: const TextStyle(
                                    fontWeight: FontWeight.bold, fontSize: 13)),
                            Text(
                              '${c.author ?? '—'}${c.year != null ? ' · ${c.year}' : ''}'
                              '${c.publisher != null ? ' · ${c.publisher}' : ''}',
                              style: const TextStyle(
                                  fontSize: 11, color: Colors.grey),
                            ),
                            const SizedBox(height: 4),
                            Text(c.tierLabel,
                                style: const TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.bold,
                                    color: Color(0xFF1E40AF))),
                            if (c.claim != null && c.claim!.isNotEmpty)
                              Text(c.claim!,
                                  style: const TextStyle(
                                      fontSize: 11.5, color: Colors.black87)),
                          ],
                        ),
                      )),
              ],
            ),
          ),
        ),

        Text(d.disclaimer,
            style: const TextStyle(fontSize: 11, color: Colors.grey)),
        const SizedBox(height: 24),
      ],
    );
  }

  Widget _interactionCard(InteractionResult r) {
    final bg = switch (r.level) {
      'MERAH' => const Color(0xFFFEE2E2),
      'KUNING' => const Color(0xFFFEF3C7),
      'HIJAU' => const Color(0xFFDCFCE7),
      _ => const Color(0xFFE5E7EB),
    };
    final emoji = switch (r.level) {
      'MERAH' => '🔴',
      'KUNING' => '🟡',
      'HIJAU' => '🟢',
      _ => '⚪',
    };
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(14)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('$emoji ${r.level}',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
          const SizedBox(height: 6),
          ...r.findings.map((f) => Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: Text('• $f', style: const TextStyle(fontSize: 12)),
              )),
          if (r.sources.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text('Sumber: ${r.sources.map((s) => s['id']).join(', ')}',
                style: const TextStyle(fontSize: 10.5, color: Colors.grey)),
          ],
          if (r.disclaimer.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(r.disclaimer,
                style: const TextStyle(fontSize: 10.5, color: Colors.grey)),
          ],
        ],
      ),
    );
  }

  Widget _pill(String text) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
        decoration: BoxDecoration(
          color: const Color(0xFFEEF4F0),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(text,
            style: const TextStyle(
                fontSize: 10.5,
                fontWeight: FontWeight.bold,
                color: NusaColors.primaryDeep)),
      );
}
