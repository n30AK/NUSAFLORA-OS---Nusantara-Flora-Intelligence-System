/**
 * NUSAFLORA OS — pembaca ciri botani dari piksel.
 *
 * ── MENGAPA MODUL INI ADA ─────────────────────────────────────────────────
 * Versi pertama Herba-Scan memakai hash SHA-256 dari berkas foto sebagai
 * "sidik daun". Hash berkas tidak memuat satu pun informasi tentang tanaman:
 * dua foto kunyit yang sama persis pun menghasilkan sidik berbeda, dan
 * foto batu menghasilkan sidik yang sama sahnya dengan foto daun. Akibatnya
 * hasil scan selalu terasa acak.
 *
 * Modul ini menggantinya dengan pengukuran yang benar-benar berasal dari
 * gambar: sebaran warna, bentuk bidang daun, kerapian tepi, pola pertulangan,
 * simetri, dan kekasaran permukaan. Semuanya fungsi murni atas array piksel,
 * sehingga dapat diuji tanpa kamera dan dapat berjalan di perangkat pengguna
 * (foto tidak perlu meninggalkan ponsel).
 *
 * ── BATAS YANG DIKATAKAN TERANG-TERANG ────────────────────────────────────
 * Ini bukan jaringan saraf terlatih dan tidak berpura-pura menjadi satu.
 * Yang dapat diukur hanyalah ciri yang terlihat: bentuk, warna, tepi,
 * pertulangan. Spesies yang secara foto hampir kembar (kunyit vs temulawak)
 * tidak akan terpisah oleh modul ini, dan hasilnya selalu menyebutkan ciri
 * mana yang cocok dan mana yang tidak, bukan satu angka tanpa alasan.
 */

/** Ciri terukur yang diambil dari satu foto. Semua nilai 0..1. */
export interface LeafObservation {
  /** Porsi piksel yang terbaca sebagai jaringan daun hijau. */
  readonly leafFraction: number;
  /** Porsi piksel kecokelatan/kering (daun tua, batang, tanah). */
  readonly brownFraction: number;
  /** Porsi piksel jenuh yang bukan hijau dan bukan cokelat (mahkota bunga). */
  readonly flowerFraction: number;
  /** Warna mahkota dominan, bila ada. */
  readonly flowerHue: FlowerHue;
  /** Rona daun dominan. */
  readonly leafHue: LeafHue;
  /** Panjang : lebar bidang daun (1 = bulat, >3 = memanjang). */
  readonly aspect: number;
  /** Kategori bentuk yang paling dekat dengan rasio di atas. */
  readonly shape: LeafShape;
  /**
   * Apakah `shape` layak dipercaya. Foto yang memuat beberapa helai daun
   * sekaligus menghasilkan satu bidang gabungan; rasionya lalu menggambarkan
   * rumpun, bukan daun. Bila `false`, bentuk TIDAK dipakai menilai kecocokan.
   */
  readonly shapeCertain: boolean;
  /** Kepadatan bidang: 1 = satu helai utuh, rendah = gabungan/tidak rapi. */
  readonly bladeSolidity: number;
  /** 1 = tepi rata dan rapi; 0 = tepi sangat berlekuk/bergerigi. */
  readonly marginSmoothness: number;
  /** Kekuatan pola pertulangan melintang terhadap latar daun. */
  readonly veinContrast: number;
  /** Kategori pertulangan yang paling masuk akal dari pola tersebut. */
  readonly venation: LeafVenation;
  /** Simetri kiri–kanan bidang daun. */
  readonly symmetry: number;
  /** Kekasaran permukaan: 1 = mengkilap rata, 0 = berbulu/bertekstur. */
  readonly smoothness: number;
  /** Kejelasan subjek: seberapa tegas daun terpisah dari latar. */
  readonly subjectClarity: number;
  /** Kekuatan garis memanjang (searah sumbu daun). */
  readonly veinAlong: number;
  /** Kekuatan garis melintang (dari ibu tulang ke tepi). */
  readonly veinAcross: number;
  /** Berapa banyak pengukuran yang layak dipakai (0..6). */
  readonly usableFeatures: number;
  /** Catatan manusiawi tentang kualitas foto. */
  readonly qualityNote: string;
}

export type LeafShape = "lanceolate" | "ovate" | "elliptic" | "oblong" | "heart" | "triangular";
export type LeafVenation = "pinnate" | "parallel" | "palmate";
export type LeafHue = "dark-green" | "light-green" | "glossy-green" | "reddish" | "unknown";
export type FlowerHue = "purple" | "yellow" | "white" | "red" | "none";

