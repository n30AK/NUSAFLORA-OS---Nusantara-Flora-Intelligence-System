import { describe, expect, it } from "vitest";
import { FOTO_FLORA, fotoFlora, ringkasanLisensi } from "./foto-flora";
import { FLORA } from "./flora";

/**
 * Uji ini menjaga kebijakan aset `docs/ASSETS-LISENSI.md`, bukan sekadar
 * menguji bentuk data. Yang dijaga: setiap foto boleh dipakai, setiap pemotret
 * disebut, dan setiap tautan menunjuk ke berkas yang benar-benar ada.
 */

/** Lisensi yang diizinkan menyebar di repositori ini. */
const DIIZINKAN = [
  "Public domain",
  "CC0",
  "CC BY 2.5",
  "CC BY 3.0",
  "CC BY 4.0",
  "CC BY-SA 2.5",
  "CC BY-SA 3.0",
  "CC BY-SA 4.0",
];

describe("foto flora: kebijakan lisensi", () => {
  it("setiap foto memakai lisensi yang diizinkan", () => {
    for (const f of FOTO_FLORA) {
      expect(DIIZINKAN, `${f.floraId}: ${f.lisensi}`).toContain(f.lisensi);
    }
  });

  it("menolak lisensi non-komersial dan tanpa turunan", () => {
    // Kalau kelak ada yang menambahkan CC BY-NC atau CC BY-ND, uji ini gagal
    // sebelum berkasnya sempat tampil di halaman mana pun.
    for (const f of FOTO_FLORA) {
      expect(f.lisensi).not.toMatch(/NC|ND|NonCommercial|NoDeriv/i);
    }
  });

  it("setiap foto menyebut pemotretnya", () => {
    for (const f of FOTO_FLORA) {
      expect(
        f.kredit.trim().length,
        `${f.floraId} tanpa kredit`,
      ).toBeGreaterThan(1);
      expect(f.kredit.toLowerCase()).not.toContain("unknown");
    }
  });

  it("setiap foto berlisensi CC menyertakan tautan teks lisensi", () => {
    for (const f of FOTO_FLORA) {
      if (f.lisensi === "Public domain" || f.lisensi === "CC0") continue;
      expect(f.lisensiUrl, `${f.floraId} tanpa lisensiUrl`).toMatch(
        /^https:\/\/creativecommons\.org\/licenses\//,
      );
    }
  });

  it("public domain tidak diberi tautan lisensi palsu", () => {
    for (const f of FOTO_FLORA) {
      if (f.lisensi === "Public domain") expect(f.lisensiUrl).toBe("");
    }
  });
});

describe("foto flora: keutuhan data", () => {
  it("setiap floraId ada di korpus", () => {
    const id = new Set(FLORA.map((f) => f.id));
    for (const f of FOTO_FLORA) expect(id, f.floraId).toContain(f.floraId);
  });

  it("tidak ada id flora yang dipakai dua kali", () => {
    const id = FOTO_FLORA.map((f) => f.floraId);
    expect(new Set(id).size).toBe(id.length);
  });

  it("URL, halaman, dan nama berkas saling konsisten", () => {
    for (const f of FOTO_FLORA) {
      // Halaman berkas di Commons harus menyebut nama berkasnya. Nama berkas
      // Commons memakai karakter non-ASCII dan spasi, jadi perbandingannya
      // dilakukan setelah URL didekode — bukan dengan memaksa data jadi ASCII.
      const dekode = (s: string) => {
        try {
          return decodeURIComponent(s);
        } catch {
          return s;
        }
      };
      expect(dekode(f.halaman), f.floraId).toContain(
        f.berkas.replace(/ /g, "_"),
      );
      // URL asli harus menunjuk ke host Commons.
      expect(f.url, f.floraId).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
      expect(dekode(f.url), f.floraId).toContain(f.berkas.replace(/ /g, "_"));
      // Ekstensi ketiganya harus sama.
      const ext = (s: string) => s.slice(s.lastIndexOf(".")).toLowerCase();
      expect(ext(f.url), f.floraId).toBe(ext(f.berkas));
    }
  });

  it("ukuran gambar dicatat dan masuk akal", () => {
    for (const f of FOTO_FLORA) {
      expect(f.lebar, f.floraId).toBeGreaterThan(300);
      expect(f.tinggi, f.floraId).toBeGreaterThan(300);
    }
  });

  it("fotoFlora mengembalikan data yang benar, dan undefined untuk id asing", () => {
    expect(fotoFlora("sp-kelor")?.berkas).toBe("DrumstickFlower.jpg");
    expect(fotoFlora("sp-tidak-ada")).toBeUndefined();
  });

  it("ringkasan lisensi menjumlah sama dengan jumlah foto", () => {
    const total = ringkasanLisensi().reduce((n, r) => n + r.jumlah, 0);
    expect(total).toBe(FOTO_FLORA.length);
  });
});

