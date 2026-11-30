# User Flow NUSAFLORA OS

## Flow 1: Rakyat di Kebun
```mermaid
flowchart TD
A[Buka App] --> B[Tekan FAB Scan]
B --> C[Foto Daun]
C --> D[7 Agen AI Bekerja]
D --> E[Hasil Sambiloto 98%]
E --> F[Cek Interaksi Obat]
F --> G{Bahaya?}
G -->|Merah| H[Tampilkan Alarm + Konsultasi]
G -->|Hijau| I[Beli Produk BPOM]
```

## Flow 2: Petani ke Pabrik
```mermaid
flowchart TD
A[Lihat Harga NUSA-TANIA] --> B[Klik Jual Panen]
B --> C[Pilih Kontrak Pabrik]
C --> D[Panen & Antar QC]
D --> E{Lolos Lab?}
E -->|Ya| F[Bayar Otomatis]
F --> G[Produk Jadi Ada Nama Petani]
```

## Flow 3: Pabrik CPOTB
```mermaid
flowchart TD
A[Terima Batch Petani] --> B[QC Lab LIMS]
B --> C{Lolos?}
C -->|Tidak| D[BLOCK Otomatis]
C -->|Ya| E[Work Order CPOTB]
E --> F[Cetak QR Botol]
F --> G[Jual di Marketplace]
```

## Flow 4: NUSA-PUSAKA
```mermaid
flowchart TD
A[Tim Lapangan ke Adat] --> B[Minta FPIC]
B --> C[Input Resep + GPS]
C --> D[Upload Surat Persetujuan]
D --> E[Verifikasi BRIN]
E --> F[Hash Blockchain]
F --> G[Arsip Negara + Bagi Hasil 40%]
```
