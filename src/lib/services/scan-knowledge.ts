/**
 * NUSAFLORA OS — ciri pembeda setiap spesies di kitab.
 *
 * ── MENGAPA KORPUS INI ADA ────────────────────────────────────────────────
 * Agar Herba-Scan dapat membandingkan apa yang terlihat di foto dengan
 * bagaimana tumbuhan itu benar-benar tampak. Setiap entri menyebutkan ciri
 * yang khas dan ciri yang gampang tertukar dengan kerabatnya, karena itulah
 * yang paling sering menyesatkan orang: kunyit dikira temulawak, kelor dikira
 * lamtoro, pule dikira pulai.
 *
 * Semua ciri di sini adalah ciri lapangan yang umum dikenal (bentuk daun,
 * pertulangan, tepi, warna rimpang, bentuk bunga). Tidak ada angka populer
 * per wilayah yang dikarang, dan tidak ada klaim khasiat di sini — khasiat
 * tetap berasal dari monograf yang sudah bersitasi.
 */

import type { FlowerHue, LeafHue, LeafShape, LeafVenation } from "./vision";

export type Margin = "entire" | "serrate" | "crenate" | "lobed";
export type Surface = "glossy" | "matte" | "rough" | "fleshy" | "hairy";
export type Habit = "herb" | "shrub" | "tree" | "vine" | "grass" | "epiphyte" | "giant-herb";

export interface PlantSignature {
  readonly floraId: string;
  /** Bagian yang paling khas difoto orang. */
  readonly diagnosticPart: string;
  readonly shape: readonly LeafShape[];
  readonly venation: readonly LeafVenation[];
  readonly margin: readonly Margin[];
  readonly hue: readonly LeafHue[];
  readonly flower: readonly FlowerHue[];
  readonly surface: Surface;
  readonly habit: Habit;
  /** Ciri paling khas, dalam bahasa lapangan. */
  readonly tell: string;
  /** Kerabat yang paling sering tertukar — disebut supaya pengguna waspada. */
  readonly confusableWith?: readonly string[];
}

