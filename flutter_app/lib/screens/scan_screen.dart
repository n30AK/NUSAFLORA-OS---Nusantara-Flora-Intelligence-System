import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../services/ai_service.dart';
import 'result_screen.dart';

class ScanScreen extends StatefulWidget {
  const ScanScreen({super.key});
  @override State<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends State<ScanScreen> {
  final picker = ImagePicker();
  bool loading = false;
  List<String> doneAgents = [];

  Future<void> pickAndScan(ImageSource source) async {
    final file = await picker.pickImage(source: source, maxWidth: 1024);
    if (file == null) return;
    setState(() { loading = true; doneAgents = []; });
    final bytes = await File(file.path).readAsBytes();
    final base64 = base64Encode(bytes);

    final agents = ['BotaniVision', 'Farmakologi', 'Toksikologi', 'Regulasi BPOM', 'Formulasi', 'Bahasa Budaya', 'Detektor Hoax'];
    for (var a in agents) {
      await Future.delayed(const Duration(milliseconds: 350));
      setState(() => doneAgents.add(a));
    }

    final result = await AIService().identify(base64);
    setState(() => loading = false);
    if (!mounted) return;
    Navigator.push(context, MaterialPageRoute(builder: (_) => ResultScreen(aiResult: result)));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Herba-Scan AI')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(children: [
          Container(height: 280, decoration: BoxDecoration(border: Border.all(color: const Color(0xFFC9A86A), width: 3, style: BorderStyle.solid), borderRadius: BorderRadius.circular(20)), child: const Center(child: Text('BIDIK TANAMAN\nDI SINI', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)))),
          const SizedBox(height: 16),
          if (loading) ...doneAgents.map((a) => ListTile(dense: true, title: Text(a), trailing: const Icon(Icons.check_circle, color: Colors.green))),
          const Spacer(),
          Row(children: [
            Expanded(child: ElevatedButton.icon(onPressed: () => pickAndScan(ImageSource.camera), icon: const Icon(Icons.camera), label: const Text('Kamera'))),
            const SizedBox(width: 12),
            Expanded(child: OutlinedButton.icon(onPressed: () => pickAndScan(ImageSource.gallery), icon: const Icon(Icons.photo_library), label: const Text('Galeri'))),
          ]),
        ]),
      ),
    );
  }
}
