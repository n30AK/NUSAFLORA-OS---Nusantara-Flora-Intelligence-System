/*
 * NUSAFLORA OS — service worker.
 *
 * ── APA YANG DIBUAT LUAR JARING, DAN APA YANG TIDAK ────────────────────────
 * Yang di-cache hanya kerangka aplikasi dan halaman yang isinya tidak bergantung
 * pada siapa yang masuk: beranda, halaman kitab, naskah, resep. Halaman akun
 * (`/masuk`, `/saya`) TIDAK pernah di-cache — menyajikan halaman akun orang lain
 * dari cache kepada pengguna berikutnya di perangkat yang sama adalah kebocoran
 * privasi yang halus dan serius.
 *
 * Permintaan API tidak pernah di-cache. Hasil pindai dan interaksi bergantung
 * pada masukan saat itu; menyajikan jawaban lama sebagai jawaban baru lebih
 * berbahaya daripada menampilkan "tidak ada koneksi".
 *
 * ── STRATEGI ───────────────────────────────────────────────────────────────
 *  · Halaman  : jaringan dulu, cache bila gagal (network-first). Isi korpus
 *               jarang berubah, tetapi saat berubah orang harus melihat yang
 *               baru — bukan versi kemarin tanpa tanda apa pun.
 *  · Static   : cache dulu (cache-first). Berkas `/_next/static` berisi hash di
 *               namanya, jadi isinya tidak pernah berubah untuk nama yang sama.
 *  · Fallback : halaman `/luring` saat tidak ada jaringan dan halaman belum
 *               pernah dibuka.
 */

const VERSI = "nf-v1";
const KERANGKA = `${VERSI}-kerangka`;
const HALAMAN = `${VERSI}-halaman`;

/* Halaman yang disiapkan saat pemasangan: cukup untuk membuka aplikasi luring. */
const PRACACHE = [
  "/",
  "/kitab",
  "/naskah",
  "/resep",
  "/luring",
  "/icons/icon-192.png",
];

/* Halaman akun tidak boleh pernah masuk cache. */
const PRIBADI = /^\/(masuk|saya)(\/|$)/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(HALAMAN)
      // `addAll` gagal seluruhnya bila satu berkas gagal; `allSettled` membuat
      // satu halaman yang sedang galat tidak menggagalkan pemasangan.
      .then((cache) => Promise.allSettled(PRACACHE.map((u) => cache.add(u))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((kunci) =>
        Promise.all(
          kunci
            .filter((k) => !k.startsWith(VERSI))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  /*
   * Permintaan ke asal lain dibiarkan lewat — dengan satu pengecualian.
   *
   * Foto flora disajikan lewat penjalan gambar Next.js (`/_next/image`), yang
   * memakai asal yang sama, jadi ia otomatis masuk cache. Permintaan LANGSUNG
   * ke Wikimedia juga di-cache, dengan nama cache terpisah: tanpa itu, orang
   * yang membuka kitab saat luring hanya melihat kotak kosong, padahal foto itu
   * sudah pernah diunduh di perangkatnya.
   *
   * Host lain tetap dibiarkan lewat: menyimpan permintaan ke asal sembarang
   * berarti service worker ini menyimpan lebih banyak daripada yang diminta.
   */
  if (url.origin !== self.location.origin) {
    if (
      url.hostname === "upload.wikimedia.org" ||
      url.hostname === "thumb.wikimedia.org"
    ) {
      event.respondWith(
        caches.match(request).then(
          (ada) =>
            ada ||
            fetch(request).then((res) => {
              if (res.ok) {
                const salinan = res.clone();
                caches
                  .open(`${VERSI}-foto`)
                  .then((c) => c.put(request, salinan));
              }
              return res;
            }),
        ),
      );
    }
    return;
  }
  if (url.pathname.startsWith("/api/")) return;
  if (PRIBADI.test(url.pathname)) return;

  // Berkas build Next.js: namanya memuat hash, aman diambil dari cache dulu.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/")
  ) {
    event.respondWith(
      caches.match(request).then(
        (ada) =>
          ada ||
          fetch(request).then((res) => {
            const salinan = res.clone();
            caches.open(KERANGKA).then((c) => c.put(request, salinan));
            return res;
          }),
      ),
    );
    return;
  }

  // Navigasi halaman: jaringan dulu, cache sebagai cadangan.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const salinan = res.clone();
          caches.open(HALAMAN).then((c) => c.put(request, salinan));
          return res;
        })
        .catch(async () => {
          const ada = await caches.match(request);
          if (ada) return ada;
          const luring = await caches.match("/luring");
          return (
            luring ||
            new Response("Tidak ada koneksi.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }),
    );
  }
});