/** RGBA seperti yang keluar dari canvas `getImageData`. */
export interface RgbaImage {
  readonly data: Uint8ClampedArray | readonly number[];
  readonly width: number;
  readonly height: number;
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const round3 = (n: number) => Math.round(n * 1000) / 1000;

interface Hsv {
  readonly h: number; // 0..360
  readonly s: number; // 0..1
  readonly v: number; // 0..1
}

function toHsv(r: number, g: number, b: number): Hsv {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  if (h < 0) h += 360;
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

const isGreen = (p: Hsv) => p.s >= 0.12 && p.v >= 0.08 && p.h >= 65 && p.h <= 175;
const isBrown = (p: Hsv) => p.s >= 0.18 && p.v >= 0.08 && p.v <= 0.72 && (p.h < 45 || p.h > 340);
/**
 * Bunga = piksel yang jenuh warnanya DAN tidak mungkin sekadar daun yang
 * kena matahari.
 *
 * Kuning matahari pada daun (hue 45–70, kecerahan menengah) adalah sumber
 * bunga palsu terbesar — setiap foto di bawah sinar pagi akan melaporkan
 * "bunga kuning". Karena itu kuning hanya dihitung bunga bila sangat terang
 * atau sangat pekat; ungu dan merah tidak memiliki kembaran pada dedaunan,
 * jadi cukup saturasi.
 */
const isBloom = (p: Hsv): boolean => {
  if (isGreen(p)) return false;
  // Kuning: hanya bila terang dan pekat — kuning matahari pada daun jauh lebih
  // kusam daripada mahkota bunga.
  if (p.h >= 38 && p.h < 72) return p.s > 0.62 && p.v > 0.72;
  // Ungu tidak punya kembaran pada dedaunan sehat.
  if (p.h >= 260 && p.h < 325) return p.s > 0.38 && p.v > 0.25;
  // Merah: harus benar-benar merah dan terang; tanah, kulit kayu, dan daun
  // tua yang kecokelatan tidak lolos.
  if (p.h < 10 || p.h > 348) return p.s > 0.68 && p.v > 0.5;
  return false;
};

/**
 * Baca satu foto menjadi ciri botani.
 *
 * Fungsi ini sengaja memaafkan: foto ponsel miring, terpotong, atau berlatar
 * ramai tetap menghasilkan sesuatu — dengan `usableFeatures` yang rendah dan
 * `qualityNote` yang menjelaskan apa yang perlu diulang.
 */
export function observeLeaf(image: RgbaImage): LeafObservation {
  const { data, width, height } = image;
  const total = width * height;
  if (total === 0 || data.length < total * 4) {
    return blankObservation("Foto belum terbaca. Coba pilih ulang berkasnya.");
  }

  // ── 1 · Sensus warna ────────────────────────────────────────────────────
  const step = Math.max(1, Math.floor(Math.sqrt(total / 120_000))); // batasi ~120k piksel
  let green = 0;
  let brown = 0;
  let sampled = 0;
  let hueSum = 0;
  let hueWeight = 0;
  let satGreen = 0;
  let valGreen = 0;
  const flowerHues = { red: 0, yellow: 0, purple: 0 };
  const bloom = { pixels: 0, minX: width, minY: height, maxX: -1, maxY: -1 };

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      const p = toHsv(data[i]!, data[i + 1]!, data[i + 2]!);
      sampled += 1;
      if (isBloom(p)) {
        bloom.pixels += 1;
        if (x < bloom.minX) bloom.minX = x;
        if (y < bloom.minY) bloom.minY = y;
        if (x > bloom.maxX) bloom.maxX = x;
        if (y > bloom.maxY) bloom.maxY = y;
        if ((p.h < 14 || p.h > 342) && p.s > 0.6) flowerHues.red += 1;
        else if (p.h >= 38 && p.h < 72) flowerHues.yellow += 1;
        else if (p.h >= 260 && p.h < 325) flowerHues.purple += 1;
      }
      if (isGreen(p)) {
        green += 1;
        hueSum += p.h;
        hueWeight += 1;
        satGreen += p.s;
        valGreen += p.v;
      } else if (isBrown(p)) {
        brown += 1;
      }
      /*
       * Putih sengaja TIDAK dihitung sebagai bunga.
       *
       * Latar meja, kertas, dan dinding sama putihnya dengan bunga kelor atau
       * anggrek bulan, sehingga setiap foto berlatar terang akan menghasilkan
       * "bunga putih" palsu — dan itu membuat pencocokan memilih tumbuhan yang
       * salah dengan yakin. Lebih jujur mengatakan "tidak terlihat" daripada
       * mengarang bunga yang tidak ada di foto.
       */
    }
  }

  const leafFraction = green / sampled;
  const brownFraction = brown / sampled;
  const flowerFraction = bloom.pixels / sampled;
  const meanGreenHue = hueWeight > 0 ? hueSum / hueWeight : 0;
  const meanSat = hueWeight > 0 ? satGreen / hueWeight : 0;
  const meanVal = hueWeight > 0 ? valGreen / hueWeight : 0;

