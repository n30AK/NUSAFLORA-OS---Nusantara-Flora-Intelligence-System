import 'package:flutter/material.dart';

import 'interaction_screen.dart';
import 'scan_screen.dart';
import '../theme/nusa_theme.dart';
import '../theme/tokens.g.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  static const _kingdoms = <(String, String)>[
    ('🌿', 'Medika'),
    ('☠️', 'Venemum'),
    ('🥭', 'Pangan'),
    ('🌾', 'Tani'),
    ('🪴', 'Horti'),
    ('🌲', 'Silva'),
    ('🌱', 'Gulma'),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('NUSAFLORA OS', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
            Text(
              'Satu kamera untuk 30.000 tanaman',
              style: TextStyle(fontSize: 10, color: NusaTokens.colorAccentGold),
            ),
          ],
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(NusaTokens.spacingMd),
        children: [
          Card(
            color: NusaTokens.colorPrimaryDeep,
            child: Padding(
              padding: const EdgeInsets.all(NusaTokens.spacingMd),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Selamat pagi',
                    style: TextStyle(color: NusaTokens.colorAccentGold, fontSize: 11),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Pindai tanaman, cek interaksi jamu–obat.',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                  const SizedBox(height: NusaTokens.spacingMd),
                  FilledButton.icon(
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const ScanScreen()),
                    ),
                    icon: const Icon(Icons.camera_alt),
                    label: const Text('Mulai Herba-Scan'),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: NusaTokens.spacingMd),
          Text('7 Kingdom', style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: NusaTokens.spacingSm),
          GridView.count(
            crossAxisCount: 4,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: NusaTokens.spacingSm,
            crossAxisSpacing: NusaTokens.spacingSm,
            children: [
              for (final (emoji, name) in _kingdoms)
                Card(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(emoji, style: const TextStyle(fontSize: 22)),
                      const SizedBox(height: 2),
                      Text(
                        name,
                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800),
                      ),
                    ],
                  ),
                ),
            ],
          ),
          const SizedBox(height: NusaTokens.spacingMd),
          Card(
            color: NusaTokens.colorWarningSoft,
            child: ListTile(
              leading: const Icon(Icons.warning_amber),
              title: const Text(
                'Tombol Panik Interaksi',
                style: TextStyle(fontWeight: FontWeight.w800),
              ),
              subtitle: const Text('Cek herbal Anda terhadap obat dokter.'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const InteractionScreen()),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
