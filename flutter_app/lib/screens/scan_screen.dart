import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../models/codex.dart';
import '../services/ai_service.dart';
import '../theme/nusa_theme.dart';
import 'result_screen.dart';

class ScanScreen extends StatefulWidget {
  const ScanScreen({super.key});

  @override
  State<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends State<ScanScreen> {
  final _picker = ImagePicker();
  final _ai = AIService();

  static const _agents = <String>[
    'BotaniVision',
    'Farmakologi',
    'Toksikologi',
    'Regulasi BPOM',
    'Formulasi',
    'Bahasa Budaya',
    'Detektor Hoax',
  ];

  static const _drugs = <String>[
    'Tanpa cek obat',
    'Warfarin (Pengencer Darah)',
    'Amlodipin (Darah Tinggi)',
    'Metformin (Diabetes)',
    'Parasetamol',
    'Diazepam (Sedatif)',
  ];

  static const _demoHints = <String>[
    'Sambiloto', 'Kunyit', 'Temulawak', 'Jahe Merah', 'Kelor', 'Kecubung', 'Jarak Pagar',
  ];

  bool _loading = false;
  int _visibleAgents = 0;
  String _drug = _drugs.first;

  @override
  void dispose() {
    super.dispose();
  }

  String? get _drugArg => _drug == _drugs.first ? null : _drug;

  Future<void> _run({String? imageBase64, String? hint}) async {
    setState(() {
      _loading = true;
      _visibleAgents = 0;
    });

    // Animasi progres agen selama menunggu jawaban server.
    final timer = Stream<int>.periodic(
      const Duration(milliseconds: 400),
      (i) => i + 1,
    ).take(_agents.length).listen((i) {
      if (!mounted) return;
      setState(() {
        if (i > _visibleAgents) _visibleAgents = i;
      });
    });

    final result = await _ai.scan(
      imageBase64: imageBase64,
      hint: hint,
      drug: _drugArg,
    );
    await timer.cancel();

    if (!mounted) return;
    setState(() {
      _loading = false;
      _visibleAgents = _agents.length;
    });
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => ResultScreen(result: result)),
    );
  }

  Future<void> _pickAndScan(ImageSource source) async {
    try {
      final file = await _picker.pickImage(source: source, maxWidth: 1024);
      if (file == null) return;
      final bytes = await File(file.path).readAsBytes();
      await _run(imageBase64: base64Encode(bytes));
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Kamera/galeri tidak tersedia: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Herba-Scan AI')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text(
            '7 agen bekerja: identifikasi, klaim, toksikologi, regulasi, '
            'formulasi, budaya, dan deteksi hoax.',
            style: TextStyle(fontSize: 12.5, color: Colors.grey),
          ),
          const SizedBox(height: 12),
          Container(
            height: 220,
            decoration: BoxDecoration(
              color: const Color(0xFFEAF2EC),
              border: Border.all(color: NusaColors.accentGold, width: 2.5),
              borderRadius: BorderRadius.circular(20),
            ),
            child: const Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text('🌿', style: TextStyle(fontSize: 40)),
                  SizedBox(height: 8),
                  Text('BIDIK DAUN / BUNGA / RIMPANG',
                      style:
                          TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                  SizedBox(height: 4),
                  Text('Foto jelas di cahaya cukup',
                      style: TextStyle(fontSize: 11, color: Colors.grey)),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          DropdownButtonFormField<String>(
            value: _drug,
            isExpanded: true,
            decoration: InputDecoration(
              labelText: 'Cek interaksi dengan obat (opsional)',
              border:
                  OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
            ),
            items: _drugs
                .map((d) => DropdownMenuItem(value: d, child: Text(d)))
                .toList(),
            onChanged: (v) => setState(() => _drug = v ?? _drugs.first),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: _loading ? null : () => _pickAndScan(ImageSource.camera),
                  icon: const Icon(Icons.camera_alt),
                  label: const Text('Kamera'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _loading ? null : () => _pickAndScan(ImageSource.gallery),
                  icon: const Icon(Icons.photo_library),
                  label: const Text('Galeri'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          Card(
            color: const Color(0xFFFEF3C7),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Demo tanpa kamera',
                      style:
                          TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                  const SizedBox(height: 4),
                  const Text(
                    'Model visi belum tentu aktif di project ini. Saat belum aktif, '
                    'hasil berlabel MODE DEMO dengan confidence rendah — bukan tebakan gambar.',
                    style: TextStyle(fontSize: 11.5),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: _demoHints
                        .map((h) => ActionChip(
                              label: Text(h),
                              onPressed:
                                  _loading ? null : () => _run(hint: h),
                            ))
                        .toList(),
                  ),
                ],
              ),
            ),
          ),
          if (_loading) ...[
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  children: _agents.asMap().entries.map((e) {
                    final done = e.key < _visibleAgents;
                    return ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(
                        done ? Icons.check_circle : Icons.hourglass_empty,
                        color: done ? Colors.green : Colors.grey,
                        size: 20,
                      ),
                      title: Text(e.value,
                          style: const TextStyle(fontSize: 13)),
                    );
                  }).toList(),
                ),
              ),
            ),
          ],
          const SizedBox(height: 16),
          const Text(
            'Informasi edukasi, bukan pengganti diagnosis dokter.',
            style: TextStyle(fontSize: 11, color: Colors.grey),
          ),
        ],
      ),
    );
  }
}