  const leafHue: LeafHue =
    leafFraction < 0.04
      ? "unknown"
      : meanSat > 0.62 && meanVal > 0.42
        ? "glossy-green"
        : meanGreenHue < 95
          ? "light-green"
          : meanVal < 0.3
            ? "dark-green"
            : "dark-green";

  const hueTotal = flowerHues.red + flowerHues.yellow + flowerHues.purple;
  const bloomBoxShare =
    bloom.pixels > 0
      ? ((bloom.maxX - bloom.minX + 1) * (bloom.maxY - bloom.minY + 1)) / (width * height)
      : 0;
  const flowerHue: FlowerHue =
    hueTotal < sampled * 0.006 || bloomBoxShare < 0.008
      ? "none"
      : flowerHues.red >= flowerHues.yellow && flowerHues.red >= flowerHues.purple
        ? "red"
        : flowerHues.yellow >= flowerHues.purple
          ? "yellow"
          : "purple";

  // ── 2 · Bentuk bidang daun ──────────────────────────────────────────────
  const maskResult = buildMask(data, width, height, step);
  const { mask, grid, keep, cols } = maskResult;
  const box = mask.bounds;
  const usableShape = box.width >= 8 && box.height >= 8;
  const rawAspect = usableShape ? box.width / box.height : 1;
  // Bidang daun memanjang vertikal maupun horizontal sama-sama sah.
  const aspect = rawAspect < 1 ? 1 / rawAspect : rawAspect;
  const shape = classifyShape(aspect, mask.leftRightSymmetry, box);
  const bladeSolidity = mask.solidity;
  // Satu helai daun mengisi kotak pembungkusnya dengan rapat (elips ≈ 0,79).
  // Rumpun daun yang saling menumpuk jauh lebih jarang di dalam kotaknya.
  /*
   * Bentuk hanya dinilai bila foto memuat SATU helai daun.
   *
   * Tiga syarat, semuanya perlu: bidangnya menutupi sekitar seperempat bingkai
   * (bukan rumpun yang menjalar), solid-nya tinggi (bukan gugusan dedaunan
   * yang berlubang), dan kotak pembungkusnya besar.
   */
  const boxShareRaw = (box.width * box.height) / ((width / step) * (height / step));
  const shapeCertain =
    usableShape && bladeSolidity >= 0.6 && box.width >= 24 && box.height >= 24 && boxShareRaw <= 0.66;

  // ── 3 · Tepi, pertulangan, tekstur, simetri ─────────────────────────────
  const marginSmoothness = mask.rowCount > 0 ? mask.edgeSmoothness : 0;
  const vein = measureVenation(data, mask, grid, keep, width, step, cols);
  const veinContrast = vein.strength;
  const venation = classifyVenation(vein);
  const symmetry = mask.leftRightSymmetry;
  /*
   * Kilap permukaan dilemahkan, bukan diukur.
   *
   * Setiap foto kamera ponsel mengandung derau sensor dan bayangan mikro yang
   * membuat entropi kecerahan selalu tinggi. Pada foto sungguhan, pembacaan
   * "berbulu" muncul untuk semua tanaman — kunyit, kelor, dan pisang sekaligus.
   * Ciri ini karena itu berhenti menjadi bukti pencocokan (bobotnya dicabut di
   * mesin) dan hanya ditampilkan sebagai catatan.
   */
  const smoothness = clamp01(1 - Math.min(1, mask.intensityEntropy * 0.55));

  // ── 4 · Kejelasan subjek ────────────────────────────────────────────────
  /*
   * Subjek harus benar-benar mengisi bingkai. Titik dua piksel di tengah foto
   * putih memiliki bidang yang "penuh" dan simetris sempurna, tetapi bukan
   * daun — tanpa syarat ukuran, modul ini akan melaporkannya sebagai foto
   * yang layak dibaca.
   */
  const boxShare = (box.width * box.height) / Math.max(1, (width / step) * (height / step));
  const subjectClarity = clamp01(
    (mask.fillRatio * 0.5 + clamp01(leafFraction / 0.4) * 0.5) * clamp01(boxShare / 0.06),
  );

  const bigEnough = box.width >= 24 && box.height >= 24 && boxShare >= 0.01;
  const features = bigEnough
    ? [
        usableShape,
        marginSmoothness > 0.05,
        veinContrast > 0.02,
        symmetry > 0.2,
        leafFraction > 0.06,
        flowerHue !== "none",
      ].filter(Boolean).length
    : 0;

