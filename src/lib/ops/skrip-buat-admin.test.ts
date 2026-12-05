import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

/*
 * Penjaga untuk `scripts/buat-admin.mjs` — pintu masuk yang dipakai orang
 * pertama kali. Skrip ini tidak diimpor kode mana pun, jadi tidak ada tipe
 * atau impor yang bisa menangkap kerusakannya.
 *
 * Yang dijaga bukan "skrip berhasil membuat akun" — itu butuh kunci sungguhan
 * dan tidak boleh ada di uji. Yang dijaga adalah setiap JALAN GAGALnya, karena
 * di situlah orang tersesat: pesan yang salah membuat mereka menebak, dan
 * tebakan pada langkah ini berarti mencoba-coba kunci rahasia.
 */

function jalankan(
  argumen: string[],
  env: Record<string, string> = {},
): { kode: number | null; keluaran: string; menggantung: boolean } {
  const hasil = spawnSync(
    process.execPath,
    ["scripts/buat-admin.mjs", ...argumen],
    {
      cwd: process.cwd(),
      env: { ...process.env, ...env },
      input: "",
      encoding: "utf8",
      timeout: 25_000,
    },
  );
  return {
    kode: hasil.status,
    keluaran: `${hasil.stdout ?? ""}${hasil.stderr ?? ""}`,
    menggantung: hasil.signal === "SIGTERM",
  };
}

describe("scripts/buat-admin.mjs", () => {
  it("menolak kunci publishable dengan menyebut bedanya", () => {
    /*
     * Ini kesalahan paling mudah dilakukan: halaman API Keys punya dua bagian
     * dan yang pertama lebih menonjol. Pesan "HTTP 403" tidak akan
     * menyelamatkan siapa pun; pesan yang menyebut "Secret keys → default" ya.
     */
    const { kode, keluaran } = jalankan([], {
      SUPABASE_SERVICE_ROLE_KEY: "sb_publishable_contoh",
    });
    expect(kode).toBe(1);
    expect(keluaran).toContain("PUBLISHABLE");
    expect(keluaran).toContain("Secret keys");
  });

  it("menolak kunci placeholder, bukan menebak-nebak", () => {
    /*
     * Kasus nyata: panduan berisi `SUPABASE_SERVICE_ROLE_KEY=sb_secret_KUNCI_BARU`
     * dan perintahnya disalin apa adanya, sehingga yang tersimpan adalah
     * literal "KUNCI_BARU". Tanpa pemeriksaan ini satu-satunya tanda adalah
     * HTTP 401 dari Supabase — yang terbaca sebagai "kunci salah ketik",
     * bukan "Anda belum mengganti contohnya".
     */
    for (const contoh of [
      "sb_secret_KUNCI_BARU",
      "sb_secret_…",
      "sb_secret_xxx",
    ]) {
      const { kode, keluaran, menggantung } = jalankan([], {
        SUPABASE_SERVICE_ROLE_KEY: contoh,
      });
      expect(menggantung).toBe(false);
      expect(kode).toBe(1);
      expect(keluaran).toContain("CONTOH");
    }
  });

  it("berhenti jelas saat tidak ada terminal", () => {
    // Tanpa TTY, prompt tidak boleh menggantung — bug ini pernah terjadi.
    const { kode, keluaran, menggantung } = jalankan([], {
      SUPABASE_SERVICE_ROLE_KEY: "",
    });
    expect(menggantung).toBe(false);
    expect(kode).toBe(1);
    expect(keluaran).toContain("butuh terminal interaktif");
  }, 30_000);

  it("--daftar menjelaskan sintaks Windows, bukan hanya bash", () => {
    /*
     * Pengguna Windows CMD adalah alasan skrip ini ada. Menjawab dengan
     * `VAR=nilai perintah` akan mengulang persis kebingungan yang sama.
     */
    const { kode, keluaran } = jalankan(["--daftar"], {
      SUPABASE_SERVICE_ROLE_KEY: "",
    });
    expect(kode).toBe(1);
    expect(keluaran).toContain("set SUPABASE_SERVICE_ROLE_KEY");
    expect(keluaran).toContain("$env:SUPABASE_SERVICE_ROLE_KEY");
  });

  it("tidak mencetak kata sandi yang diketik", () => {
    /*
     * Diperiksa di sumber, karena menguji prompt interaktif sungguhan butuh
     * pseudo-terminal. Yang dicegah: ada orang menambahkan console.log(sandi)
     * saat menelusuri bug, lalu lupa menghapusnya.
     */
    const sumber = readFileSync("scripts/buat-admin.mjs", "utf8");
    /*
     * Pola harus menyasar NILAI, bukan kata. Upaya pertama memakai
     * `/console\.(log|error)\([^)]*\bkunci\b/` dan langsung gagal pada teks
     * sah "kunci rahasia baru" yang memang menyebut kata kunci — persis
     * jebakan yang sama dengan uji kebijakan dulu. Yang dicari: variabel
     * `sandi`/`ulang`/`kunci` dipakai sebagai argumen cetak.
     */
    expect(sumber).not.toMatch(
      /console\.\w+\([^)]*\$\{\s*(sandi|ulang|kunci)\s*\}/,
    );
    expect(sumber).not.toMatch(/console\.\w+\(\s*(sandi|ulang|kunci)\s*[,)]/);
  });
});
