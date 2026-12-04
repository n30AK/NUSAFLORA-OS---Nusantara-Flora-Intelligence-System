import { describe, expect, it } from "vitest";
import {
  AGEN,
  TINDAKAN_AMAN,
  jalankanAgen,
  jalankanSemuaAgen,
  ringkasLaporan,
  tindakanYangDisarankan,
  type PotretSistem,
} from "./agents";

/**
 * NUSAFLORA OS — uji agen pemantau.
 *
 * Agen yang salah lebih berbahaya daripada tidak ada agen: operator akan
 * mempercayainya, dan berhenti memeriksa sendiri. Karena itu uji di sini
 * bukan sekadar "tidak melempar", melainkan:
 *
 *   · setiap agen BENAR-BENAR menghasilkan temuan saat sistemnya rusak;
 *   · sistem yang sehat TIDAK menghasilkan temuan (kalau tidak, orang akan
 *     berhenti membaca dashboard karena semuanya merah);
 *   · sidik temuan stabil, sehingga masalah yang sama tidak berganda;
 *   · tindakan otomatis tidak pernah menyentuh hal yang berbahaya.
 */

const SEHAT: PotretSistem = {
  diambilPada: "2026-12-01T09:00:00.000Z",
  kesehatan: {
    statusHttp: 200,
    katalogPublik: 25,
    katalogDiharapkan: 25,
    auditValid: true,
    auditEntri: 42,
    responsMs: 40,
    gagal: false,
    catatan: null,
  },
  pemakaian: {
    sumber: "supabase",
    kunjunganHariIni: 120,
    pengunjungHariIni: 64,
    kunjunganTujuhHari: 800,
    hariTanpaData: 0,
    akunTerdaftar: 12,
    akunKurator: 1,
  },
  ai: {
    siap: true,
    kuotaTerakhir: 420,
    bandingkan: 500,
    gagal24: 1,
    sukses24: 40,
    latensiP50: 900,
    latensiP95: 2400,
    galatTerakhir: null,
  },
  keamanan: {
    loginGagal24: 0,
    loginBerhasil24: 2,
    sesiAktif: 2,
    sidikTerdaftar: ["17:0F:D7"],
    alamatSitus: "https://contoh.workers.dev",
  },
  korpus: {
    flora: 25,
    naskah: 11,
    resep: 108,
    sitasi: 48,
    aturanInteraksi: 36,
    tanpaSitasi: [],
    resepMenggantung: [],
  },
  kinerja: {
    endpoint: [
      { jalur: "/api/health", p95Ms: 80, galat5xx: 0 },
      { jalur: "/api/scan/ai", p95Ms: 1500, galat5xx: 0 },
    ],
  },
  rilis: {
    versiBerjalan: "1.0.1",
    versiDiharapkan: "1.0.1",
    komit: "abc1234",
    dibangunPada: "2026-11-30T00:00:00.000Z",
    umurHari: 1,
  },
  /*
   * Sistem SEHAT: seluruh sumber menjawab, data masuk hari ini, dan menu
   * maupun akun cocok dengan kenyataan. Fixture yang tidak lengkap akan
   * membuat uji "sistem sehat tanpa temuan" lulus karena agennya tidak
   * berjalan — bukan karena tidak ada masalah.
   */
  pengumpulan: {
    sumberAktif: ["pemakaian", "durasi", "menu", "pengelola"],
    sumberGagal: [],
    terakhirTerkumpul: new Date().toISOString().slice(0, 10),
    menitSejak: 5,
    jadwalMenit: 1440,
  },
  analisa: {
    durasiSesi: 40,
    rataDetik: 95,
    hariTanpaData: 0,
    lonjakan: { tanggal: "2026-11-20", kali: 1.4 },
    aiGagalRasio: 0.05,
  },
  validasi: {
    menuDiKode: 44,
    menuDiubah: 0,
    menuDisembunyikan: 0,
    tautanMati: [],
    akunMenganggur: [],
    akunTanpaJabatan: 0,
  },
};

const ubah = (f: (p: PotretSistem) => PotretSistem): PotretSistem => f(SEHAT);

