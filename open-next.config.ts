import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * NUSAFLORA OS — konfigurasi OpenNext untuk Cloudflare Workers.
 *
 * ── APA YANG DILAKUKAN BERKAS INI ────────────────────────────────────────
 * `opennextjs-cloudflare build` mengubah keluaran `next build` menjadi satu
 * Worker: halaman statis → aset, route API → fungsi. Konfigurasi ini
 * sengaja TIDAK mengaktifkan cache inkremental (ISR) berbasis R2/KV.
 *
 * ── MENGAPA TANPA CACHE INKREMENTAL ──────────────────────────────────────
 * Seluruh 424 halaman dibangun statis saat build. Tidak ada halaman yang
 * perlu dirender ulang per permintaan, jadi cache di sisi Worker hanya akan
 * menambah R2/KV sebagai ketergantungan tanpa manfaat.
 *
 * Route API (`/api/scan`, `/api/scan/ai`) memang dinamis
 * (`force-dynamic`), dan itu diinginkan: hasil pemindaian dan pengenalan
 * tidak boleh di-cache — baik oleh Cloudflare maupun peramban.
 */
export default defineCloudflareConfig({});
