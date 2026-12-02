# docs/ — halaman publik dan catatan rekayasa

Folder ini memuat dua hal yang berbeda, dan penting untuk tidak tertukar.

## 1. Halaman publik (HTML) — hasil pembangunan

`index.html`, `spesies/`, `naskah/`, `resep/`, `lahan/`, `kebijakan/`, dan
`favicon.svg` dihasilkan oleh `scripts/build-pages.ts`:

```bash
npm run pages:build
```

GitHub Pages menyajikan `main:/docs` secara langsung, jadi pembangunan ulang
harus dikomit setiap kali korpus berubah. Halaman-halaman ini adalah cermin
**baca-saja** dari korpus yang sama dengan aplikasi: angka dan isinya berasal
dari `src/lib/codex/*`, sehingga tidak mungkin melenceng dari aplikasi.

Yang **tidak** bisa dilakukan di halaman statis — dan karena itu sengaja tidak
ditampilkan sebagai tombol — adalah memindai foto, mengirim kontribusi,
membuat akun, dan menyaring. Semuanya membutuhkan server. Batas ini juga
tertulis di `/kebijakan/` supaya pengunjung membacanya, bukan menebaknya.

Kalau tautan di halaman publik rusak, uji `src/lib/agents/pages.test.ts` akan
gagal: ia memeriksa `index.html` ada, setiap tautan internal menunjuk berkas
yang benar-benar ditulis, setiap spesies punya halaman, dan tidak ada label
enum mentah yang bocor ke pembaca.

## 2. Catatan rekayasa (Markdown)

`API.md`, `ARCHITECTURE.md`, `KNOWLEDGE-BASE.md`, `ASSETS-LISENSI.md`,
`certification-standard.md`, `design-system.md`, `thesis.md`, `user-flows.md`
adalah dokumentasi proyek, bukan hasil pembangunan. Pembangun tidak pernah
menghapusnya — ia hanya menghapus folder yang ia tulis sendiri.