  let qualityNote: string;
  if (leafFraction < 0.04) {
    qualityNote =
      "Hampir tidak ada daun terbaca di foto. Dekatkan kamera ke satu helai daun dan hindari latar yang ramai.";
  } else if (!bigEnough) {
    qualityNote =
      "Daun terlalu kecil di bingkai atau terpotong sebagian besar. Isi sekitar sepertiga layar dengan satu helai daun.";
  } else if (features <= 2) {
    qualityNote =
      "Foto terbaca sebagian. Hasil di bawah ini adalah dugaan awal — sebutkan juga nama tanaman bila Anda sudah mencurigainya.";
  } else {
    qualityNote = "Foto terbaca dengan baik.";
  }

  return {
    leafFraction: round3(leafFraction),
    brownFraction: round3(brownFraction),
    flowerFraction: round3(flowerFraction),
    flowerHue,
    leafHue,
    aspect: Math.round(aspect * 100) / 100,
    shape,
    shapeCertain,
    bladeSolidity: round3(bladeSolidity),
    marginSmoothness: round3(marginSmoothness),
    veinContrast: round3(veinContrast),
    veinAlong: round3(vein.along),
    veinAcross: round3(vein.across),
    venation,
    symmetry: round3(symmetry),
    smoothness: round3(smoothness),
    subjectClarity: round3(subjectClarity),
    usableFeatures: features,
    qualityNote,
  };
}

function blankObservation(note: string): LeafObservation {
  return {
    leafFraction: 0,
    brownFraction: 0,
    flowerFraction: 0,
    flowerHue: "none",
    leafHue: "unknown",
    aspect: 1,
    shape: "ovate",
    shapeCertain: false,
    bladeSolidity: 0,
    marginSmoothness: 0,
    veinContrast: 0,
    veinAlong: 0,
    veinAcross: 0,
    venation: "pinnate",
    symmetry: 0,
    smoothness: 0.5,
    subjectClarity: 0,
    usableFeatures: 0,
    qualityNote: note,
  };
}

interface MaskStats {
  readonly pixels: number;
  readonly bounds: { x0: number; y0: number; x1: number; y1: number; width: number; height: number };
  readonly fillRatio: number;
  /** Kerapian tepi: 1 = tepi halus, 0 = bergerigi. */
  readonly edgeSmoothness: number;
  /** Kuatnya garis gelap melintang di dalam daun. */
  readonly veinContrast: number;
  /** Simetri kiri–kanan (0..1). */
  readonly leftRightSymmetry: number;
  /** Kepadatan bidang di dalam kotak pembungkus (0..1). */
  readonly solidity: number;
  /** Entropi kecerahan di dalam daun (0..1). */
  readonly intensityEntropy: number;
  readonly rowCount: number;
}

/**
 * Bangun bidang daun: piksel hijau + piksel yang diapit hijau (lubang kecil
 * pada daun tetap dihitung sebagai daun). Bentuk inilah yang diukur.
 */
