import 'package:flutter/material.dart';
import '../theme/nusa_theme.dart';
import 'scan_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final kingdoms = [
      ('🌿', 'Medika'), ('☠️', 'Venemum'), ('🥭', 'Pangan'), ('🌾', 'Tani'),
      ('🪴', 'Horti'), ('🌲', 'Silva'), ('🌱', 'Gulma'), ('🛒', 'Toko'),
    ];
    return Scaffold(
      appBar: AppBar(title: const Text('NUSAFLORA OS'), actions: const [Icon(Icons.notifications)]),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text('Selamat Pagi, Bu Sari 👋', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
          const SizedBox(height: 4),
          const Text('Mau scan tanaman apa hari ini?', style: TextStyle(color: Colors.grey)),
          const SizedBox(height: 16),
          Card(child: ListTile(leading: const Icon(Icons.wb_sunny), title: const Text('Cuaca & Musim Tanam'), subtitle: const Text('Wonogiri: Cerah, cocok tanam Jahe. Panen Kunyit 20 hari lagi.'))),
          const SizedBox(height: 16),
          GridView.builder(
            shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 4, mainAxisSpacing: 10, crossAxisSpacing: 10),
            itemCount: kingdoms.length,
            itemBuilder: (_, i) => Card(child: InkWell(onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ScanScreen())), child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [Text(kingdoms[i].$1, style: const TextStyle(fontSize: 24)), Text(kingdoms[i].$2, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold))]))),
          ),
          const SizedBox(height: 16),
          Card(color: const Color(0xFFFEF3C7), child: ListTile(title: const Text('⚠️ Waspada Interaksi Jamu & Obat Dokter', style: TextStyle(fontWeight: FontWeight.bold)), subtitle: const Text('70% orang campur obat tanpa tahu bahaya.'), trailing: const Icon(Icons.arrow_forward_ios))),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ScanScreen())),
        icon: const Icon(Icons.camera_alt),
        label: const Text('HERBA-SCAN'),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
    );
  }
}
