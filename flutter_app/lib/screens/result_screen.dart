import 'package:flutter/material.dart';
import '../models/codex.dart';
import '../theme/nusa_theme.dart';

class ResultScreen extends StatelessWidget {
  final ScanResult result;

  const ResultScreen({super.key, required this.result});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Hasil 7 Agen')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (result.mode == 'demo')
            const Card(
              color: Color(0xFFFEF3C7),
              child: ListTile(
                leading: Icon(Icons.science_outlined, color: Color(0xFF92400E)),
                title: Text('MODE DEMO',
                    style: TextStyle(
                        fontWeight: FontWeight.bold, color: Color(0xFF92400E))),
                subtitle: Text(
                  'Kandidat berasal dari Codex, bukan dari analisis gambar. '
                  'Konfirmasi manual wajib.',
                  style: TextStyle(fontSize: 12),
                ),
              ),
            )
          else if (result.mode == 'offline')
            Card(
              color: const Color(0xFFFEE2E2),
              child: ListTile(
                leading: const Icon(Icons.wifi_off, color: NusaColors.dangerRed),
                title: const Text('Layanan AI tidak terjangkau'),
                subtitle: Text(result.message ?? 'Periksa koneksi internet.'),
              ),
            ),

          if (result.message != null && result.mode == 'demo')
            Card(child: ListTile(title: Text(result.message!))),

          _verdictCard(),
          const SizedBox(height: 4),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Laporan 7 agen',
                      style:
                          TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                  const Divider(height: 18),
                  if (result.agents.isEmpty)
                    const Text('Tidak ada laporan agen.',
                        style: TextStyle(fontSize: 12, color: Colors.grey))
                  else
                    ...result.agents.map((a) => Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(_agentIcon(a.status),
                                  style: const TextStyle(fontSize: 14)),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(a.agent,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.bold,
                                            fontSize: 12.5)),
                                    Text(a.note,
                                        style: const TextStyle(
                                            fontSize: 11.5,
                                            color: Colors.grey,
                                            height: 1.45)),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        )),
                ],
              ),
            ),
          ),

          if (result.interaction != null) _interactionCard(result.interaction!),

          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Sitasi pendukung (${result.citations.length})',
                      style: const TextStyle(
                          fontWeight: FontWeight.bold, fontSize: 15)),
                  const Divider(height: 18),
                  if (result.citations.isEmpty)
                    const Text('Tidak ada sitasi.',
                        style: TextStyle(fontSize: 12, color: Colors.grey))
                  else
                    ...result.citations.map((c) => Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(c.title,
                                  style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.bold)),
                              Text(
                                '${c.author ?? '—'}${c.year != null ? ' · ${c.year}' : ''}'
                                ' · ${c.tierLabel}',
                                style: const TextStyle(
                                    fontSize: 11, color: Colors.grey),
                              ),
                            ],
                          ),
                        )),
                ],
              ),
            ),
          ),

          Text(result.disclaimer,
              style: const TextStyle(fontSize: 11, color: Colors.grey)),
          if (result.runId != null)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Text('Audit run: ${result.runId}',
                  style: const TextStyle(fontSize: 10, color: Colors.grey)),
            ),
          const SizedBox(height: 20),
        ],
      ),
    );
  }

  Widget _verdictCard() {
    final color = switch (result.verdict) {
      'MERAH' => const Color(0xFFFEE2E2),
      'KUNING' => const Color(0xFFFEF3C7),
      'BLOKIR' => const Color(0xFFFEF3C7),
      _ => const Color(0xFFDCFCE7),
    };
    final label = switch (result.verdict) {
      'MERAH' => '🔴 JANGAN DIPAKAI BERSAMA OBAT INI',
      'KUNING' => '🟡 HATI-HATI — KONSULTASIKAN',
      'BLOKIR' => '⛔ KLAIM DIBLOKIR',
      _ => '🟢 RELATIF AMAN (BUKAN JAMINAN)',
    };
    final confidence = (result.confidence * 100).toStringAsFixed(0);

    return Card(
      color: color,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label,
                style: const TextStyle(
                    fontWeight: FontWeight.bold, fontSize: 14.5)),
            const SizedBox(height: 8),
            Text(result.claimNote,
                style: const TextStyle(fontSize: 12.5, height: 1.45)),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                _chip('Keyakinan $confidence%'),
                if (result.blocked) _chip('Klaim diblokir agen'),
                if (result.needsManualConfirmation)
                  _chip('Perlu konfirmasi manual'),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _interactionCard(InteractionResult r) {
    final color = switch (r.level) {
      'MERAH' => const Color(0xFFFEE2E2),
      'KUNING' => const Color(0xFFFEF3C7),
      'HIJAU' => const Color(0xFFDCFCE7),
      _ => const Color(0xFFE5E7EB),
    };
    return Card(
      color: color,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Interaksi obat: ${r.level}',
                style: const TextStyle(
                    fontWeight: FontWeight.bold, fontSize: 14.5)),
            const SizedBox(height: 6),
            ...r.findings.map((f) => Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Text('• $f', style: const TextStyle(fontSize: 12)),
                )),
            if (r.sources.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(
                    'Sumber: ${r.sources.map((s) => s['id']).join(', ')}',
                    style:
                        const TextStyle(fontSize: 10.5, color: Colors.grey)),
              ),
          ],
        ),
      ),
    );
  }

  Widget _chip(String text) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(text, style: const TextStyle(fontSize: 10.5)),
      );

  String _agentIcon(String status) => switch (status) {
        'ok' => '✅',
        'warn' => '⚠️',
        _ => '⛔',
      };
}
