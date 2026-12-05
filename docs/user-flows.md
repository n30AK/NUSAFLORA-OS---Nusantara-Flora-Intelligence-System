# User Flow NUSAFLORA OS

## Flow 1: Rakyat di Kebun

```mermaid
flowchart TD
A[Buka App] --> B[Tekan FAB Scan]
B --> C[Foto Daun]
C --> D[Ciri daun diukur di ponsel]
D --> E[Golongan tumbuhan + ciri pembeda + jebakannya]
E --> F[Pengguna memilih tanamannya]
F --> G[Sepuluh agen pemantau (lima di antaranya juga dipakai di /ops/agen) memeriksa pilihan itu]
G --> H[Cek interaksi obat]
H --> I{Bahaya?}
I -->|Merah| J[Tampilkan alarm + konsultasi]
I -->|Hijau| K[Lihat produk berizin BPOM]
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