function buildMask(
  data: Uint8ClampedArray | readonly number[],
  width: number,
  height: number,
  step: number,
): { mask: MaskStats; grid: Uint8Array; keep: number; cols: number } {
  const cols = Math.ceil(width / step);
  const rows = Math.ceil(height / step);
  const grid = new Uint8Array(cols * rows);
  /** Kecerahan tiap piksel hijau (0..1) — dipakai memilih subjek. */
  const bright = new Float32Array(cols * rows);

  let minX = cols;
  let minY = rows;
  let maxX = -1;
  let maxY = -1;
  let pixels = 0;

  for (let gy = 0; gy < rows; gy += 1) {
    for (let gx = 0; gx < cols; gx += 1) {
      const x = gx * step;
      const y = gy * step;
      if (x >= width || y >= height) continue;
      const i = (y * width + x) * 4;
      const p = toHsv(data[i]!, data[i + 1]!, data[i + 2]!);
      if (isGreen(p)) {
        grid[gy * cols + gx] = 1;
        bright[gy * cols + gx] = p.v;
        pixels += 1;
        if (gx < minX) minX = gx;
        if (gy < minY) minY = gy;
        if (gx > maxX) maxX = gx;
        if (gy > maxY) maxY = gy;
      }
    }
  }

  if (pixels === 0) {
    return {
      mask: {
        pixels: 0,
        bounds: { x0: 0, y0: 0, x1: 0, y1: 0, width: 0, height: 0 },
        fillRatio: 0,
        edgeSmoothness: 0,
        veinContrast: 0,
        leftRightSymmetry: 0,
        solidity: 0,
        intensityEntropy: 0,
        rowCount: 0,
      },
      grid,
      keep: 0,
      cols,
    };
  }

  /*
   * Ambil HANYA gumpalan hijau terbesar.
   *
   * Foto tanaman hampir selalu punya latar: dedaunan lain, rumput, pot,
   * pagar. Tanpa langkah ini, "bentuk daun" yang terukur adalah gabungan
   * seluruh latar — daun kecubung yang bulat telur terbaca memanjang karena
   * dedaunan di belakangnya ikut dihitung. Gumpalan terbesar hampir selalu
   * adalah daun yang difoto, karena pengguna mengisi bingkai dengannya.
   */
  const keep = subjectComponent(grid, bright, cols, rows);
  if (keep === 0) {
    return { mask: emptyMask(), grid, keep: 0, cols };
  }
  minX = cols;
  minY = rows;
  maxX = -1;
  maxY = -1;
  pixels = 0;
  for (let gy = 0; gy < rows; gy += 1) {
    for (let gx = 0; gx < cols; gx += 1) {
      if (grid[gy * cols + gx] !== keep) continue;
      pixels += 1;
      if (gx < minX) minX = gx;
      if (gy < minY) minY = gy;
      if (gx > maxX) maxX = gx;
      if (gy > maxY) maxY = gy;
    }
  }

  // Isi lubang: piksel non-hijau yang diapit hijau kiri dan kanan pada baris
  // yang sama ikut dihitung, supaya tulang daun pucat tidak memecah bidang.
  for (let gy = minY; gy <= maxY; gy += 1) {
    for (let gx = minX; gx <= maxX; gx += 1) {
      if (grid[gy * cols + gx] === keep) continue;
      let left = false;
      for (let k = gx - 1; k >= minX; k -= 1) {
        if (grid[gy * cols + k] === keep) {
          left = true;
          break;
        }
      }
      if (!left) continue;
      for (let k = gx + 1; k <= maxX; k += 1) {
        if (grid[gy * cols + k] === keep) {
          grid[gy * cols + gx] = keep;
          break;
        }
      }
    }
  }

  const box = {
    x0: minX,
    y0: minY,
    x1: maxX,
    y1: maxY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };

  // Lebar bidang per baris → ukur kerapian tepi.
  const widths: number[] = [];
  let filled = 0;
  for (let gy = minY; gy <= maxY; gy += 1) {
    let first = -1;
    let last = -1;
    let count = 0;
    for (let gx = minX; gx <= maxX; gx += 1) {
      if (grid[gy * cols + gx] === keep) {
        if (first === -1) first = gx;
        last = gx;
        count += 1;
      }
    }
    if (first !== -1) {
      widths.push(last - first + 1);
      filled += count;
    } else {
      widths.push(0);
    }
  }

  const fillRatio = filled / (box.width * box.height);
  const edgeSmoothness = widthSmoothness(widths);

  // Pertulangan: bandingkan naik-turunnya kecerahan antar piksel di dalam
  // daun terhadap kecerahan rata-ratanya. Tulang daun menghasilkan riak
  // gelap-terang berulang; permukaan polos tidak.
  const { contrast: veinContrast, entropy: intensityEntropy, periodicity } = veilAndTexture(
    data,
    grid,
    keep,
    cols,
    minX,
    maxX,
    minY,
    maxY,
    step,
    width,
  );

  const symmetry = mirrorSymmetry(grid, keep, cols, box);

  return {
    mask: {
      pixels,
      bounds: box,
      fillRatio: clamp01(fillRatio),
      edgeSmoothness,
      veinContrast: clamp01(veinContrast * 0.7 + periodicity * 0.3),
      leftRightSymmetry: symmetry,
      solidity: clamp01(fillRatio),
      intensityEntropy,
      rowCount: widths.filter((w) => w > 0).length,
    },
    grid,
    keep,
    cols,
  };
}

function emptyMask(): MaskStats {
  return {
    pixels: 0,
    bounds: { x0: 0, y0: 0, x1: 0, y1: 0, width: 0, height: 0 },
    fillRatio: 0,
    edgeSmoothness: 0,
    veinContrast: 0,
    leftRightSymmetry: 0,
    solidity: 0,
    intensityEntropy: 0,
    rowCount: 0,
  };
}

/**
 * Labeli gumpalan hijau yang bersambung (4-tetangga) lalu kembalikan label
 * gumpalan terbesar. Nilai 0 berarti tidak ada hijau sama sekali.
 */
/**
 * Pilih bidang yang paling mungkin adalah TANAMAN YANG DIFOTO.
 *
 * Latar belakang pada foto jarak dekat hampir selalu berupa dedaunan lain
 * yang gelap dan saling menyambung; dalam foto uji, seluruh latar menyatu
 * menjadi satu gumpalan 79.000 piksel — lebih besar daripada daunnya sendiri.
 * Karena itu "gumpalan terbesar" saja salah.
 *
 * Yang membedakan subjek adalah cahaya: pengguna mendekatkan kamera ke daun
 * yang terkena cahaya, sementara latar tertinggal lebih gelap. Jadi bidang
 * dipilih dengan dua langkah:
 *   1. ambil 10% piksel hijau paling terang sebagai benih,
 *   2. tumbuhkan benih ke piksel hijau tetangga yang kecerahannya masih
 *      sekelas (≥65% kecerahan benih).
 *
 * Bila hasilnya terlalu kecil (foto gelap rata), kembali ke seluruh bidang
 * hijau — lebih baik mengukur apa adanya daripada menolak foto yang sah.
 */
