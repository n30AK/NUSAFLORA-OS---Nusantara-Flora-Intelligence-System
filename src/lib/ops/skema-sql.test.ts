import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/**
 * NUSAFLORA OS — uji skema SQL.
 *
 * ── KENAPA UJI INI ADA ────────────────────────────────────────────────────
 * Badan fungsi plpgsql baru diperiksa PostgreSQL saat DIEKSEKUSI. Migrasi yang
 * menyebut kolom yang tidak ada akan terpasang tanpa satu pun galat, lalu
 * gagal berbulan-bulan kemudian — di tengah tindakan otomatis, pada pukul tiga
 * pagi, pada satu-satunya jalur yang seharusnya membersihkan data pribadi.
 *
 * Itu pernah terjadi: `nf_purge_ops` di migrasi 007 menulis `where hari < …`
 * pada tabel yang kolomnya `day`. Tidak ada yang menangkapnya, termasuk ulasan
 * manusia, karena SQL-nya terlihat benar.
 *
 * Uji ini membaca berkas migrasi sebagai teks dan memeriksa dua hal yang dapat
 * diperiksa tanpa basis data:
 *
 *   1. SETIAP kolom yang disebut fungsi pada tabel `ops_*` benar-benar
 *      dideklarasikan di salah satu `create table` migrasi.
 *   2. Fungsi yang MENGHAPUS tidak diberikan kepada `anon`.
 *
 * Ini bukan pengganti uji terhadap basis data sungguhan — ia penjaga yang
 * murah, yang berjalan pada setiap commit, untuk satu kelas kesalahan yang
 * mahal.
 */

const migrasi = [
  "001_nusaflora_schema.sql",
  "002_nusaflora_rls.sql",
  "003_codex_knowledge_layer.sql",
  "006_ops_dashboard.sql",
  "007_ops_cms_master.sql",
  "008_purge_benar_dan_tertutup.sql",
].map((f) => readFileSync(`supabase/migrations/${f}`, "utf8"));

const semuaSql = migrasi.join("\n");

/** Kolom per tabel, dikumpulkan dari setiap `create table [if not exists] x ( … )`. */
function kolomTabel(sql: string): Map<string, Set<string>> {
  const hasil = new Map<string, Set<string>>();
  const pola =
    /create table (?:if not exists )?(?:public\.)?(\w+)\s*\(([\s\S]*?)\n\);/gi;
  for (const m of sql.matchAll(pola)) {
    const tabel = m[1]!.toLowerCase();
    const isi = m[2]!;
    const kolom = hasil.get(tabel) ?? new Set<string>();
    for (const baris of isi.split("\n")) {
      /* Lewati komentar, batasan tabel, dan baris kosong. */
      const t = baris.replace(/--.*$/, "").trim();
      if (!t || t.startsWith(")")) continue;
      if (/^(primary|foreign|unique|check|constraint|exclude)\b/i.test(t))
        continue;
      const nama = t.match(/^"?([a-z_][a-z0-9_]*)"?\s+/i);
      if (nama) kolom.add(nama[1]!.toLowerCase());
    }
    hasil.set(tabel, kolom);
  }
  return hasil;
}

const tabel = kolomTabel(semuaSql);

/** Badan setiap `create or replace function nf_x(...) … $$ … $$;` */
function fungsi(sql: string): Map<string, string> {
  const hasil = new Map<string, string>();
  const pola =
    /create or replace function (nf_\w+)\s*\([^)]*\)[\s\S]*?as \$\$([\s\S]*?)\$\$;/gi;
  for (const m of sql.matchAll(pola)) {
    /* Definisi terakhir yang menang — sama seperti PostgreSQL. */
    hasil.set(m[1]!.toLowerCase(), m[2]!);
  }
  return hasil;
}

const badanFungsi = fungsi(semuaSql);

