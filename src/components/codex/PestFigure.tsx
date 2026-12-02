/**
 * Ikon gejala hama & penyakit.
 *
 * ── KENAPA BUKAN FOTO ─────────────────────────────────────────────────────
 * Foto gejala kunyit yang berlisensi jelas untuk dipakai komersial praktis
 * tidak ada di domain publik. Foto yang salah menemani teks yang benar lebih
 * berbahaya daripada diagram yang jujur: petani akan mencocokkan bentuk, bukan
 * makna. Jadi ikon ini menggambar GEJALANYA, bukan suasana kebun:
 *
 *   · daun-layu-hijau   — seluruh daun terkulai tetapi tetap hijau
 *   · lendir-susu       — potongan batang di air mengeluarkan benang putih susu
 *   · rimpang-berlubang — lubang gerekan dengan kotoran larva di rimpang
 *   · bercak-bercincin  — bercak besar dengan cincin bintik hitam
 *   · pucuk-mengering   — pucuk menguning, bagian bawah masih hijau
 *   · rimpang-busuk     — rimpang berair, kehitaman, berbau
 *
 * Warnanya mengikuti token aplikasi (daun #1B7A4D, emas #C9A86A), dan ikon
 * tetap terbaca dalam mode kontras tinggi karena bentuknya tidak bergantung
 * pada warna saja — setiap ikon punya `title` dan `desc` untuk pembaca layar.
 */

import type { PestFigure } from "@/lib/codex/pest-guide";

const LEAF = "#1B7A4D";
const LEAF_DIM = "#4C8A63";
const GOLD = "#C9A86A";
const SOIL = "#8B6F47";
const DANGER = "#B3453B";
const MILK = "#F3F1E7";

const FIGURE_TEXT: Record<PestFigure, { title: string; desc: string }> = {
  "daun-layu-hijau": {
    title: "Daun terkulai tetapi tetap hijau",
    desc: "Tiga helai daun besar menggantung ke bawah dengan warna hijau, bukan kuning. Ini ciri layu pembuluh: daun kehabisan air tetapi zat hijau daunnya belum rusak.",
  },
  "lendir-susu": {
    title: "Lendir putih susu dari potongan batang",
    desc: "Sepotong batang kunyit dicelupkan ke gelas air bening, dan dari potongannya mengalir benang lendir putih keruh. Ini uji Ralstonia yang paling meyakinkan.",
  },
  "rimpang-berlubang": {
    title: "Rimpang berlubang dengan kotoran larva",
    desc: "Rimpang kunyit berlubang-lubang bekas gerekan, dengan butir kotoran cokelat tua di sekitar lubang. Daging di dalamnya keropos.",
  },
  "bercak-bercincin": {
    title: "Bercak bulat dengan cincin bintik hitam",
    desc: "Daun hijau dengan satu bercak besar bertepi kekuningan; di tengahnya bintik-bintik hitam tersusun melingkar seperti cincin.",
  },
  "pucuk-mengering": {
    title: "Pucuk menguning, pangkal masih hijau",
    desc: "Batang semu kunyit dengan daun bagian atas menguning dan mengering, sementara daun bagian bawah masih hijau. Ini pola serangan penggerek dari dalam batang.",
  },
  "rimpang-busuk": {
    title: "Rimpang berair dan kehitaman",
    desc: "Rimpang dengan kulit keriput, daging kehitaman dan berair, dengan tetesan cairan di sekitarnya. Tanda pembusukan jamur, bukan aroma khas kunyit.",
  },
};

