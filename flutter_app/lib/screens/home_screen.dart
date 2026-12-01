import 'package:flutter/material.dart';
import '../models/codex.dart';
import '../services/codex_service.dart';
import '../theme/nusa_theme.dart';
import 'scan_screen.dart';
import 'search_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _codex = CodexService();
  final _searchController = TextEditingController();

  CodexStats? _stats;
  Map<String, int> _kingdoms = {};
  bool _loading = true;
  String? _error;

  static const _kingdomMeta = <String, (String, String)>{
    'medika': ('🌿', 'Medika'),
    'venenum': ('☠️', 'Venenum'),
    'pangan': ('🥭', 'Pangan'),
    'tani': ('🌾', 'Tani'),
    'horti': ('🪴', 'Horti'),
    'silva': ('🌲', 'Silva'),
    'gulma': ('🌱', 'Gulma'),
  };

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final stats = await _codex.stats();
      final kingdoms = await _codex.kingdomIndex();
      if (!mounted) return;
      setState(() {
        _stats = stats;
        _kingdoms = kingdoms;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Tidak dapat memuat Codex. Periksa koneksi internet.';
        _loading = false;
      });
    }
  }

  void _openSearch({String query = '', String? kingdom}) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => SearchScreen(initialQuery: query, kingdom: kingdom),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('NUSAFLORA OS'),
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh)),
        ],
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const ScanScreen()),
        ),
        icon: const Icon(Icons.camera_alt),
        label: const Text('HERBA-SCAN'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
          children: [
            const Text(
              'Selamat datang di Codex Nusantara',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 4),
            const Text(
              'Setiap klaim punya sitasi. Tanpa sitasi, klaim diblokir.',
              style: TextStyle(color: Colors.grey, fontSize: 13),
            ),
            const SizedBox(height: 16),

            if (_loading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 28),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (_error != null)
              Card(
                color: const Color(0xFFFEE2E2),
                child: ListTile(
                  leading: const Icon(Icons.wifi_off, color: NusaColors.dangerRed),
                  title: const Text('Mode offline'),
                  subtitle: Text(_error!),
                  trailing: TextButton(onPressed: _load, child: const Text('Coba lagi')),
                ),
              )
            else ...[
              Row(
                children: [
                  _statCard('${_stats?.flora ?? 0}', 'FLORA'),
                  const SizedBox(width: 10),
                  _statCard('${_stats?.citations ?? 0}', 'SITASI'),
                  const SizedBox(width: 10),
                  _statCard('${_stats?.verified ?? 0}', 'TERVERIFIKASI'),
                ],
              ),
              const SizedBox(height: 16),
            ],

            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Cari tanaman',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _searchController,
                      textInputAction: TextInputAction.search,
                      onSubmitted: (v) => _openSearch(query: v),
                      decoration: InputDecoration(
                        hintText: 'sambiloto, kunyit, Zingiberaceae…',
                        prefixIcon: const Icon(Icons.search),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: () => _openSearch(query: _searchController.text),
                        child: const Text('CARI DI CODEX'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),

            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('7 Kingdom',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    const SizedBox(height: 4),
                    const Text('Jumlah flora di Codex (live).',
                        style: TextStyle(color: Colors.grey, fontSize: 12)),
                    const SizedBox(height: 12),
                    GridView.count(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      crossAxisCount: 4,
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 0.95,
                      children: _kingdomMeta.entries.map((entry) {
                        final count = _kingdoms[entry.key] ?? 0;
                        return InkWell(
                          borderRadius: BorderRadius.circular(16),
                          onTap: () => _openSearch(kingdom: entry.key),
                          child: Container(
                            decoration: BoxDecoration(
                              color: NusaColors.bgCream,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: const Color(0xFFE3E8E4)),
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Text(entry.value.$1,
                                    style: const TextStyle(fontSize: 22)),
                                const SizedBox(height: 4),
                                Text(entry.value.$2,
                                    style: const TextStyle(
                                        fontSize: 11, fontWeight: FontWeight.bold)),
                                Text('$count flora',
                                    style: const TextStyle(
                                        fontSize: 9, color: Colors.grey)),
                              ],
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),

            Card(
              color: const Color(0xFFFEF3C7),
              child: ListTile(
                title: const Text('⚠️ Waspada interaksi jamu & obat dokter',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                subtitle: const Text(
                    'Cek interaksi sebelum mencampur herbal dengan obat resep.'),
                trailing: const Icon(Icons.arrow_forward_ios, size: 16),
                onTap: () => _openSearch(),
              ),
            ),
            const SizedBox(height: 12),
            const Text(
              'Informasi edukasi, bukan pengganti diagnosis dokter. '
              'Kepatuhan: UU 17/2023 · UU PDP 27/2022 · CPOTB BPOM.',
              style: TextStyle(fontSize: 11, color: Colors.grey),
            ),
          ],
        ),
      ),
    );
  }

  Widget _statCard(String value, String label) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14),
        decoration: BoxDecoration(
          color: NusaColors.primaryDeep,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Column(
          children: [
            Text(value,
                style: const TextStyle(
                    color: NusaColors.accentGold,
                    fontSize: 20,
                    fontWeight: FontWeight.bold)),
            const SizedBox(height: 2),
            Text(label,
                style: const TextStyle(
                    color: Colors.white70,
                    fontSize: 9,
                    letterSpacing: 0.6,
                    fontWeight: FontWeight.bold)),
          ],
        ),
      ),
    );
  }
}
