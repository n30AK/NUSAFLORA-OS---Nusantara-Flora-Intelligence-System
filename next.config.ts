import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * Security headers applied to every response.
 *
 * Framing: we deliberately do NOT send `X-Frame-Options: SAMEORIGIN`.
 * The app is designed to be embedded by the hosting preview/proxy origin
 * (and by government partner dashboards), so framing is governed by a CSP
 * `frame-ancestors` directive instead:
 *   - in production: only the configured site origin + its subdomains;
 *   - in development: also the sandbox preview host (`*.e2b.app`).
 * Using `frame-ancestors` keeps clickjacking protection while allowing the
 * explicitly trusted embedder.
 */
const siteOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_SITE_URL
      ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin
      : "";
  } catch {
    return "";
  }
})();

const frameAncestors = [
  "'self'",
  ...(siteOrigin ? [siteOrigin] : []),
  ...(isProd ? [] : ["https://*.e2b.app", "https://*.arena.ai"]),
].join(" ");

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js injects inline bootstrap scripts; styles are inline via Tailwind runtime tokens.
  "script-src 'self' 'unsafe-inline'" + (isProd ? "" : " 'unsafe-eval'"),
  "style-src 'self' 'unsafe-inline'",
  /*
   * Foto flora disajikan dari Wikimedia Commons, bukan dibundel ke repo —
   * lihat `src/lib/codex/foto-flora.ts` untuk alasannya. Host gambar Commons
   * karena itu harus diizinkan; tidak ada host lain.
   */
  "img-src 'self' data: blob: https://upload.wikimedia.org",
  "font-src 'self' data:",
  "connect-src 'self'" + (isProd ? "" : " ws: wss:"),
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  `frame-ancestors ${frameAncestors}`,
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  {
    key: "Permissions-Policy",
    /*
     * Kamera: `self` SAJA tidak cukup.
     *
     * `camera=(self)` berarti "hanya origin dokumen ini". Ketika aplikasi
     * dibuka di dalam <iframe> — persis seperti pratinjau sandbox — dokumen
     * induklah yang memegang izin, dan bingkai yang tidak menyebut dirinya
     * di `allow="camera"` akan DIBLOKIR kebijakan sebelum pengguna sempat
     * menekan "Izinkan". Gejalanya menyesatkan: pesan "Akses kamera tidak
     * diberikan", seolah pengguna menolak.
     *
     * Karena itu origin pratinjau (dan pola wildcard-nya) didaftarkan
     * eksplisit. Di produksi hanya origin situs sendiri yang diizinkan.
     * Tidak ada perluasan izin lain: mikrofon dan pembayaran tetap mati.
     */
    /*
     * Pratinjau sandbox TIDAK dijalankan dalam mode pengembangan: `next start`
     * menyetel NODE_ENV=production, jadi daftar khusus-dev tidak pernah aktif
     * di sana. Origin pratinjau karena itu didaftarkan tanpa syarat — ia
     * bukan origin situs produksi, jadi tidak memperluas izin di sana.
     */
    value: `camera=(${[
      "self",
      ...(siteOrigin ? [siteOrigin] : []),
      "https://*.e2b.app",
      "https://*.arena.site",
      "https://*.arena.ai",
    ].join(" ")}), microphone=(), geolocation=(self), payment=()`,
  },
  {
    key: "Strict-Transport-Security",
    value: isProd
      ? "max-age=63072000; includeSubDomains; preload"
      : "max-age=0",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  experimental: {
    // Trim the client bundle for the QR image component.
    optimizePackageImports: ["qrcode"],
  },
  /*
   * Foto flora TIDAK melewati penjalan gambar Next.js — lihat
   * `src/components/codex/FotoFlora.tsx`. Karena itu tidak ada `remotePatterns`
   * di sini: daftar host yang diizinkan hanya akan berguna kalau `<Image>`
   * dipakai dengan URL jarak jauh, dan menuliskan konfigurasi yang tidak
   * terpakai akan membuat orang berikutnya mengira fotonya dioptimalkan.
   *
   * Yang tetap dibutuhkan adalah `img-src` di CSP — lihat `Content-Security-
   * Policy` di bawah.
   */
  async redirects() {
    // The companion was renamed from "Tabib Virtual" to "Pustaka Taru".
    // The old path was live, so it must keep resolving rather than 404.
    return [
      {
        source: "/tabib",
        destination: "/pustaka-taru",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Nusaflora-Api", value: "v1" },
        ],
      },
    ];
  },
};

export default nextConfig;