function FigureBody({ figure }: { figure: PestFigure }) {
  switch (figure) {
    case "daun-layu-hijau":
      return (
        <g>
          <rect x={10} y={44} width={60} height={4} rx={2} fill={SOIL} opacity={0.55} />
          <g fill={LEAF}>
            <path d="M40 44 C40 34 34 26 24 22 C22 32 28 41 40 44 Z" />
            <path d="M40 44 C40 32 46 22 58 16 C60 28 52 39 40 44 Z" />
            <path d="M40 44 C36 32 30 24 22 20 C22 32 30 41 40 44 Z" opacity={0.85} />
          </g>
          <g stroke={LEAF_DIM} strokeWidth={1.6} fill="none">
            <path d="M40 44 C34 38 28 34 24 22" />
            <path d="M40 44 C46 36 52 28 58 16" />
          </g>
          <g stroke={DANGER} strokeWidth={1.4} strokeDasharray="3 3" opacity={0.75}>
            <path d="M24 22 C20 30 18 38 22 44" />
            <path d="M58 16 C62 26 60 36 56 44" />
          </g>
        </g>
      );

    case "lendir-susu":
      return (
        <g>
          <path d="M22 26 L58 26 L52 62 Q40 68 28 62 Z" fill="#E8EEF7" stroke="#9AA9BC" strokeWidth={2} />
          <path d="M26 40 L54 40" stroke="#9AA9BC" strokeWidth={1.6} opacity={0.7} />
          <path d="M30 30 L52 30 L48 58 Q40 62 32 58 Z" fill="#CBD9EA" opacity={0.55} />
          <g stroke={LEAF} strokeWidth={3} fill="none" strokeLinecap="round">
            <path d="M36 24 L38 12" />
            <path d="M44 24 L43 10" />
          </g>
          <g stroke={MILK} strokeWidth={3} strokeLinecap="round" fill="none">
            <path d="M38 14 C41 20 37 26 40 32" />
            <path d="M43 14 C46 22 42 30 45 38" opacity={0.9} />
            <path d="M40 34 C43 42 40 50 42 56" opacity={0.85} />
          </g>
          <circle cx={40} cy={34} r={2.4} fill={MILK} />
        </g>
      );

    case "rimpang-berlubang":
      return (
        <g>
          <path
            d="M18 40 Q30 24 46 30 Q62 36 62 48 Q58 60 42 58 Q24 56 18 40 Z"
            fill={GOLD}
            stroke="#9A7B3C"
            strokeWidth={2}
          />
          <path d="M20 44 Q34 36 46 40" stroke="#E2C48A" strokeWidth={3} fill="none" />
          <g fill="#5B4520">
            <ellipse cx={32} cy={42} rx={4.6} ry={3.4} />
            <ellipse cx={46} cy={36} rx={3.6} ry={2.8} />
            <ellipse cx={50} cy={50} rx={4.2} ry={3} />
          </g>
          <g fill="#3A2C14" opacity={0.85}>
            <circle cx={27} cy={50} r={1.5} />
            <circle cx={29} cy={53} r={1.2} />
            <circle cx={54} cy={43} r={1.4} />
            <circle cx={37} cy={47} r={1.2} />
          </g>
        </g>
      );

    case "bercak-bercincin":
      return (
        <g>
          <path d="M30 12 C54 12 62 34 56 52 C50 66 30 68 20 54 C10 40 14 16 30 12 Z" fill={LEAF} />
          <path d="M32 18 L32 62" stroke={LEAF_DIM} strokeWidth={1.8} />
          <circle cx={38} cy={38} r={13} fill={GOLD} opacity={0.9} />
          <circle cx={38} cy={38} r={9} fill="#C8B17B" />
          <g fill="#3A2C14">
            <circle cx={38} cy={30.5} r={1.3} />
            <circle cx={43.4} cy={33.6} r={1.3} />
            <circle cx={45.4} cy={39.4} r={1.3} />
            <circle cx={42} cy={44.6} r={1.3} />
            <circle cx={35.6} cy={45.4} r={1.3} />
            <circle cx={31.6} cy={41} r={1.3} />
            <circle cx={32} cy={34.6} r={1.3} />
          </g>
        </g>
      );

    case "pucuk-mengering":
      return (
        <g>
          <rect x={10} y={46} width={60} height={4} rx={2} fill={SOIL} opacity={0.55} />
          <path d="M40 46 L40 20" stroke={LEAF_DIM} strokeWidth={3.4} strokeLinecap="round" />
          <g fill={LEAF}>
            <path d="M40 42 C30 40 24 34 22 28 C32 29 38 34 40 42 Z" />
            <path d="M40 46 C50 44 56 38 58 32 C48 33 42 38 40 46 Z" />
          </g>
          <g fill="#B08A3C">
            <path d="M40 26 C33 22 30 16 30 11 C37 13 40 19 40 26 Z" />
            <path d="M40 22 C47 18 50 12 50 8 C43 9 40 15 40 22 Z" />
          </g>
          <path d="M40 30 L40 16" stroke="#8A6A2A" strokeWidth={1.6} />
        </g>
      );

    case "rimpang-busuk":
      return (
        <g>
          <path
            d="M18 38 Q32 24 48 30 Q62 34 60 46 Q56 58 40 56 Q24 54 18 38 Z"
            fill="#6B5A3A"
            stroke="#4A3D26"
            strokeWidth={2}
          />
          <path d="M24 42 Q38 34 50 40" stroke="#8E7A52" strokeWidth={3} fill="none" />
          <g fill="#2E2718" opacity={0.9}>
            <ellipse cx={34} cy={44} rx={5} ry={3.6} />
            <ellipse cx={48} cy={46} rx={4} ry={3} />
          </g>
          <g stroke="#7FA0B8" strokeWidth={2.4} strokeLinecap="round" fill="none" opacity={0.9}>
            <path d="M30 57 L30 63" />
            <path d="M42 58 L42 65" />
            <path d="M52 54 L52 60" />
          </g>
        </g>
      );
  }
}

/**
 * Satu ikon gejala. Ukuran mengikuti `size`; latar putih kartu supaya garis
 * kuning emas tetap terlihat di mode gelap.
 */
export function PestFigureIcon({
  figure,
  size = 84,
}: {
  figure: PestFigure;
  size?: number;
}) {
  const text = FIGURE_TEXT[figure];
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg
        viewBox="0 0 80 70"
        width={size}
        height={(size * 70) / 80}
        role="img"
        aria-label={text.title}
        className="rounded-lg bg-white ring-1 ring-line/60"
      >
        <title>{text.title}</title>
        <desc>{text.desc}</desc>
        <rect width={80} height={70} rx={8} fill="#FFFFFF" />
        <FigureBody figure={figure} />
      </svg>
      <figcaption className="text-center text-[10px] leading-snug text-muted">{text.title}</figcaption>
    </figure>
  );
}

/** Semua gambar yang dikenal — dipakai uji supaya tidak ada nama tanpa ikon. */
export const FIGURE_KEYS = Object.keys(FIGURE_TEXT) as PestFigure[];

export { FIGURE_TEXT };