describe("sistem sehat tidak menghasilkan temuan", () => {
  it("kesepuluh agen bersih pada potret yang sehat", () => {
    const laporan = jalankanSemuaAgen(SEHAT);
    expect(laporan).toHaveLength(10);
    const r = ringkasLaporan(laporan);
    expect(
      r.semuaTemuan,
      r.semuaTemuan.map((t) => `${t.agent}/${t.title}`).join(", "),
    ).toEqual([]);
  });

  it("setiap agen menyebut pertanyaannya dan batas cakupannya", () => {
    for (const l of jalankanSemuaAgen(SEHAT)) {
      expect(l.pertanyaan.length, l.id).toBeGreaterThan(10);
      // Cakupan tanpa kata "tidak" berarti agen mengklaim tahu segalanya.
      expect(
        l.cakupan,
        `${l.id} harus menyebut apa yang TIDAK dapat diperiksa`,
      ).toMatch(/tidak/i);
    }
  });
});

describe("pengumpulan data", () => {
  it("menemukan sumber data yang gagal dibaca", () => {
    const t = jalankanAgen(
      "pengumpulan",
      ubah((p) => ({
        ...p,
        pengumpulan: { ...p.pengumpulan, sumberGagal: ["pemakaian"] },
      })),
    ).temuan;
    expect(t[0]?.severity).toBe("kritis");
    expect(t[0]?.detail).toContain("pemakaian");
  });

  it("membedakan 'belum pernah ada' dari 'terlambat'", () => {
    const belum = jalankanAgen(
      "pengumpulan",
      ubah((p) => ({
        ...p,
        pengumpulan: {
          ...p.pengumpulan,
          terakhirTerkumpul: null,
          menitSejak: null,
        },
      })),
    ).temuan;
    expect(belum[0]?.title).toMatch(/belum ada data/i);

    const telat = jalankanAgen(
      "pengumpulan",
      ubah((p) => ({
        ...p,
        pengumpulan: { ...p.pengumpulan, menitSejak: 5000 },
      })),
    ).temuan;
    expect(telat[0]?.title).toMatch(/berhenti masuk/i);
  });

  it("tidak menuduh data berhenti bila masih dalam jadwal", () => {
    const t = jalankanAgen(
      "pengumpulan",
      ubah((p) => ({
        ...p,
        pengumpulan: { ...p.pengumpulan, menitSejak: 60, jadwalMenit: 1440 },
      })),
    ).temuan;
    expect(t).toEqual([]);
  });
});

describe("analisa data", () => {
  it("menyebut lonjakan bila tiga kali rata-rata", () => {
    const t = jalankanAgen(
      "analisa",
      ubah((p) => ({
        ...p,
        analisa: {
          ...p.analisa,
          lonjakan: { tanggal: "2026-11-20", kali: 4.2 },
        },
      })),
    ).temuan;
    expect(t.map((x) => x.fingerprint.split("|")[1])).toContain("lonjakan");
    expect(t[0]?.detail).toContain("4.2");
  });

  it("memperingatkan rata-rata durasi yang tidak wajar", () => {
    const t = jalankanAgen(
      "analisa",
      ubah((p) => ({ ...p, analisa: { ...p.analisa, rataDetik: 3 } })),
    ).temuan;
    expect(t.map((x) => x.fingerprint.split("|")[1])).toContain(
      "durasi-pendek",
    );
  });

  it("menghitung hari kosong, bukan mengabaikannya", () => {
    const t = jalankanAgen(
      "analisa",
      ubah((p) => ({ ...p, analisa: { ...p.analisa, hariTanpaData: 5 } })),
    ).temuan;
    expect(t.map((x) => x.fingerprint.split("|")[1])).toContain("hari-kosong");
  });

  it("tidak menyimpulkan sebab — hanya menyebut angka", () => {
    // Agen yang mengarang sebab lebih buruk daripada agen yang diam.
    const t = jalankanAgen(
      "analisa",
      ubah((p) => ({
        ...p,
        analisa: { ...p.analisa, lonjakan: { tanggal: "2026-11-20", kali: 9 } },
      })),
    ).temuan;
    expect(t[0]?.remedy).toMatch(/periksa|bandingkan/i);
    expect(t[0]?.detail).not.toMatch(/pasti|tentu karena|disebabkan oleh/i);
  });
});

