import 'package:flutter/material.dart';

import '../services/nusa_api.dart';
import '../theme/nusa_theme.dart';
import '../theme/tokens.g.dart';

/// Catalogue-wide triage: which herbs are risky with the drugs I take?
class InteractionScreen extends StatefulWidget {
  const InteractionScreen({super.key});

  @override
  State<InteractionScreen> createState() => _InteractionScreenState();
}

class _InteractionScreenState extends State<InteractionScreen> {
  final _api = NusaApi();
  final _controller = TextEditingController(text: 'Warfarin');
  bool _loading = false;
  String? _error;
  List<Map<String, dynamic>> _results = const [];

  @override
  void dispose() {
    _controller.dispose();
    _api.dispose();
    super.dispose();
  }

  Future<void> _check() async {
    final drug = _controller.text.trim();
    if (drug.length < 2) {
      setState(() => _error = 'Tulis nama obat minimal 2 karakter.');
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
      _results = const [];
    });
    try {
      final data = await _api.checkInteractions(drugs: [drug]);
      setState(() {
        _results = (data['results'] as List<dynamic>)
            .cast<Map<String, dynamic>>();
      });
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Tombol Panik Interaksi')),
      body: ListView(
        padding: const EdgeInsets.all(NusaTokens.spacingMd),
        children: [
          TextField(
            controller: _controller,
            decoration: const InputDecoration(
              labelText: 'Obat dokter Anda',
              hintText: 'mis. Warfarin, Amlodipin, Metformin',
            ),
            onSubmitted: (_) => _check(),
          ),
          const SizedBox(height: NusaTokens.spacingSm),
          FilledButton(
            onPressed: _loading ? null : _check,
            child: Text(_loading ? 'Memeriksa…' : 'Periksa interaksi'),
          ),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(top: NusaTokens.spacingSm),
              child: Text(
                _error!,
                style: const TextStyle(color: NusaTokens.colorDangerRed),
              ),
            ),
          const SizedBox(height: NusaTokens.spacingMd),
          for (final r in _results)
            Card(
              child: ListTile(
                title: Text(
                  NusaRisk.labelFor(r['level'] as String? ?? 'TIDAK_DIKETAHUI'),
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    color: NusaRisk.colorFor(r['level'] as String? ?? ''),
                  ),
                ),
                subtitle: Text(
                  (r['detail'] as String? ?? '') + '\n' + (r['action'] as String? ?? ''),
                  style: const TextStyle(fontSize: 11),
                ),
              ),
            ),
          if (!_loading && _results.isEmpty && _error == null)
            const Padding(
              padding: EdgeInsets.only(top: NusaTokens.spacingMd),
              child: Text(
                'Belum ada hasil. Periksa interaksi untuk melihat herbal berisiko.',
                style: TextStyle(fontSize: 12, color: NusaTokens.colorMuted),
              ),
            ),
          const SizedBox(height: NusaTokens.spacingMd),
          const Text(
            'Informasi edukasi, bukan pengganti resep dokter. Darurat: 119.',
            style: TextStyle(fontSize: 10, color: NusaTokens.colorMuted),
          ),
        ],
      ),
    );
  }
}
