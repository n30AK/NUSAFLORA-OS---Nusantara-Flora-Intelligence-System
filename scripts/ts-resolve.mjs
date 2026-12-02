/**
 * NUSAFLORA OS — resolusi modul untuk `scripts/build-pages.ts`.
 *
 * ── MENGAPA BERKAS INI ADA ────────────────────────────────────────────────
 * `scripts/build-pages.ts` mengimpor korpus yang sama dengan aplikasi
 * (`src/lib/codex/*`). Korpus itu memakai dua hal yang dimengerti oleh
 * Next.js tetapi tidak oleh Node:
 *
 *   1. alias `@/…` yang menunjuk ke `src/…`;
 *   2. impor tanpa ekstensi (`from "./flora"`).
 *
 * Node 22 dapat menjalankan TypeScript secara langsung dengan
 * `--experimental-strip-types`, tetapi tidak tahu dua hal di atas. Hook ini
 * menerjemahkan keduanya.
 *
 * Alternatifnya adalah menambah dependensi (tsx, ts-node, esbuild) atau
 * menambahkan `.ts` di setiap impor aplikasi. Yang pertama menambah beban
 * pemasangan untuk satu skrip dokumentasi; yang kedua mengubah kode aplikasi
 * demi kenyamanan alat bantu. Hook kecil ini tidak melakukan keduanya.
 *
 * Dipakai otomatis lewat `npm run pages:build`.
 */
import { register } from "node:module";

register("./ts-resolve-hooks.mjs", import.meta.url);