describe("validasi", () => {
  it("menemukan menu yang menunjuk halaman tidak ada", () => {
    const t = jalankanAgen(
      "validasi",
      ubah((p) => ({
        ...p,
        validasi: { ...p.validasi, tautanMati: ["/halaman-hantu"] },
      })),
    ).temuan;
    expect(t[0]?.fingerprint.split("|")[1]).toBe("tautan-mati");
    expect(t[0]?.title).toContain("/halaman-hantu");
  });

  it("menyebut akun yang tidak pernah dipakai", () => {
    const t = jalankanAgen(
      "validasi",
      ubah((p) => ({
        ...p,
        validasi: { ...p.validasi, akunMenganggur: ["lama@nusaflora.id"] },
      })),
    ).temuan;
    // Surelnya disebut di judul; detail menjelaskan MENGAPA itu masalah.
    expect(`${t[0]?.title} ${t[0]?.detail}`).toContain("lama@nusaflora.id");
    expect(t[0]?.detail).toMatch(/tidak diawasi|permukaan serangan/i);
  });

  it("tidak berisik saat semuanya cocok", () => {
    expect(jalankanAgen("validasi", SEHAT).temuan).toEqual([]);
  });
});

describe("kesehatan", () => {
  it("menemukan aplikasi yang tidak menjawab", () => {
    const t = jalankanAgen(
      "kesehatan",
      ubah((p) => ({ ...p, kesehatan: { ...p.kesehatan, statusHttp: 503 } })),
    ).temuan;
    expect(t.map((x) => x.severity)).toContain("kritis");
    expect(t[0]?.title).toMatch(/gagal/i);
  });

  it("menemukan katalog yang tidak utuh", () => {
    const t = jalankanAgen(
      "kesehatan",
      ubah((p) => ({ ...p, kesehatan: { ...p.kesehatan, katalogPublik: 19 } })),
    ).temuan;
    expect(t).toHaveLength(1);
    expect(t[0]?.detail).toContain("19");
    expect(t[0]?.detail).toContain("25");
  });

  it("menemukan jejak audit yang rusak", () => {
    const t = jalankanAgen(
      "kesehatan",
      ubah((p) => ({ ...p, kesehatan: { ...p.kesehatan, auditValid: false } })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("audit-rusak"))).toBe(true);
  });

  it("tidak menuduh lambat untuk 2.500 ms ke bawah", () => {
    const t = jalankanAgen(
      "kesehatan",
      ubah((p) => ({ ...p, kesehatan: { ...p.kesehatan, responsMs: 2500 } })),
    ).temuan;
    expect(t).toEqual([]);
  });
});

describe("pemakaian", () => {
  it("menemukan angka yang mustahil (pengunjung > kunjungan)", () => {
    const t = jalankanAgen(
      "pemakaian",
      ubah((p) => ({
        ...p,
        pemakaian: {
          ...p.pemakaian!,
          pengunjungHariIni: 90,
          kunjunganHariIni: 40,
        },
      })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("mustahil"))).toBe(true);
    expect(t.find((x) => x.fingerprint.includes("mustahil"))?.severity).toBe(
      "kritis",
    );
  });

  it("memperingatkan saat angka hanya berasal dari berkas lokal", () => {
    const t = jalankanAgen(
      "pemakaian",
      ubah((p) => ({ ...p, pemakaian: { ...p.pemakaian!, sumber: "berkas" } })),
    ).temuan;
    // Menyembunyikan asal angka adalah cara paling halus untuk berbohong.
    expect(t.some((x) => x.fingerprint.includes("sumber-berkas"))).toBe(true);
  });

  it("menyebut 'senyap' bila belum ada kunjungan dan hari sudah berjalan", () => {
    const t = jalankanAgen(
      "pemakaian",
      ubah((p) => ({
        ...p,
        diambilPada: "2026-12-01T15:00:00.000Z",
        pemakaian: {
          ...p.pemakaian!,
          kunjunganHariIni: 0,
          pengunjungHariIni: 0,
        },
      })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("senyap"))).toBe(true);
  });

  it("tidak menyebut 'senyap' pada dini hari", () => {
    const t = jalankanAgen(
      "pemakaian",
      ubah((p) => ({
        ...p,
        diambilPada: "2026-12-01T02:00:00.000Z",
        pemakaian: {
          ...p.pemakaian!,
          kunjunganHariIni: 0,
          pengunjungHariIni: 0,
        },
      })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("senyap"))).toBe(false);
  });
});

