import 'package:flutter/material.dart';
import '../models/codex.dart';
import '../services/codex_service.dart';
import '../theme/nusa_theme.dart';
import 'flora_detail_screen.dart';

class SearchScreen extends StatefulWidget {
  final String initialQuery;
  final String? kingdom;

  const SearchScreen({super.key, this.initialQuery = '', this.kingdom});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _codex = CodexService();
  late final TextEditingController _controller;
  List<FloraSummary> _results = [];
  bool _loading = true;
  String? _error;
  bool _toxicOnly = false;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialQuery);
    _run();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _run() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final rows = await _codex.search(
        _controller.text,
        kingdom: widget.kingdom,
        toxicOnly: _toxicOnly,
      );
      if (!mounted) return;
      setState(() {
        _results = rows;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Gagal memuat data. Periksa koneksi internet.';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final title = widget.kingdom == null
        ? 'Cari Flora'
        : 'Kingdom ${widget.kingdom![0].toUpperCase()}${widget.kingdom!.substring(1)}';

    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
            child: TextField(
              controller: _controller,
              textInputAction: TextInputAction.search,
              onSubmitted: (_) => _run(),
              decoration: InputDecoration(
                hintText: 'Nama lokal, ilmiah, atau famili',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: IconButton(
                  icon: const Icon(Icons.arrow_forward),
                  onPressed: _run,
                ),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                FilterChip(
                  label: const Text('Hanya toksik'),
                  selected: _toxicOnly,
                  onSelected: (v) {
                    setState(() => _toxicOnly = v);
                    _run();
                  },
                ),
                const SizedBox(width: 8),
                const Expanded(
                  child: Text(
                    'Semua data dari Codex bersitasi',
                    style: TextStyle(fontSize: 11, color: Colors.grey),
                    textAlign: TextAlign.right,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(_error!, textAlign: TextAlign.center),
                              const SizedBox(height: 12),
                              ElevatedButton(
                                  onPressed: _run, child: const Text('Coba lagi')),
                            ],
                          ),
                        ),
                      )
                    : _results.isEmpty
                        ? const Center(
                            child: Text('Tidak ada hasil. Coba kata kunci lain.',
                                style: TextStyle(color: Colors.grey)),
                          )
                        : ListView.separated(
                            padding: const EdgeInsets.all(16),
                            itemCount: _results.length,
                            separatorBuilder: (_, __) => const SizedBox(height: 10),
                            itemBuilder: (context, i) => _tile(_results[i]),
                          ),
          ),
        ],
      ),
    );
  }

  Widget _tile(FloraSummary f) {
    return Card(
      margin: EdgeInsets.zero,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: () => Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => FloraDetailScreen(floraId: f.id, title: f.commonName),
          ),
        ),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(f.commonName,
                            style: const TextStyle(
                                fontWeight: FontWeight.bold, fontSize: 16)),
                        Text(f.scientificName,
                            style: const TextStyle(
                                fontStyle: FontStyle.italic,
                                fontSize: 12,
                                color: Colors.grey)),
                      ],
                    ),
                  ),
                  if (f.toxic)
                    _badge('TOKSIK', NusaColors.dangerRed, Colors.white)
                  else if (f.verified)
                    _badge('TERVERIFIKASI', const Color(0xFFDCFCE7),
                        const Color(0xFF166534)),
                ],
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  _badge(f.family, const Color(0xFFEEF4F0), NusaColors.primaryDeep),
                  ...f.kingdoms.map((k) =>
                      _badge(k, const Color(0xFFDBEAFE), const Color(0xFF1E40AF))),
                  if (f.protectedId)
                    _badge('DILINDUNGI', const Color(0xFFFEF3C7), const Color(0xFF92400E)),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _badge(String text, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
      child: Text(text,
          style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: fg)),
    );
  }
}