describe("foto flora: jujur soal apa yang terlihat", () => {
  it("setiap entri menyatakan jenisnya", () => {
    for (const f of FOTO_FLORA) {
      expect(["foto", "plat"], f.floraId).toContain(f.jenis);
    }
  });

  it("foto tidak diberi nama berkas yang menyiratkan plat botani", () => {
    // Plat botani kekayaan sejarah, tetapi BUKAN foto. Kalau kelak ada yang
    // menambahkan plat balik, uji ini memaksa orangnya menyebutnya "plat".
    for (const f of FOTO_FLORA) {
      if (/Köhler|Blanco|Medizinal-Pflanzen/i.test(f.berkas)) {
        expect(f.jenis, `${f.floraId} tampak plat`).toBe("plat");
      }
    }
  });

  it("setiap foto cukup besar untuk ditampilkan selebar hero", () => {
    for (const f of FOTO_FLORA) {
      expect(Math.min(f.lebar, f.tinggi), f.floraId).toBeGreaterThanOrEqual(
        450,
      );
    }
  });
});

describe("foto flora: kebijakan keamanan mengizinkan host-nya", () => {
  it("CSP mengizinkan upload.wikimedia.org di img-src", async () => {
    const fs = await import("node:fs/promises");
    const cfg = await fs.readFile("next.config.ts", "utf8");
    // Ambil baris direktif yang sebenarnya, bukan komentar di sekitarnya:
    // baris pertama yang diawali tanda kutip dan memuat `img-src `.
    const baris = cfg
      .split("\n")
      .map((b) => b.trim())
      .find((b) => b.startsWith('"') && b.includes("img-src "));
    expect(baris, "direktif img-src tidak ditemukan").toBeTruthy();
    // Tanpa ini, setiap foto diblokir peramban — dan gagalnya senyap.
    expect(baris).toContain("https://upload.wikimedia.org");
    // Tidak boleh longgar: host gambar sembarang tidak diberi izin.
    expect(baris).not.toContain("*");
    // Skema tanpa host ("https:" saja) membuka semua situs HTTPS — itu yang
    // dilarang, bukan host Commons yang memang memakai https.
    expect(baris).not.toMatch(/https:(\s|$|")/);
  });

  it("setiap host foto yang dipakai tercakup CSP", async () => {
    const fs = await import("node:fs/promises");
    const cfg = await fs.readFile("next.config.ts", "utf8");
    const host = new Set(FOTO_FLORA.map((f) => new URL(f.url).hostname));
    for (const h of host) expect(cfg, h).toContain(`https://${h}`);
  });
});

describe("foto flora: dibundel, bukan diambil dari jaringan", () => {
  it("setiap foto punya berkas lokal yang benar-benar ada", async () => {
    const fs = await import("node:fs/promises");
    for (const f of FOTO_FLORA) {
      const ada = await fs
        .stat(`public${f.src}`)
        .then(() => true)
        .catch(() => false);
      expect(ada, `${f.floraId}: public${f.src} tidak ada`).toBe(true);
    }
  });

  it("src menunjuk ke public/img/foto, bukan ke host luar", () => {
    for (const f of FOTO_FLORA) {
      expect(f.src, f.floraId).toMatch(/^\/img\/foto\/foto-sp-[a-z-]+\.webp$/);
      // Ini inti perbaikannya: gambar utama tidak boleh berupa URL jaringan.
      expect(f.src, f.floraId).not.toMatch(/^https?:/);
    }
  });

  it("berkas lokal tidak kosong dan berupa webp", async () => {
    const fs = await import("node:fs/promises");
    for (const f of FOTO_FLORA) {
      const info = await fs.stat(`public${f.src}`);
      // Foto 300px hero butuh setidaknya beberapa kilobyte; berkas 0 byte
      // berarti pemrosesan gagal dan tidak ada yang menyadarinya.
      expect(info.size, `${f.floraId} hanya ${info.size} byte`).toBeGreaterThan(
        3000,
      );
    }
  });

  it("komponen memakai src lokal dan tidak punya jalur cadangan jaringan", async () => {
    const fs = await import("node:fs/promises");
    const src = await fs.readFile("src/components/codex/FotoFlora.tsx", "utf8");
    expect(src).toContain("foto.src");
    /*
     * Tidak ada lagi `onError` yang menukar foto dengan vektor: itu yang membuat
     * pengguna hanya melihat vektor ketika Commons tidak terjangkau.
     *
     * Yang diperiksa KODE-nya, bukan prosa: nama `onError` masih muncul di
     * komentar kepala berkas sebagai penjelasan riwayat, dan menghapus
     * penjelasan itu demi lolos uji adalah trade-off yang salah.
     */
    const kode = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*/g, "");
    expect(kode).not.toContain("onError");
    expect(kode).not.toContain("upload.wikimedia.org");
  });
});

describe("foto flora: batas yang diakui", () => {
  it("foto tidak pernah dipakai untuk identifikasi atau dosis", async () => {
    // Halaman dosis/keselamatan tidak mengimpor komponen gambar sama sekali.
    // Uji ini menjaga supaya tidak ada yang menambahkannya tanpa sadar.
    const fs = await import("node:fs/promises");
    const kandidat = ["src/app/batas/page.tsx", "src/app/interaksi/page.tsx"];
    for (const jalur of kandidat) {
      const isi = await fs.readFile(jalur, "utf8").catch(() => "");
      if (!isi) continue;
      expect(isi, jalur).not.toContain("IlustrasiFlora");
      expect(isi, jalur).not.toContain("FotoFloraGambar");
    }
  });
});