describe("pengenal AI", () => {
  it("kritis saat kuota habis, dengan tindakan yang aman", () => {
    const t = jalankanAgen(
      "pengenal-ai",
      ubah((p) => ({ ...p, ai: { ...p.ai!, kuotaTerakhir: 0 } })),
    ).temuan;
    const kuota = t.find((x) => x.fingerprint.includes("kuota-habis"));
    expect(kuota?.severity).toBe("kritis");
    // Kuota habis bukan sesuatu yang bisa diperbaiki mesin; tindakan hanya mencatat.
    expect(kuota?.action).toBe("catat-insiden");
  });

  it("memperingatkan kuota menipis di bawah 10%", () => {
    const t = jalankanAgen(
      "pengenal-ai",
      ubah((p) => ({ ...p, ai: { ...p.ai!, kuotaTerakhir: 40 } })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("kuota-menipis"))).toBe(true);
  });

  it("kritis bila AI tidak siap", () => {
    const t = jalankanAgen(
      "pengenal-ai",
      ubah((p) => ({ ...p, ai: { ...p.ai!, siap: false } })),
    ).temuan;
    expect(
      t.some((x) => x.severity === "kritis" && x.title.match(/tidak siap/i)),
    ).toBe(true);
  });

  it("tidak menyimpulkan dari tiga kegagalan (sampel terlalu kecil)", () => {
    const t = jalankanAgen(
      "pengenal-ai",
      ubah((p) => ({ ...p, ai: { ...p.ai!, gagal24: 2, sukses24: 1 } })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("banyak-gagal"))).toBe(false);
  });

  it("menuduh pola gagal setelah sampel cukup", () => {
    const t = jalankanAgen(
      "pengenal-ai",
      ubah((p) => ({ ...p, ai: { ...p.ai!, gagal24: 8, sukses24: 2 } })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("banyak-gagal"))).toBe(true);
  });
});

describe("keamanan", () => {
  it("membedakan percobaan otomatis dari orang lupa sandi", () => {
    const ringan = jalankanAgen(
      "keamanan",
      ubah((p) => ({ ...p, keamanan: { ...p.keamanan, loginGagal24: 3 } })),
    ).temuan;
    const berat = jalankanAgen(
      "keamanan",
      ubah((p) => ({ ...p, keamanan: { ...p.keamanan, loginGagal24: 60 } })),
    ).temuan;
    expect(ringan.some((x) => x.fingerprint.includes("login-gagal"))).toBe(
      false,
    );
    expect(
      berat.find((x) => x.fingerprint.includes("login-gagal"))?.severity,
    ).toBe("kritis");
  });

  it("menemukan alamat bukan HTTPS", () => {
    const t = jalankanAgen(
      "keamanan",
      ubah((p) => ({
        ...p,
        keamanan: { ...p.keamanan, alamatSitus: "http://contoh.test" },
      })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("tanpa-https"))).toBe(true);
  });

  it("memperingatkan APK tanpa sidik", () => {
    const t = jalankanAgen(
      "keamanan",
      ubah((p) => ({ ...p, keamanan: { ...p.keamanan, sidikTerdaftar: [] } })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("tanpa-sidik"))).toBe(true);
  });

  it("menyarankan pembersihan sesi sebagai tindakan aman", () => {
    const t = jalankanAgen(
      "keamanan",
      ubah((p) => ({ ...p, keamanan: { ...p.keamanan, sesiAktif: 80 } })),
    ).temuan;
    expect(tindakanYangDisarankan(t)).toContain("purge-kedaluwarsa");
  });
});