export const SIGNATURES: readonly PlantSignature[] = [
  {
    floraId: "sp-sambiloto",
    diagnosticPart: "daun dan batang berkotak",
    shape: ["lanceolate", "elliptic"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["dark-green", "light-green"],
    flower: ["white", "purple"],
    surface: "matte",
    habit: "herb",
    tell: "Daun lanset yang sangat pahit bila dicicip; batang bersudut empat seperti kotak, bunga kecil putih bergaris ungu.",
    confusableWith: ["sp-kirinyuh"],
  },
  {
    floraId: "sp-jahe-merah",
    diagnosticPart: "rimpang dan daun",
    shape: ["lanceolate", "elliptic"],
    venation: ["parallel"],
    margin: ["entire"],
    hue: ["dark-green", "light-green"],
    flower: ["none", "yellow"],
    surface: "matte",
    habit: "herb",
    tell: "Daun lanset tersusun dua baris dari rimpang; rimpang tua berwarna merah jambu dengan daging kemerahan dan aroma pedas.",
    confusableWith: ["sp-kunyit", "sp-temulawak"],
  },
  {
    floraId: "sp-kunyit",
    diagnosticPart: "rimpang dan daun",
    shape: ["elliptic", "oblong"],
    venation: ["parallel"],
    margin: ["entire"],
    hue: ["light-green", "dark-green"],
    flower: ["yellow", "white"],
    surface: "matte",
    habit: "herb",
    tell: "Daun lebar hijau muda dengan ibu tulang pucat di tengah; rimpang jingga kuning cerah yang meninggalkan noda kuning di jari.",
    confusableWith: ["sp-temulawak", "sp-jahe-merah"],
  },
  {
    floraId: "sp-temulawak",
    diagnosticPart: "rimpang dan daun",
    shape: ["oblong", "elliptic", "lanceolate"],
    venation: ["parallel"],
    margin: ["entire"],
    hue: ["dark-green"],
    flower: ["none"],
    surface: "matte",
    habit: "herb",
    tell: "Daun lebih besar dan lebih tegak daripada kunyit; rimpang cokelat kemerahan dengan daging jingga dan aroma kuat seperti kapur barus.",
    confusableWith: ["sp-kunyit", "sp-jahe-merah"],
  },
  {
    floraId: "sp-kecubung",
    diagnosticPart: "bunga trompet dan daun berlekuk",
    shape: ["ovate", "heart"],
    venation: ["pinnate"],
    margin: ["crenate", "lobed", "entire"],
    hue: ["dark-green"],
    flower: ["purple", "white", "yellow"],
    surface: "matte",
    habit: "shrub",
    tell: "Bunga berbentuk trompet menghadap ke atas, ungu atau putih; daun bulat telur lebar dengan tepi berlekuk dangkal. Seluruh bagian beracun.",
    confusableWith: [],
  },
  {
    floraId: "sp-jarak-pagar",
    diagnosticPart: "daun menjari dan buah berisi tiga biji",
    shape: ["heart", "triangular"],
    venation: ["palmate"],
    margin: ["entire", "lobed"],
    hue: ["light-green", "dark-green"],
    flower: ["yellow"],
    surface: "glossy",
    habit: "shrub",
    tell: "Daun seperti hati dengan tulang menjari jelas dan sedikit berlekuk; buah bulat hijau berisi tiga biji besar. Bijinya mematikan.",
    confusableWith: [],
  },
  {
    floraId: "sp-kelor",
    diagnosticPart: "daun majemuk kecil bulat telur",
    shape: ["ovate", "elliptic"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["light-green", "glossy-green"],
    flower: ["white", "yellow"],
    surface: "matte",
    habit: "tree",
    tell: "Daun majemuk dua sampai tiga kali, anak daun kecil bulat telur yang mudah rontok saat disentuh; polong panjang bersegi tiga.",
    confusableWith: ["sp-pule"],
  },
  {
    floraId: "sp-kopi-arabika",
    diagnosticPart: "daun mengkilap bertepi bergerigi dan buah ceri",
    shape: ["elliptic"],
    venation: ["pinnate"],
    margin: ["serrate", "entire"],
    hue: ["glossy-green", "dark-green"],
    flower: ["white"],
    surface: "glossy",
    habit: "shrub",
    tell: "Daun berhadapan, mengkilap, tepi bergelombang bergerigi halus; buah ceri bergerombol yang memerah saat masak.",
    confusableWith: [],
  },
  {
    floraId: "sp-sirih",
    diagnosticPart: "daun heart mengkilap",
    shape: ["heart", "ovate"],
    venation: ["palmate", "pinnate"],
    margin: ["entire"],
    hue: ["glossy-green", "dark-green"],
    flower: ["none", "white"],
    surface: "glossy",
    habit: "vine",
    tell: "Daun berbentuk hati yang mengkilap dengan aroma khas bila diremas; tumbuh memanjat dengan akar lekat.",
    confusableWith: [],
  },
  {
    floraId: "sp-kayu-manis",
    diagnosticPart: "kulit batang beraroma",
    shape: ["elliptic", "oblong"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["glossy-green", "dark-green"],
    flower: ["yellow", "white"],
    surface: "glossy",
    habit: "tree",
    tell: "Daun mengkilap dengan tiga tulang utama yang berpangkal dari dasar; kulit batangnya digulung dan beraroma manis.",
    confusableWith: ["sp-pala"],
  },
  {
    floraId: "sp-pala",
    diagnosticPart: "buah dan fuli merah",
    shape: ["elliptic", "oblong"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["dark-green"],
    flower: ["yellow", "white"],
    surface: "glossy",
    habit: "tree",
    tell: "Buah bulat seperti pir dengan biji keras berbungkus fuli merah menyala; daun rimbun, gelap, dan mengkilap.",
    confusableWith: ["sp-kayu-manis"],
  },
  {
    floraId: "sp-pandanwangi",
    diagnosticPart: "malai padi dan daun pita",
    shape: ["lanceolate"],
    venation: ["parallel"],
    margin: ["entire"],
    hue: ["light-green"],
    flower: ["none", "yellow"],
    surface: "rough",
    habit: "grass",
    tell: "Daun seperti pita panjang dengan pertulangan sejajar; bulir padi beraroma pandan yang tetap tercium setelah ditanak.",
    confusableWith: [],
  },
  {
    floraId: "sp-anggrek-bulan",
    diagnosticPart: "bunga putih besar dan daun tebal",
    shape: ["oblong", "elliptic"],
    venation: ["parallel"],
    margin: ["entire"],
    hue: ["glossy-green"],
    flower: ["white", "yellow"],
    surface: "fleshy",
    habit: "epiphyte",
    tell: "Daun tebal berdaging berbentuk lonjong; bunga putih besar dengan bibir kuning bergaris, mekar berbulan-bulan.",
    confusableWith: [],
  },
  {
    floraId: "sp-cendana",
    diagnosticPart: "kulit kayu beraroma dan daun kecil berhadapan",
    shape: ["elliptic", "ovate"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["light-green", "glossy-green"],
    flower: ["none", "red"],
    surface: "matte",
    habit: "tree",
    tell: "Daun kecil berhadapan, pucat keperakan; kayu beraroma wangi kuat. Tumbuh menempel akar pada inang.",
    confusableWith: [],
  },
  {
    floraId: "sp-kirinyuh",
    diagnosticPart: "daun segitiga bertepi bergerigi",
    shape: ["triangular", "ovate"],
    venation: ["palmate", "pinnate"],
    margin: ["serrate", "crenate"],
    hue: ["light-green", "dark-green"],
    flower: ["purple", "white"],
    surface: "hairy",
    habit: "shrub",
    tell: "Daun segitiga dengan tiga tulang dari pangkal dan tepi bergerigi; berbau tajam bila diremas, sering menutup lahan bekas bakar.",
    confusableWith: ["sp-sambiloto"],
  },
  {
    floraId: "sp-pule",
    diagnosticPart: "daun berkarang dan getah putih",
    shape: ["elliptic", "oblong"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["dark-green", "glossy-green"],
    flower: ["white", "yellow"],
    surface: "matte",
    habit: "tree",
    tell: "Daun tersusun berkarang di ujung ranting, tulang menyirip rapat; patahkan tangkai dan keluar getah putih pekat yang gatal.",
    confusableWith: ["sp-kelor"],
  },
  {
    floraId: "sp-pisang-batu",
    diagnosticPart: "daun raksasa dan buah bersisi",
    shape: ["oblong", "lanceolate"],
    venation: ["parallel"],
    margin: ["entire"],
    hue: ["light-green", "dark-green"],
    flower: ["none", "purple"],
    surface: "matte",
    habit: "giant-herb",
    tell: "Daun raksasa dengan tulang tengah tebal dan sobekan lurus; buah pendek bersudut, berisi biji keras hitam.",
    confusableWith: [],
  },
  {
    floraId: "sp-tembakau",
    diagnosticPart: "daun lebar lengket",
    shape: ["ovate", "elliptic"],
    venation: ["pinnate"],
    margin: ["entire", "crenate"],
    hue: ["light-green", "dark-green"],
    flower: ["red", "yellow"],
    surface: "hairy",
    habit: "herb",
    tell: "Daun besar bulat telur yang lengket dan berbulu halus; bunga berbentuk corong merah muda sampai merah.",
    confusableWith: [],
  },
  {
    floraId: "sp-jati",
    diagnosticPart: "daun besar kasar seperti amplas",
    shape: ["ovate", "elliptic"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["light-green", "dark-green"],
    flower: ["white"],
    surface: "rough",
    habit: "tree",
    tell: "Daun sangat besar dan kasar seperti amplas; kayu keras beraroma, tahan cuaca, sering dipakai untuk mebel.",
    confusableWith: [],
  },
  {
    floraId: "sp-lidah-buaya",
    diagnosticPart: "pelepah berdaging dan gel bening",
    shape: ["lanceolate"],
    venation: ["parallel"],
    margin: ["serrate"],
    hue: ["light-green"],
    flower: ["yellow"],
    surface: "glossy",
    habit: "herb",
    tell: "Pelepah tebal berdaging dengan duri lunak di tepi dan gel bening di dalam; tidak ada daun tipis sama sekali — ini yang membedakannya dari semua tumbuhan lain di kitab.",
    confusableWith: [],
  },
  {
    floraId: "sp-kapulaga",
    diagnosticPart: "buah kapsul dan rimpang",
    shape: ["lanceolate"],
    venation: ["parallel"],
    margin: ["entire"],
    hue: ["dark-green"],
    flower: ["white"],
    surface: "matte",
    habit: "herb",
    tell: "Daun lanset sejajar seperti jahe, tetapi buahnya kapsul bulat kecil berbau kapur barus di dekat pangkal — bau itu yang membedakan dari temulawak.",
    confusableWith: ["sp-jahe-merah", "sp-temulawak"],
  },
  {
    floraId: "sp-mengkudu",
    diagnosticPart: "buah berbenjol dan daun mengkilap",
    shape: ["elliptic", "oblong"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["glossy-green"],
    flower: ["white"],
    surface: "glossy",
    habit: "tree",
    tell: "Daun lebar mengkilap berurat jelas; buahnya hijau berbenjol seperti kacang tanah raksasa dan berbau tajam saat matang.",
    confusableWith: ["sp-kopi-arabika"],
  },
  {
    floraId: "sp-mahkota-dewa",
    diagnosticPart: "buah merah di pangkal batang",
    shape: ["lanceolate"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["dark-green"],
    flower: ["white"],
    surface: "glossy",
    habit: "tree",
    tell: "Ciri paling pasti bukan daunnya, melainkan buah merah bundar yang tumbuh menempel di pangkal batang, bukan di ujung ranting.",
    confusableWith: [],
  },
  {
    floraId: "sp-kayu-putih",
    diagnosticPart: "daun aromatik dan kulit berlapis",
    shape: ["lanceolate"],
    venation: ["pinnate"],
    margin: ["entire"],
    hue: ["light-green"],
    flower: ["white"],
    surface: "matte",
    habit: "tree",
    tell: "Daun kecil lanset yang bila diremas berbau minyak kayu putih; kulit batangnya mengelupas berlapis seperti kertas.",
    confusableWith: ["sp-pule"],
  },
  {
    floraId: "sp-lada",
    diagnosticPart: "sulur dan tandan biji",
    shape: ["heart", "ovate"],
    venation: ["palmate"],
    margin: ["entire"],
    hue: ["glossy-green"],
    flower: ["white"],
    surface: "glossy",
    habit: "vine",
    tell: "Tumbuhan merambat dengan daun bulat telur berurat menjari; biji tersusun di tandan memanjang, hijau lalu merah.",
    confusableWith: ["sp-sirih"],
  },
];

export const SIGNATURE_BY_ID: Readonly<Record<string, PlantSignature>> = Object.fromEntries(
  SIGNATURES.map((s) => [s.floraId, s]),
);

export const MARGIN_LABEL: Readonly<Record<Margin, string>> = {
  entire: "rata",
  serrate: "bergerigi",
  crenate: "berlekuk dangkal",
  lobed: "berlekuk dalam",
};

export const SURFACE_LABEL: Readonly<Record<Surface, string>> = {
  glossy: "mengkilap",
  matte: "kusam",
  rough: "kasar",
  fleshy: "tebal berdaging",
  hairy: "berbulu halus",
};

export const HABIT_LABEL: Readonly<Record<Habit, string>> = {
  herb: "herba",
  shrub: "perdu",
  tree: "pohon",
  vine: "liana memanjat",
  grass: "rumput",
  epiphyte: "epifit",
  "giant-herb": "herba raksasa",
};

/* ═══════════════════════════════════════════════════════════════════════
 * Golongan famili
 *
 * Satu foto daun dapat memisahkan keluarga tumbuhan dengan cukup andal —
 * pertulangan sejajar hampir pasti bukan tumbuhan berdaun menyirip — tetapi
 * TIDAK dapat memisahkan kunyit dari temulawak. Jadi itulah yang diklaim:
 * golongan dulu, jenis kemudian, dan jenisnya dipilih orang yang memegang
 * tanamannya.
 * ═══════════════════════════════════════════════════════════════════════ */

export interface FamilyProfile {
  readonly family: string;
  /** Nama yang dipakai orang sehari-hari, bukan hanya istilah Latin. */
  readonly label: string;
  readonly taxa: readonly string[];
  /** Ciri yang menyatukan golongan ini. */
  readonly tell: string;
  /** Kekeliruan yang paling sering terjadi di golongan ini. */
  readonly trap: string;
}

export const FAMILIES: readonly FamilyProfile[] = [
  {
    family: "Zingiberaceae",
    label: "Jahe-jahean (rimpang beraroma)",
    taxa: ["sp-jahe-merah", "sp-kunyit", "sp-temulawak"],
    tell: "Daun memanjang dengan pertulangan sejajar rapat, tersusun dua baris dari rimpang di dalam tanah.",
    trap: "Jahe, kunyit, dan temulawak nyaris kembar di foto. Yang membedakan hanya rimpangnya: jahe kemerahan dan pedas, kunyit jingga cerah dan meninggalkan noda kuning, temulawak cokelat dengan aroma seperti kapur barus.",
  },
  {
    family: "Musaceae",
    label: "Pisang-pisangan",
    taxa: ["sp-pisang-batu"],
    tell: "Daun raksasa dengan tulang tengah tebal dan sobekan lurus sepanjang helai.",
    trap: "Daun pisang muda bisa tertukar dengan daun jahe-jahean berukuran besar; bedanya ukuran dan sobekan tepi yang khas.",
  },
  {
    family: "Poaceae",
    label: "Rumput-rumputan (padi, serai)",
    taxa: ["sp-pandanwangi"],
    tell: "Daun seperti pita panjang, pertulangan sejajar, tepi rata, tumbuh merumpun.",
    trap: "Padi pandanwangi hanya dapat dipastikan dari bulir dan aromanya.",
  },
  {
    family: "Orchidaceae",
    label: "Anggrek",
    taxa: ["sp-anggrek-bulan"],
    tell: "Daun tebal berdaging, pertulangan sejajar, tumbuh menempel pada pohon.",
    trap: "Daun anggrek bulan mirip daun pandan tetapi lebih tebal dan tidak beraroma.",
  },
  {
    family: "Solanaceae",
    label: "Terong-terongan (kecubung, tembakau)",
    taxa: ["sp-kecubung", "sp-tembakau"],
    tell: "Daun lebar dengan tepi berlekuk dan pertulangan menyirip jelas; bunganya berbentuk corong.",
    trap: "Kecubung BERACUN dan sering disalahgunakan. Bila ada bunga trompet ungu atau putih, jangan pernah mencicipi.",
  },
  {
    family: "Acanthaceae",
    label: "Akar kucing-akaran (sambiloto)",
    taxa: ["sp-sambiloto"],
    tell: "Daun lanset dengan rasa sangat pahit, batang bersudut empat.",
    trap: "Kirinyuh berdaun lebih lebar dan berbulu; rasanya tidak sepahit sambiloto.",
  },
  {
    family: "Asteraceae",
    label: "Kembang-kembangan (kirinyuh)",
    taxa: ["sp-kirinyuh"],
    tell: "Daun segitiga bertepi bergerigi dengan tiga tulang dari pangkal dan aroma tajam.",
    trap: "Sering dikira sambiloto; kirinyuh berbulu dan beraroma, sambiloto halus dan pahit.",
  },
  {
    family: "Euphorbiaceae",
    label: "Jarak-jarakan",
    taxa: ["sp-jarak-pagar"],
    tell: "Daun berbentuk hati dengan tulang menjari; buah bulat berisi tiga biji besar.",
    trap: "Bijinya mematikan. Jangan digiling, jangan dicoba, dan jangan beri ke anak-anak.",
  },
  {
    family: "Moraceae/Moringaceae",
    label: "Kelor",
    taxa: ["sp-kelor"],
    tell: "Daun majemuk dengan anak daun kecil bulat telur yang mudah rontok.",
    trap: "Anak daun kelor mirip lamtoro dan petai cina; kelor berpolong panjang bersegi tiga.",
  },
  {
    family: "Rubiaceae",
    label: "Kopi dan mengkudu",
    taxa: ["sp-kopi-arabika", "sp-mengkudu"],
    tell: "Daun berhadapan, mengkilap, tepi bergelombang bergerigi halus, buah ceri bergerombol.",
    trap: "Tanpa buah, daun kopi sering dikira pule atau kayu manis.",
  },
  {
    family: "Asphodelaceae",
    label: "Lidah buaya (sukulen berduri lunak)",
    taxa: ["sp-lidah-buaya"],
    tell: "Pelepah tebal berdaging dengan duri lunak di tepi; tidak ada helai daun tipis sama sekali.",
    trap: "Tanaman lain yang daunnya tebal (mis. sansivera hias) sering disebut lidah buaya, padahal gelnya tidak sama; hanya Aloe vera yang dipakai di Farmakope.",
  },
  {
    family: "Piperaceae",
    label: "Sirih-sirihan",
    taxa: ["sp-sirih", "sp-lada"],
    tell: "Daun berbentuk hati yang mengkilap dengan aroma khas bila diremas.",
    trap: "Sirih bukan daun untuk ditelan seperti teh; yang lazim dikunyah, bukan direbus lalu diminum.",
  },
  {
    family: "Lauraceae",
    label: "Kayu manis",
    taxa: ["sp-kayu-manis"],
    tell: "Daun mengkilap dengan tiga tulang utama dari pangkal; kulit batang beraroma manis.",
    trap: "Kayu manis padang berbeda dengan kayu manis Ceylon; yang di kitab ini adalah Cinnamomum burmannii.",
  },
  {
    family: "Myristicaceae",
    label: "Pala",
    taxa: ["sp-pala"],
    tell: "Buah bulat seperti pir dengan biji keras berbungkus fuli merah.",
    trap: "Daging pala tidak dimakan; yang dipakai biji dan fulinya, dalam jumlah kecil.",
  },
  {
    family: "Santalaceae",
    label: "Cendana",
    taxa: ["sp-cendana"],
    tell: "Daun kecil berhadapan berwarna pucat; kayu beraroma wangi kuat.",
    trap: "Cendana tumbuh menempel akar pada inang; bibitnya tidak tumbuh sendiri di pot biasa.",
  },
  {
    family: "Apocynaceae",
    label: "Pule",
    taxa: ["sp-pule"],
    tell: "Daun berkarang dengan tulang menyirip rapat dan getah putih pekat.",
    trap: "Getahnya beracun dan gatal. Tanaman ini dipakai dalam ramuan luar, bukan dimakan begitu saja.",
  },
  {
    family: "Lamiaceae",
    label: "Jati",
    taxa: ["sp-jati"],
    tell: "Daun sangat besar dan kasar seperti amplas; kayunya keras dan tahan cuaca.",
    trap: "Daun jati muda sering dikira tembakau karena bentuk dan bulunya.",
  },
];

export const FAMILY_BY_FAMILY: Readonly<Record<string, FamilyProfile>> = Object.fromEntries(
  FAMILIES.map((f) => [f.family, f]),
);

/** Famili setiap tumbuhan di kitab. */
export const FAMILY_OF: Readonly<Record<string, string>> = Object.fromEntries(
  FAMILIES.flatMap((f) => f.taxa.map((id) => [id, f.family])),
);