function subjectComponent(
  grid: Uint8Array,
  bright: Float32Array,
  cols: number,
  rows: number,
): number {
  const greens: number[] = [];
  for (let i = 0; i < grid.length; i += 1) if (grid[i] === 1) greens.push(i);
  if (greens.length === 0) return 0;

  const values = greens.map((i) => bright[i]!).sort((a, b) => a - b);
  const seedLevel = values[Math.floor(values.length * 0.9)] ?? values[values.length - 1]!;
  const floor = Math.max(0.16, seedLevel * 0.65);

  // Benih: piksel yang mencapai 92% kecerahan benih.
  /*
   * Bila kecerahan hijau hampir rata (di luar ~4% teratas), foto tidak punya
   * subjek terang dan latar gelap — misalnya foto makro satu daun. Menumbuhkan
   * benih di sini hanya akan memilih bercak acak, jadi seluruh bidang dipakai.
   */
  const spread = seedLevel - (values[0] ?? 0);
  if (spread < 0.06) {
    for (let i = 0; i < grid.length; i += 1) grid[i] = grid[i] === 1 ? 2 : 0;
    return 2;
  }

  const seeds = greens.filter((i) => bright[i]! >= seedLevel * 0.92);
  const grown = new Set<number>();
  const stack: number[] = [];
  for (const s of seeds) {
    if (grown.has(s)) continue;
    grown.add(s);
    stack.push(s);
  }
  while (stack.length > 0) {
    const idx = stack.pop()!;
    const x = idx % cols;
    const y = (idx - x) / cols;
    const push = (nx: number, ny: number) => {
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return;
      const n = ny * cols + nx;
      if (grid[n] === 1 && !grown.has(n) && bright[n]! >= floor) {
        grown.add(n);
        stack.push(n);
      }
    };
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  const usable = grown.size >= greens.length * 0.04 && grown.size >= 64;
  if (usable) {
    for (let i = 0; i < grid.length; i += 1) grid[i] = grown.has(i) ? 2 : 0;
    return 2;
  }
  for (let i = 0; i < grid.length; i += 1) grid[i] = grid[i] === 1 ? 2 : 0;
  return 2;
}

/**
 * Kerapian tepi dari lebar per baris.
 *
 * Daun dengan tepi rata mengecil dan membesar secara mulus. Tepi bergerigi
 * membuat lebar melompat-lompat antar baris. Yang diukur adalah besar
 * lompatan itu relatif terhadap lebar rata-rata.
 */
function widthSmoothness(widths: readonly number[]): number {
  const live = widths.filter((w) => w > 0);
  if (live.length < 4) return 0;
  const mean = live.reduce((a, b) => a + b, 0) / live.length;
  if (mean <= 0) return 0;
  let jumps = 0;
  let n = 0;
  for (let i = 1; i < live.length; i += 1) {
    jumps += Math.abs(live[i]! - live[i - 1]!);
    n += 1;
  }
  const jitter = jumps / Math.max(1, n) / mean; // 0 = mulus
  return clamp01(1 - jitter * 2.4);
}

function veilAndTexture(
  data: Uint8ClampedArray | readonly number[],
  grid: Uint8Array,
  keep: number,
  cols: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  step: number,
  width: number,
): { contrast: number; entropy: number; periodicity: number } {
  // Kecerahan per baris di dalam daun.
  const rowMeans: number[] = [];
  const histogram = new Array<number>(16).fill(0);
  let count = 0;
  for (let gy = minY; gy <= maxY; gy += 1) {
    let sum = 0;
    let n = 0;
    for (let gx = minX; gx <= maxX; gx += 1) {
      if (grid[gy * cols + gx] !== keep) continue;
      const x = gx * step;
      const y = gy * step;
      if (x >= width) continue;
      const i = (y * width + x) * 4;
      const v = (data[i]! * 0.299 + data[i + 1]! * 0.587 + data[i + 2]! * 0.114) / 255;
      sum += v;
      n += 1;
      histogram[Math.min(15, Math.floor(v * 16))]! += 1;
      count += 1;
    }
    if (n > 0) rowMeans.push(sum / n);
  }

  let contrast = 0;
  let periodicity = 0;
  if (rowMeans.length > 3) {
    const mean = rowMeans.reduce((a, b) => a + b, 0) / rowMeans.length;
    const dev = rowMeans.map((v) => v - mean);
    const variance = dev.reduce((a, b) => a + b * b, 0) / dev.length;
    contrast = Math.min(1, Math.sqrt(variance) * 6);

    // Autokorelasi lag 1..6: pola berulang (pertulangan sejajar) memberi
    // puncak yang jelas; riak acak tidak.
    let best = 0;
    for (let lag = 1; lag <= Math.min(6, rowMeans.length - 2); lag += 1) {
      let num = 0;
      let d1 = 0;
      let d2 = 0;
      for (let i = 0; i + lag < dev.length; i += 1) {
        num += dev[i]! * dev[i + lag]!;
        d1 += dev[i]! * dev[i]!;
        d2 += dev[i + lag]! * dev[i + lag]!;
      }
      const denom = Math.sqrt(d1 * d2);
      if (denom > 1e-9) best = Math.max(best, num / denom);
    }
    periodicity = clamp01(best);
  }

  let entropy = 0;
  if (count > 0) {
    for (const h of histogram) {
      if (h === 0) continue;
      const p = h / count;
      entropy -= p * Math.log2(p);
    }
    entropy = clamp01(entropy / 4); // 4 bit ≈ tekstur sangat kaya
  }

  return { contrast, entropy, periodicity };
}

function mirrorSymmetry(
  grid: Uint8Array,
  grid2: number,
  cols: number,
  box: { x0: number; x1: number; y0: number; y1: number },
): number {
  let same = 0;
  let compared = 0;
  for (let gy = box.y0; gy <= box.y1; gy += 1) {
    for (let gx = box.x0; gx <= box.x1; gx += 1) {
      const mirror = box.x1 - (gx - box.x0);
      if (mirror < box.x0 || mirror > box.x1) continue;
      const a = grid[gy * cols + gx] === grid2;
      const b = grid[gy * cols + mirror] === grid2;
      if (a === b) same += 1;
      compared += 1;
    }
  }
  return compared === 0 ? 0 : clamp01(same / compared);
}

function classifyShape(aspect: number, symmetry: number, box: { width: number; height: number }): LeafShape {
  const area = box.width * box.height;
  if (aspect >= 2.8) return "lanceolate";
  if (aspect >= 1.9) return "elliptic";
  if (aspect >= 1.45) return "oblong";
  // Hampir bulat dan lebar: hati atau bulat telur lebar.
  if (symmetry > 0.86 && box.width / Math.max(1, box.height) > 0.95) return "heart";
  if (area > 0 && symmetry < 0.7) return "triangular";
  return "ovate";
}

/**
 * Pertulangan diukur dari dua arah.
 *
 * Daun berdaun sejajar (jahe, kunyit, pisang, pandan, anggrek) memiliki garis
 * yang berjalan SEARAH sumbu daun. Daun menyirip (sambiloto, kopi, pule)
 * memiliki tulang yang berjalan MELINTANG, dari ibu tulang ke tepi. Yang
 * diukur di sini adalah seberapa jelas garis melintang itu dibandingkan
 * dengan garis memanjang — bukan sekadar "ada riak" seperti versi pertama,
 * yang menyebut daun kunyit "menyirip" padahal jelas sejajar.
 */
function measureVenation(
  data: Uint8ClampedArray | readonly number[],
  mask: MaskStats,
  grid: Uint8Array,
  keep: number,
  width: number,
  step: number,
  cols: number,
): {
  strength: number;
  along: number;
  across: number;
  alignment: number;
  coherence: number;
  gradMag: number;
} {
  const box = mask.bounds;
  if (mask.pixels === 0 || box.width < 8 || box.height < 8) {
    return { strength: 0, along: 0, across: 0, alignment: 0, coherence: 0, gradMag: 0 };
  }

  const lum = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return (data[i]! * 0.299 + data[i + 1]! * 0.587 + data[i + 2]! * 0.114) / 255;
  };
  const inBlob = (x: number, y: number) => {
    const gx = Math.round(x / step);
    const gy = Math.round(y / step);
    if (gx < 0 || gy < 0 || gx >= cols) return false;
    return grid[gy * cols + gx] === keep;
  };
  /*
   * Sampel hanya dari bagian DALAM daun. Tepi daun selalu berkontras tinggi
   * terhadap latar; bila ikut dihitung, gradien tepi mendominasi tensor dan
   * arah garis yang terukur bukan pertulangan, melainkan bentuk luarnya.
   */
  const insetX = Math.round((box.width * step * 0.22) / 1);
  const insetY = Math.round((box.height * step * 0.22) / 1);
  const gx0 = Math.round(box.x0 * step) + insetX;
  const gx1 = Math.round(box.x1 * step) - insetX;
  const gy0 = Math.round(box.y0 * step) + insetY;
  const gy1 = Math.round(box.y1 * step) - insetY;

  /*
   * Sampling dilakukan pada grid dengan satu piksel per `step`. `step` > 1
   * hanya terjadi pada gambar besar (di peramban, gambar sudah dikecilkan ke
   * 480 px), jadi pada praktiknya ini 1:1 dan tidak mengubah arah gradien.
   */
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  let n = 0;
  const cx = (gx0 + gx1) / 2;
  const cy = (gy0 + gy1) / 2;
  for (let y = gy0; y <= gy1; y += step) {
    for (let x = gx0; x <= gx1; x += step) {
      if (!inBlob(x, y)) continue;
      const dx = x - cx;
      const dy = y - cy;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
      n += 1;
    }
  }
  const leafAxis = n > 0 ? 0.5 * Math.atan2(2 * sxy / n, sxx / n - syy / n) : 0;

  /*
   * Tensor struktur: rata-rata gx², gy², gx·gy di dalam daun. Arah gradien
   * dominan tegak lurus terhadap garis yang menyebabkannya. Jadi bila tulang
   * daun berjalan sejajar sumbu daun, gradiennya melintang — dan sebaliknya.
   */
  let jxx = 0;
  let jyy = 0;
  let jxy = 0;
  let mag = 0;
  let m = 0;
  for (let y = gy0 + step; y < gy1 - step; y += step) {
    for (let x = gx0 + step; x < gx1 - step; x += step) {
      if (
        !inBlob(x, y) ||
        !inBlob(x + step, y) ||
        !inBlob(x - step, y) ||
        !inBlob(x, y + step) ||
        !inBlob(x, y - step)
      )
        continue;
      const gx = lum(x + step, y) - lum(x - step, y);
      const gy = lum(x, y + step) - lum(x, y - step);
      jxx += gx * gx;
      jyy += gy * gy;
      jxy += gx * gy;
      mag += Math.abs(gx) + Math.abs(gy);
      m += 1;
    }
  }
  if (m === 0) return { strength: 0, along: 0, across: 0, alignment: 0, coherence: 0, gradMag: 0 };

  jxx /= m;
  jyy /= m;
  jxy /= m;
  const gradAngle = 0.5 * Math.atan2(2 * jxy, jxx - jyy);
  const gradMag = mag / m;
  // Garis berjalan tegak lurus terhadap gradien.
  const stripe = gradAngle + Math.PI / 2;
  const alignment = Math.abs(Math.cos(stripe - leafAxis)); // 1 = sejajar sumbu daun

  const trace = jxx + jyy;
  const coherence = trace > 1e-9 ? (Math.hypot(jxx - jyy, 2 * jxy) / trace) * 1.0 : 0;
  const strength = Math.min(1, (mag / m) * 5);

  return {
    strength,
    along: Math.min(1, strength * alignment),
    across: Math.min(1, strength * (1 - alignment)),
    alignment,
    coherence: Math.min(1, coherence),
    gradMag,
  };
}

