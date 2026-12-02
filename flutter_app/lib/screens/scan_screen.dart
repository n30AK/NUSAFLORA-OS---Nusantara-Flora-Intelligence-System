import 'package:flutter/material.dart';

import '../models/scan_result.dart';
import '../services/nusa_api.dart';
import '../theme/nusa_theme.dart';
import '../theme/tokens.g.dart';

/// Herba-Scan, assisted mode: pick a curated species and run the 7-agent
/// pipeline on the server. This keeps the client thin and the safety logic in
/// one audited place.
class ScanScreen extends StatefulWidget {
  const ScanScreen({super.key});

  @override
  State<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends State<ScanScreen> {
  final _api = NusaApi();
  final _drugs = <String>{'Warfarin (Pengencer Darah)'};
  bool _loading = false;
  String? _error;
  ScanResult? _result;

  static const _candidates = <(String, String, String)>[
    ('sp-sambiloto', 'Sambiloto', 'Interaksi warfarin MERAH'),
    ('sp-kunyit', 'Kunyit', 'Antikoagulan MERAH'),
    ('sp-kecubung', 'Kecubung', 'Tanaman beracun'),
    ('sp-kelor', 'Kelor', 'Tekanan darah KUNING'),
  ];

  @override
  void dispose() {
    _api.dispose();
    super.dispose();
  }

  Future<void> _run(String speciesId) async {
    setState(() {
      _loading = true;
      _error = null;
      _result = null;
    });
    try {
      final data = await _api.scanAssisted(
        speciesId: speciesId,
        drugs: _drugs.toList(growable: false),
      );
      setState(() => _result = ScanResult.fromJson(data));
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Herba-Scan AI')),
      body: ListView(
        padding: const EdgeInsets.all(NusaTokens.spacingMd),
        children: [
          Text(
            'Pilih obat dokter Anda, lalu jalankan pipeline 7 agen.',
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const SizedBox(height: NusaTokens.spacingSm),
          Wrap(
            spacing: 6,
            children: [
              for (final d in ['Warfarin', 'Amlodipin', 'Metformin', 'Paracetamol'])
                FilterChip(
                  label: Text(d),
                  selected: _drugs.any((x) => x.startsWith(d)),
                  onSelected: (on) => setState(() {
                    _drugs.removeWhere((x) => x.startsWith(d));
                    if (on) _drugs.add('$d (pilihan)');
                  }),
                ),
            ],
          ),
          const Divider(height: NusaTokens.spacingLg),
          for (final (id, name, note) in _candidates)
            Card(
              child: ListTile(
                title: Text(name, style: const TextStyle(fontWeight: FontWeight.w800)),
                subtitle: Text(note),
                trailing: const Icon(Icons.play_arrow),
                onTap: _loading ? null : () => _run(id),
              ),
            ),
          if (_loading) const Padding(
            padding: EdgeInsets.all(NusaTokens.spacingMd),
            child: Center(child: CircularProgressIndicator()),
          ),
          if (_error != null)
            Card(
              color: NusaTokens.colorDangerSoft,
              child: ListTile(
                leading: const Icon(Icons.error, color: NusaTokens.colorDangerRed),
                title: Text(_error!),
                subtitle: const Text('Pastikan server API berjalan.'),
              ),
            ),
          if (_result != null) _ResultCard(result: _result!),
        ],
      ),
    );
  }
}

class _ResultCard extends StatelessWidget {
  const _ResultCard({required this.result});

  final ScanResult result;

  @override
  Widget build(BuildContext context) {
    final color = NusaRisk.colorFor(result.triageLevel);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Card(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NusaTokens.radiusCard),
            side: BorderSide(color: color, width: 2),
          ),
          child: Padding(
            padding: const EdgeInsets.all(NusaTokens.spacingMd),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(NusaTokens.radiusPill),
                  ),
                  child: Text(
                    NusaRisk.labelFor(result.triageLevel),
                    style: TextStyle(color: color, fontWeight: FontWeight.w800, fontSize: 11),
                  ),
                ),
                const SizedBox(height: NusaTokens.spacingSm),
                Text(
                  result.species.commonName,
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                ),
                Text(
                  '${result.species.scientificName} · ${result.species.family}',
                  style: const TextStyle(fontStyle: FontStyle.italic, fontSize: 12),
                ),
                const SizedBox(height: 4),
                Text(result.triageHeadline, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text(result.species.claimAllowed, style: const TextStyle(fontSize: 12)),
                const SizedBox(height: 4),
                Text(
                  'Keyakinan ${(result.confidence * 100).toStringAsFixed(0)}% · mode ${result.mode}',
                  style: const TextStyle(fontSize: 11, color: NusaTokens.colorMuted),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: NusaTokens.spacingSm),
        Text('Pipeline 7 agen', style: Theme.of(context).textTheme.titleSmall),
        for (final a in result.agents)
          ListTile(
            dense: true,
            leading: Icon(
              a.status == 'block'
                  ? Icons.cancel
                  : a.status == 'warn'
                      ? Icons.warning_amber
                      : Icons.check_circle,
              color: switch (a.status) {
                'block' => NusaTokens.colorDangerRed,
                'warn' => NusaTokens.colorWarningAmber,
                _ => NusaTokens.colorSuccessGreen,
              },
              size: 18,
            ),
            title: Text(a.name, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12)),
            subtitle: Text(a.summary, style: const TextStyle(fontSize: 11)),
          ),
        Padding(
          padding: const EdgeInsets.only(top: NusaTokens.spacingSm),
          child: Text(
            result.disclaimer,
            style: const TextStyle(fontSize: 10, color: NusaTokens.colorMuted),
          ),
        ),
      ],
    );
  }
}
