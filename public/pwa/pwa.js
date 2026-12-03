/*
 * NUSAFLORA — pendaftaran service worker untuk situs publik.
 *
 * Situs ini sebelumnya hanya salinan baca-saja: tanpa manifest, tanpa service
 * worker, sehingga Chrome tidak pernah menawarkan "Instal aplikasi". Padahal
 * seluruh isinya statis — justru bagian yang paling mudah dibuat luring.
 *
 * Berkas ini sengaja TERPISAH, bukan <script> sebaris di setiap halaman:
 *   · dapat di-cache peramban sekali, bukan diulang di 159 halaman;
 *   · tidak ada urusan escaping saat dibangkitkan dari templat;
 *   · setiap halaman memuatnya dengan `defer`, jadi tidak menghalangi bacaan.
 *
 * Kegagalan pendaftaran tidak boleh merusak apa pun. Tanpa service worker,
 * halaman tetap terbaca selama ada jaringan.
 */
(function () {
  "use strict";
  if (!("serviceWorker" in navigator)) return;

  /*
   * Cakupan ditentukan dari letak berkas ini sendiri, bukan dari halaman yang
   * sedang dibuka. Halaman di /spesies/sp-kelor/ sudah memakai awalan
   * "../../" untuk menunjuk berkas ini, tetapi service worker harus mendaftar
   * pada cakupan AKAR situs — kalau tidak, halaman lain tidak tercakup.
   */
  const skrip = document.currentScript || null;
  const dasar =
    skrip && skrip.src ? new URL(skrip.src) : new URL("/", location.href);
  /* /NUSAFLORA-.../pwa/pwa.js -> /NUSAFLORA-.../ */
  const akar = dasar.pathname.replace(/pwa\/pwa\.js$/, "");

  window.addEventListener("load", function () {
    navigator.serviceWorker
      .register(akar + "sw.js", { scope: akar })
      .catch(function () {
        /* Diam: tanpa SW halaman tetap berfungsi. */
      });
  });
})();