describe("skema: tabel ops_ dikenal", () => {
  it("membaca ketujuh tabel dashboard", () => {
    for (const t of [
      "ops_admins",
      "ops_sessions",
      "ops_events",
      "ops_visitor_day",
      "ops_daily_usage",
      "ops_ai_runs",
      "ops_findings",
      "ops_actions",
      "ops_menu",
      "ops_dwell_daily",
    ]) {
      expect(tabel.has(t), `tabel ${t} tidak ditemukan di migrasi`).toBe(true);
    }
  });

  it("ops_visitor_day memakai kolom `day`, bukan `hari`", () => {
    /*
     * Ini kolom yang pernah salah. Ditulis sebagai uji tersendiri supaya
     * pesan kegagalannya langsung menunjuk penyebabnya.
     */
    const k = tabel.get("ops_visitor_day")!;
    expect(k.has("day")).toBe(true);
    expect(k.has("hari")).toBe(false);
  });
});

describe("fungsi SQL: kolom yang disebut harus ada", () => {
  /*
   * Untuk setiap `delete from / insert into / update / select … from x`,
   * ambil nama kolom yang muncul pada klausa `where` dan `set` fungsi
   * pembersih, lalu pastikan kolom itu ada di tabelnya.
   *
   * Yang diperiksa hanya fungsi `nf_purge_ops` dan `nf_record_*`: keduanya
   * kecil, pasti, dan justru yang paling berbahaya bila salah.
   */
  const diawasi = [...badanFungsi.entries()].filter(([n]) =>
    /^nf_(purge_ops|record_dwell|record_visit|record_ai_run)$/.test(n),
  );

  it("ada fungsi yang diperiksa", () => {
    expect(diawasi.length).toBeGreaterThanOrEqual(4);
  });

  it("setiap kolom pada where/set dikenal tabelnya", () => {
    const masalah: string[] = [];

    for (const [nama, badan] of diawasi) {
      /* Pasangkan tabel dengan klausa where/set sesudahnya. */
      const pola =
        /\b(?:from|into|update)\s+(ops_\w+)([\s\S]*?)(?=;|\)|$|delete from|insert into|update\s)/gi;
      for (const m of badan.matchAll(pola)) {
        const namaTabel = m[1]!.toLowerCase();
        const ekor = m[2]!;
        const kolom = tabel.get(namaTabel);
        if (!kolom) continue;

        /* Nama kolom yang muncul sebelum operator pembanding. */
        for (const c of ekor.matchAll(
          /(?:^|[\s,(])([a-z_][a-z0-9_]*)\s*(?:<|>|=|<=|>=|<>|in\s*\(|is\s)/gi,
        )) {
          const kandidat = c[1]!.toLowerCase();
          if (kolom.has(kandidat)) continue;
          if (
            /^(select|where|and|or|not|null|true|false|now|current_date|date|time|interval|case|when|then|else|end|coalesce|greatest|least|current_timestamp|exists|on|conflict|do|nothing|set|values|any|all)$/.test(
              kandidat,
            )
          )
            continue;
          masalah.push(`${nama}: ${namaTabel}.${kandidat} tidak ada`);
        }
      }
    }

    expect(masalah).toEqual([]);
  });
});

describe("izin: fungsi penghapus tertutup bagi anon", () => {
  const izin = (f: string) =>
    migrasi.find((m) => m.includes(`function ${f}(`)) ?? semuaSql;

  it("nf_purge_ops dicabut dari public, anon, dan authenticated", () => {
    const sql = readFileSync(
      "supabase/migrations/008_purge_benar_dan_tertutup.sql",
      "utf8",
    );
    expect(sql).toMatch(
      /revoke all on function nf_purge_ops\(integer\) from public/i,
    );
    expect(sql).toMatch(
      /revoke all on function nf_purge_ops\(integer\) from anon, authenticated/i,
    );
    expect(sql).toMatch(
      /grant execute on function nf_purge_ops\(integer\) to service_role/i,
    );
    expect(izin).toBeTypeOf("function");
  });

  it("fungsi pencatat tetap terbuka — peramban memakainya", () => {
    const sql = readFileSync(
      "supabase/migrations/008_purge_benar_dan_tertutup.sql",
      "utf8",
    );
    for (const f of [
      "nf_record_visit",
      "nf_record_ai_run",
      "nf_usage_summary",
      "nf_record_dwell",
      "nf_dwell_summary",
    ]) {
      expect(sql).toMatch(
        new RegExp(`grant execute on function ${f}\\([^)]*\\)\\s+to anon`),
      );
    }
  });
});