describe("korpus", () => {
  it("menemukan monograf tanpa sitasi", () => {
    const t = jalankanAgen(
      "korpus",
      ubah((p) => ({
        ...p,
        korpus: { ...p.korpus, tanpaSitasi: ["sp-a", "sp-b"] },
      })),
    ).temuan;
    expect(t[0]?.detail).toContain("2");
    expect(t[0]?.detail).toMatch(/sp-a/);
  });

  it("kritis bila korpus kosong", () => {
    const t = jalankanAgen(
      "korpus",
      ubah((p) => ({ ...p, korpus: { ...p.korpus, flora: 0 } })),
    ).temuan;
    expect(
      t.some(
        (x) => x.severity === "kritis" && x.fingerprint.includes("kosong"),
      ),
    ).toBe(true);
  });
});

describe("kinerja dan rilis", () => {
  it("kritis untuk galat server — itu bug, bukan kesalahan pengguna", () => {
    const t = jalankanAgen(
      "kinerja",
      ubah((p) => ({
        ...p,
        kinerja: {
          endpoint: [{ jalur: "/api/scan/ai", p95Ms: 100, galat5xx: 4 }],
        },
      })),
    ).temuan;
    expect(t.find((x) => x.fingerprint.includes("galat-5xx"))?.severity).toBe(
      "kritis",
    );
  });

  it("menemukan versi yang tertinggal", () => {
    const t = jalankanAgen(
      "rilis",
      ubah((p) => ({ ...p, rilis: { ...p.rilis, versiBerjalan: "1.0.0" } })),
    ).temuan;
    expect(t.some((x) => x.fingerprint.includes("versi-beda"))).toBe(true);
  });
});

describe("identitas temuan dan tindakan", () => {
  it("sidik stabil antar pemeriksaan, sehingga temuan tidak berganda", () => {
    const rusak = ubah((p) => ({ ...p, korpus: { ...p.korpus, flora: 0 } }));
    const a = jalankanAgen("korpus", rusak).temuan.map((x) => x.fingerprint);
    const b = jalankanAgen("korpus", rusak).temuan.map((x) => x.fingerprint);
    expect(a).toEqual(b);
  });

  it("masalah yang berbeda punya sidik yang berbeda", () => {
    const a = jalankanAgen(
      "kesehatan",
      ubah((p) => ({ ...p, kesehatan: { ...p.kesehatan, statusHttp: 500 } })),
    ).temuan[0];
    const b = jalankanAgen(
      "kesehatan",
      ubah((p) => ({ ...p, kesehatan: { ...p.kesehatan, katalogPublik: 0 } })),
    ).temuan[0];
    expect(a?.fingerprint).not.toBe(b?.fingerprint);
  });

  it("hanya tiga tindakan aman yang pernah disarankan", () => {
    const semua = jalankanSemuaAgen({
      ...SEHAT,
      kesehatan: {
        ...SEHAT.kesehatan,
        statusHttp: 503,
        katalogPublik: 0,
        auditValid: false,
      },
      keamanan: {
        ...SEHAT.keamanan,
        loginGagal24: 99,
        sesiAktif: 99,
        alamatSitus: "http://x",
      },
      korpus: {
        ...SEHAT.korpus,
        flora: 0,
        tanpaSitasi: ["a"],
        resepMenggantung: ["b"],
      },
    });
    const tindakan = tindakanYangDisarankan(ringkasLaporan(semua).semuaTemuan);
    for (const t of tindakan) expect(TINDAKAN_AMAN).toContain(t);
    // Tidak ada tindakan yang menyentuh kode, konfigurasi, atau data pengguna.
    expect(tindakan).not.toContain("ubah-kode" as never);
    expect(tindakan).not.toContain("hapus-data" as never);
  });

  it("tindakan tidak berganda walau banyak temuan menyarankan hal yang sama", () => {
    const banyak = [
      ...jalankanAgen(
        "kesehatan",
        ubah((p) => ({
          ...p,
          kesehatan: {
            ...p.kesehatan,
            statusHttp: 500,
            katalogPublik: 0,
            auditValid: false,
          },
        })),
      ).temuan,
    ];
    expect(tindakanYangDisarankan(banyak)).toEqual(["catat-insiden"]);
  });

  it("setiap agen dalam daftar AGEN benar-benar dapat dijalankan", () => {
    for (const id of AGEN) {
      const l = jalankanAgen(id, SEHAT);
      expect(l.id).toBe(id);
      expect(l.nama.length).toBeGreaterThan(3);
    }
  });
});