function classifyVenation(vein: {
  strength: number;
  along: number;
  across: number;
  alignment: number;
  coherence: number;
}): LeafVenation {
  // Terlalu pelan atau arahnya tidak jelas (foto kabur / daun polos):
  // jangan mengarang kategori, katakan menyirip sebagai default yang lembut.
  // Garis yang jelas searah sumbu daun adalah bukti langsung, apa pun nilai
  // koherensinya. Gerbang koherensi hanya berlaku saat arahnya ambigu.
  if (vein.alignment > 0.62 && vein.strength > 0.08) return "parallel";
  if (vein.strength < 0.05 || vein.coherence < 0.12) return "pinnate";
  if (vein.alignment < 0.38) {
    // Garis melintang pada daun lebar yang tebal di tengah → menjari.
    return vein.strength > 0.35 ? "palmate" : "pinnate";
  }
  return "pinnate";
}

/** Foto yang terlalu gelap/terang untuk dibaca sama sekali. */
export function isUnreadable(obs: LeafObservation): boolean {
  return obs.usableFeatures === 0 || obs.leafFraction < 0.02;
}

export const SHAPE_LABEL: Readonly<Record<LeafShape, string>> = {
  lanceolate: "lanset (memanjang, ujung runcing)",
  ovate: "bulat telur",
  elliptic: "elips",
  oblong: "lonjong",
  heart: "berbentuk hati",
  triangular: "menjari tiga / segitiga",
};

export const VENATION_LABEL: Readonly<Record<LeafVenation, string>> = {
  pinnate: "menyirip",
  parallel: "sejajar",
  palmate: "menjari",
};

export const HUE_LABEL: Readonly<Record<LeafHue, string>> = {
  "dark-green": "hijau tua",
  "light-green": "hijau muda",
  "glossy-green": "hijau mengkilap",
  reddish: "kemerahan",
  unknown: "tidak terbaca",
};

export const FLOWER_LABEL: Readonly<Record<FlowerHue, string>> = {
  purple: "ungu",
  yellow: "kuning",
  white: "putih",
  red: "merah",
  none: "tidak terlihat",
};
