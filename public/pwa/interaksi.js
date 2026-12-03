/*
 * NUSAFLORA — pemeriksa interaksi jamu & obat, dijalankan penuh di peramban.
 *
 * Aplikasi lengkap menghitung ini di server. Situs publik tidak punya server,
 * tetapi mesinnya tidak membutuhkan satu pun: ia membandingkan kata kunci obat
 * dengan daftar aturan yang sudah dibekukan. Jadi seluruh pemeriksaan dapat
 * berjalan di perangkat, tanpa mengirim apa pun ke mana pun.
 *
 * Itu penting untuk dua alasan:
 *   1. Data obat yang diminum seseorang adalah data pribadi. Tidak dikirim.
 *   2. Tetap berfungsi luring — pemeriksaan tidak berhenti saat sinyal hilang.
 *
 * Yang TIDAK dilakukan: menebak. Tanpa aturan yang cocok, jawabannya
 * TIDAK_DIKETAHUI - bukan "aman".
 */
(function () {
  "use strict";

  const NOISE = new Set([
    "obat",
    "dari",
    "yang",
    "dan",
    "untuk",
    "saya",
    "sedang",
    "minum",
    "dengan",
    "atau",
    "the",
    "and",
    "for",
    "suntik",
    "tablet",
    "kapsul",
  ]);

  /*
   * Ejaan Indonesia vs Inggris.
   *
   * Aturan korpus ditulis dengan ejaan farmakope Inggris ("paracetamol"),
   * sedangkan orang Indonesia mengetik "parasetamol" — dan pencocokan
   * substring tidak menghubungkan keduanya. Akibatnya input yang BENAR
   * secara ejaan Indonesia tidak cocok dengan apa pun, dan alat ini
   * menjawab "tidak dikenali" untuk obat yang paling sering diminum.
   *
   * Setiap varian dipetakan ke bentuk yang dipakai aturan, sehingga kedua
   * ejaan bekerja.
   */
  const EJAAN = new Map([
    ["parasetamol", "paracetamol"],
    ["asetaminofen", "paracetamol"],
    ["asam asetilsalisilat", "aspirin"],
    ["warfarina", "warfarin"],
    ["amlodipina", "amlodipin"],
    ["metformina", "metformin"],
    ["klopidogrel", "clopidogrel"],
    ["isoniazida", "isoniazid"],
    ["simvastatina", "simvastatin"],
    ["kaptopril", "captopril"],
  ]);

  /** Normalkan ejaan lalu buang tanda baca. */
  function normal(s) {
    let t = " " + s.toLowerCase() + " ";
    EJAAN.forEach(function (baku, varian) {
      t = t.split(varian).join(baku);
    });
    return t;
  }

  function tokens(s) {
    return normal(s)
      .toLowerCase()
      .split(/[^a-z0-9]+/g)
      .map(function (t) {
        return t.trim();
      })
      .filter(function (t) {
        return t.length > 2 && !NOISE.has(t);
      });
  }

  function cocok(aturan, obat) {
    const jerami = normal(obat);
    const t = tokens(obat);
    return aturan.with.some(function (kata) {
      const k = kata.toLowerCase().trim();
      if (!k) return false;
      if (jerami.indexOf(" " + k + " ") !== -1 || jerami.indexOf(k) !== -1)
        return true;
      return k.split(/\s+/).some(function (kt) {
        return kt.length > 3 && t.indexOf(kt) !== -1;
      });
    });
  }

  const URUT = { MERAH: 3, KUNING: 2, HIJAU: 1, TIDAK_DIKETAHUI: 0 };

  function nilai(data, obat) {
    const hasil = [];
    data.flora.forEach(function (f) {
      const kena = [];
      f.aturan.forEach(function (a) {
        if (cocok(a, obat)) kena.push(a);
      });
      /* Tanaman beracun tetap MERAH apa pun obatnya — toksisitas menang. */
      /*
       * Tingkat terburuk yang menang, BUKAN yang terakhir cocok.
       *
       * Versi pertama memakai reduce dengan pembanding yang salah dan
       * mengembalikan aturan TERAKHIR. Akibatnya Temulawak + warfarin —
       * yang aturannya MERAH, "efek antiplatelet menambah risiko
       * perdarahan" — tampil HIJAU karena aturan HIJAU-nya (metformin)
       * kebetulan dievaluasi belakangan. Pada alat yang menyangkut obat,
       * kesalahan arah seperti ini bisa melukai orang.
       */
      let tingkat = null;
      if (kena.length) {
        tingkat = kena.reduce(function (terburuk, a) {
          return URUT[a.level] > URUT[terburuk] ? a.level : terburuk;
        }, "HIJAU");
      }
      /*
       * Toksisitas menaikkan lantai, bukan menimpa.
       *
       * Tanaman beracun selalu MERAH untuk siapa pun — tetapi bila ia juga
       * punya aturan spesifik untuk obat ini, aturan itu tetap harus
       * terlihat. Versi sebelumnya menimpa `tingkat` sehingga Temulawak +
       * parasetamol (KUNING, beban hati) hilang di balik lima tanaman
       * beracun, dan ringkasan berkata "0 perlu pemantauan".
       */
      if (f.toksik && URUT[tingkat || "HIJAU"] < URUT.MERAH) tingkat = "MERAH";
      if (tingkat && tingkat !== "HIJAU") {
        hasil.push({ f: f, tingkat: tingkat, kena: kena });
      } else if (tingkat === "HIJAU") {
        hasil.push({ f: f, tingkat: tingkat, kena: kena });
      }
    });
    hasil.sort(function (a, b) {
      return URUT[b.tingkat] - URUT[a.tingkat];
    });
    return hasil;
  }

  function el(tag, kelas, teks) {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks != null) e.textContent = teks;
    return e;
  }

  function gambar(hasil, data, obat) {
    const keluar = document.getElementById("hasil");
    keluar.innerHTML = "";

    if (!obat.trim()) {
      keluar.appendChild(
        el(
          "p",
          "kosong",
          "Tulis nama obat dokter Anda dulu — misalnya warfarin, amlodipin, atau aspirin.",
        ),
      );
      return;
    }

    const merah = hasil.filter(function (h) {
      return h.tingkat === "MERAH";
    });
    const kuning = hasil.filter(function (h) {
      return h.tingkat === "KUNING";
    });
    const hijau = hasil.filter(function (h) {
      return h.tingkat === "HIJAU";
    });

    const ringkas = el(
      "div",
      "ringkas " +
        (merah.length ? "r-merah" : kuning.length ? "r-kuning" : "r-hijau"),
    );
    ringkas.appendChild(
      el(
        "p",
        "judul",
        merah.length
          ? "BERHENTI — ada risiko tinggi"
          : kuning.length
            ? "Hati-hati — perlu pemantauan"
            : "Tidak ada interaksi tercatat",
      ),
    );
    ringkas.appendChild(
      el(
        "p",
        "sub",
        merah.length +
          " risiko tinggi · " +
          kuning.length +
          " perlu pemantauan · " +
          hijau.length +
          " tanpa interaksi tercatat, dari " +
          hasil.length +
          " tanaman yang diperiksa.",
      ),
    );
    if (merah.length) {
      ringkas.appendChild(el("p", "tindakan", data.risiko.MERAH.action));
    }
    keluar.appendChild(ringkas);

    if (!hasil.length) {
      keluar.appendChild(
        el(
          "p",
          "kosong",
          'Nama obat itu tidak dikenali korpus. Ini BUKAN berarti aman — tanyakan ke apoteker. Coba tulis nama generiknya, misalnya "warfarin" bukan "Coumadin".',
        ),
      );
      return;
    }

    hasil.forEach(function (h) {
      const kartu = el("article", "kartu " + h.tingkat.toLowerCase());
      const kepala = el("div", "kepala");
      kepala.appendChild(el("h3", null, h.f.nama));
      kepala.appendChild(el("em", null, h.f.ilmiah));
      kepala.appendChild(
        el("span", "lencana " + h.tingkat.toLowerCase(), h.tingkat),
      );
      kartu.appendChild(kepala);

      if (h.f.toksik) {
        kartu.appendChild(
          el(
            "p",
            "catatan",
            "Tanaman ini beracun. Risikonya tidak bergantung pada obat yang Anda minum.",
          ),
        );
      }
      h.kena.forEach(function (a) {
        if (a.note) kartu.appendChild(el("p", "catatan", a.note));
        if (a.action) kartu.appendChild(el("p", "tindakan", a.action));
        kartu.appendChild(
          el("p", "kata", "Cocok dengan: " + a.with.join(", ")),
        );
      });
      const tautan = el("a", "tautan");
      /*
       * Halaman ini berada di <akar>/interaksi/. Naik satu tingkat, bukan
       * menempelkan "../" pada jalur yang masih berakhir "interaksi/".
       * Versi pertama menghasilkan ".../interaksi/../spesies/" — yang
       * dirapikan peramban, tetapi tidak dapat diandalkan dan tidak terbaca.
       */
      tautan.href = new URL(
        "../spesies/" + h.f.id + "/",
        location.href,
      ).pathname;
      tautan.textContent = "Monograf " + h.f.nama + " →";
      kartu.appendChild(tautan);
      keluar.appendChild(kartu);
    });

    keluar.appendChild(
      el(
        "p",
        "kosong",
        "Pemeriksaan ini memakai aturan yang tercatat di korpus, bukan basis data interaksi komersial. " +
          "Aturan yang tidak ada berarti belum diperiksa — bukan berarti aman. Selalu konfirmasi ke apoteker atau dokter.",
      ),
    );
  }

  function mulai() {
    const input = document.getElementById("obat");
    const tombol = document.getElementById("periksa");
    if (!input || !tombol) return;

    const keluar = document.getElementById("hasil");
    keluar.appendChild(el("p", "kosong", "Memuat data interaksi…"));

    fetch(
      location.pathname.replace(/[^/]*$/, "").replace(/\/$/, "/") +
        "../data/interaksi.json",
    )
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        const jalan = function () {
          gambar(nilai(data, input.value), data, input.value);
        };
        tombol.addEventListener("click", jalan);
        input.addEventListener("keydown", function (e) {
          if (e.key === "Enter") jalan();
        });
        keluar.innerHTML = "";
        keluar.appendChild(
          el(
            "p",
            "kosong",
            "Tulis nama obat dokter Anda dulu — misalnya warfarin, amlodipin, atau aspirin.",
          ),
        );
      })
      .catch(function () {
        keluar.innerHTML = "";
        keluar.appendChild(
          el(
            "p",
            "kosong",
            "Data interaksi tidak dapat dimuat. Periksa koneksi; setelah dibuka sekali, halaman ini bekerja luring.",
          ),
        );
      });
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", mulai);
  else mulai();
})();
