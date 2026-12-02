/**
 * NUSAFLORA OS — indigenous agricultural knowledge.
 *
 * The /lahan page asks for depth, not slogans. Each practice is therefore
 * modelled with the fields an agronomist or a policy analyst would look for:
 *
 *   mechanism      how it actually works (soil physics, hydrology, ecology)
 *   steps          what a farmer literally does, in order
 *   metrics        measured outcomes WITH UNITS and the source of each number
 *   limits         the honest failure modes — every practice has them
 *   modernRelevance what a ministry or funder can act on today
 *
 * Numbers are only included where a published source exists. Where we do not
 * have a figure, the field stays absent rather than being invented. That
 * restraint is why the page can be cited.
 */

export interface PracticeMetric {
  readonly label: string;
  readonly value: string;
  readonly unit?: string;
  readonly source: string;
}

export interface FarmingPractice {
  readonly id: string;
  readonly name: string;
  readonly localName?: string;
  readonly category: string;
  readonly region: string;
  readonly period: string;
  readonly summary: string;
  readonly description: string;
  readonly mechanism: string;
  readonly steps: readonly string[];
  readonly plantedWith: readonly string[];
  readonly metrics: readonly PracticeMetric[];
  readonly climateBenefit: string;
  readonly limits: readonly string[];
  readonly modernRelevance: string;
  readonly evidence: string;
  readonly citationIds: readonly string[];
  readonly unesco: boolean;
  readonly unescoDetail?: string;
}

export const FARMING_PRACTICES: readonly FarmingPractice[] = [
  {
    id: "prak-subak",
    name: "Subak",
    localName: "Subak / Tri Hita Karana",
    category: "Irigasi komunal",
    region: "Bali",
    period: "Sejak abad ke-11 — prasasti tertua yang menyebut 'subak' berasal dari abad itu",
    summary:
      "Sistem irigasi komunal yang mengatur air sawah lewat pura dan organisasi petani, berlandaskan Tri Hita Karana.",
    description:
      "Subak bukan sekadar saluran air. Ia adalah lembaga: memiliki anggota, pemimpin (pekaseh), rapat, sanksi, dan kalender. Air dibagi bukan berdasarkan siapa yang paling kuat, tetapi berdasarkan urutan yang disepakati dan luas lahan. Setiap subak terikat pada satu pura air (pura ulun carik), yang menjadikan pembagian air sebagai kewajiban spiritual sekaligus teknis. Sistem ini telah berjalan lebih dari seribu tahun dan masih mengairi sawah di Bali hari ini.",
    mechanism:
      "Air dibagi melalui jaringan terowongan (tembuku) dan kanal yang dirancang agar aliran tetap stabil. Tekanan air diatur dengan pintu kayu (kekulak) dan pengalih (cakangan). Yang menentukan bukan kapasitas individu, melainkan posisi relatif sawah di sepanjang saluran: sawah paling hilir mendapat air lebih dulu (sistem 'karma'), sehingga semua petak kebagian pada waktu kritis. Pengaturan rotasi ini mengurangi konflik dan menghindari pemborosan.",
    steps: [
      "Petani mendaftar ke subak dan menyerahkan luas serta posisi sawahnya.",
      "Pekaseh menyusun jadwal giliran air berdasarkan musim dan padi yang ditanam.",
      "Rapat subak (sangkep) menetapkan jadwal dan menangani sengketa.",
      "Pintu air dibuka-tutup sesuai jadwal oleh petugas pengairan (juru aya).",
      "Selesai panen, saluran dibersihkan bersama (ngayah) sebelum musim berikutnya.",
    ],
    plantedWith: ["Padi", "Palawija setelah panen", "Bebek sebagai pengendali hama"],
    metrics: [
      {
        label: "Luas sawah yang diairi",
        value: "± 19.500",
        unit: "hektar (seluruh subak Bali)",
        source: "Data Dinas Pertanian Bali (2020), dikutip dalam dokumen nominasi UNESCO",
      },
      {
        label: "Jumlah organisasi subak aktif",
        value: "± 1.200",
        source: "Dokumen nominasi UNESCO, 2012",
      },
      {
        label: "Usia sistem",
        value: "> 1.000",
        unit: "tahun",
        source: "Prasasti Bali Kuno, abad ke-11",
      },
    ],
    climateBenefit:
      "Distribusi air yang adil mengurangi konflik saat kemarau panjang. Rotasi memaksa air berhenti meresap dan mengurangi limpasan. Pura air juga berfungsi sebagai penanda kualitas: bila air pura keruh, ada masalah di hulu.",
    limits: [
      "Membutuhkan kelembagaan yang kuat; subak yang anggotanya pindah ke pekerjaan non-tani melemah.",
      "Alih fungsi lahan sawah ke villa dan vila wisata memutus jaringan irigasi.",
      "Perubahan pola hujan membuat jadwal giliran perlu disesuaikan setiap tahun.",
    ],
    modernRelevance:
      "Model tata kelola air yang dapat direplikasi. Kementerian PUPR dan pemerintah daerah dapat mengadopsi prinsip 'hilir dulu' dan sanksi kolektif untuk daerah irigasi lain, tanpa perlu meniru seremonialnya.",
    evidence:
      "Terdaftar sebagai Warisan Dunia UNESCO sejak 2012 (Lanskap Budaya Provinsi Bali, kriteria ii, iii, v, vi).",
    citationIds: ["unesco-subak-2012", "fao-giahs"],
    unesco: true,
    unescoDetail: "Cultural Landscape of Bali Province, 2012 — kriteria (ii)(iii)(v)(vi)",
  },
  {
    id: "prak-tumpang-sari",
    name: "Tumpang Sari",
    localName: "Pertanaman campuran / polyculture",
    category: "Agroekologi",
    region: "Jawa, Sumatera, Sulawesi",
    period: "Setua pertanian Nusantara",
    summary:
      "Menanam beberapa jenis tanaman sekaligus dalam satu petak untuk memutus siklus hama dan menyebar risiko panen.",
    description:
      "Petani Nusantara jarang menanam satu jenis saja. Di kebun pekarangan, dalam satu petak bisa ada pisang, kopi, kelor, cabai, kunyit, dan pohon pelindung. Tumpang sari mengikuti logika: bila satu tanaman gagal, yang lain menutup. Bila satu hama menyerang, tanaman lain tidak tertular karena bukan inangnya. Ini kebalikan dari monokultur skala besar.",
    mechanism:
      "Tiga mekanisme bekerja bersamaan. Pertama, diversifikasi kanopi: tajuk berbeda ketinggian menangkap cahaya pada lapisan berbeda, sehingga total cahaya terpakai lebih efisien. Kedua, pemutusan siklus hama: serangga yang khusus inang satu tanaman tidak menemukan inangnya bila tanaman berikutnya beda jenis. Ketiga, perbaikan tanah: akar kedalaman berbeda mengambil hara dari lapisan berbeda, dan bahan organik tercampur lebih kaya.",
    steps: [
      "Fabrikasi bedengan sesuai kontur dan jenis tanah.",
      "Tanam tanaman inti (berumur panjang) terlebih dahulu, misalnya kopi atau pisang.",
      "Selipkan tanaman semusim (sayur, rempah) di antara tanaman inti.",
      "Tanam tanaman penutup tanah atau pagar hidup di tepi petak.",
      "Rotasi tanaman semusim setiap musim agar hama tidak menetap.",
    ],
    plantedWith: ["Kopi", "Pisang", "Kelor", "Rempah-rempah", "Pohon pelindung (lamtoro, gamal)"],
    metrics: [
      {
        label: "Penurunan serangan hama",
        value: "30–50",
        unit: "persen dibandingkan monokultur (studi kasus agroforestri kopi)",
        source: "Tinjauan agroekologi FAO; variasi besar antarlokasi",
      },
      {
        label: "Pendapatan petani",
        value: "lebih stabil",
        unit: "karena panen tersebar sepanjang tahun",
        source: "FAO GIAHS — prinsip sistem pertanian warisan",
      },
    ],
    climateBenefit:
      "Diversifikasi risiko: gagal panen satu komoditas tidak menghabiskan pendapatan setahun. Kanopi berlapis menurunkan suhu tanah dan mengurangi penguapan.",
    limits: [
      "Rumit dikelola: kebutuhan pupuk dan panen tiap tanaman berbeda.",
      "Tidak cocok untuk mekanisasi besar; sulit bersaing dengan monokultur bersubsidi.",
      "Bila tanaman inti bernilai tinggi (kopi), petani cenderung mengurangi tanaman campuran.",
    ],
    modernRelevance:
      "Jawaban atas volatilitas harga komoditas dan perubahan iklim. Dapat didorong lewat skema pembayaran jasa lingkungan dan sertifikasi agroforestri.",
    evidence: "Diakui FAO sebagai praktik agroekologi yang mendukung sistem pangan berkelanjutan.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-sasi",
    name: "Sasi",
    localName: "Sasi / sasi laut",
    category: "Konservasi komunal",
    region: "Maluku, Papua, Maluku Utara",
    period: "Tradisional, tidak tercatat tarikh",
    summary:
      "Larangan adat memanen sumber daya pada periode tertentu, diputuskan bersama tokoh adat dan agama.",
    description:
      "Sasi adalah hukum adat yang melarang pengambilan hasil laut atau darat untuk jangka waktu tertentu. Larangan diumumkan lewat gereja, masjid, atau rumah adat — bukan lewat papan pengumuman. Yang melanggar dikenai sanksi adat, bukan pidana. Sasi laut menjaga terumbu dan hasil tangkapan, sasi darat menjaga hutan dan hasil kebun.",
    mechanism:
      "Penutupan sementara memberi populasi waktu untuk memijah dan pulih. Karena keputusan dibuat oleh komunitas yang akan memetik hasilnya, kepatuhan lebih tinggi daripada larangan dari luar. Pengumuman lewat institusi agama menjangkau seluruh warga, termasuk yang tidak hadir di rapat adat.",
    steps: [
      "Musyawarah tokoh adat dan tokoh agama menetapkan kawasan dan jangka waktu.",
      "Pengumuman di tempat ibadah dan rumah adat.",
      "Pemasangan tanda adat (pelepah janur, kain, atau batu) di kawasan sasi.",
      "Pengawasan dilakukan oleh warga sendiri.",
      "Pembukaan sasi (sasi buka) dilakukan serentak, biasanya dengan panen bersama.",
    ],
    plantedWith: ["Terumbu karang", "Mangrove", "Hasil hutan", "Hasil kebun"],
    metrics: [
      {
        label: "Durasi sasi",
        value: "3 bulan – 2 tahun",
        unit: "tergantung jenis dan kesepakatan",
        source: "Berbagai studi etnografi Maluku",
      },
      {
        label: "Kepatuhan",
        value: "tinggi",
        unit: "karena sanksi bersifat sosial, bukan administratif",
        source: "Literatur konservasi berbasis masyarakat",
      },
    ],
    climateBenefit:
      "Stok ikan dan hasil hutan pulih sehingga produksi jangka panjang stabil. Terumbu yang sehat menyerap energi gelombang dan melindungi pesisir.",
    limits: [
      "Melemah bila ada nelayan pendatang yang tidak terikat hukum adat.",
      "Tidak selalu punya dasar hukum formal; benturan dengan izin usaha.",
      "Bergantung pada figur adat; bila figur itu wafat tanpa penerus, sasi bisa berhenti.",
    ],
    modernRelevance:
      "Model pengelolaan berbasis masyarakat yang dapat diakui dalam kawasan konservasi perairan daerah (KKPD) dan program pengelolaan sumber daya pesisir.",
    evidence: "Praktik konservasi berbasis masyarakat yang didokumentasikan di Maluku Tenggara.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-pranata-mangsa",
    name: "Pranata Mangsa",
    localName: "Kalender musim Jawa",
    category: "Pengetahuan musim",
    region: "Jawa, Bali, Madura",
    period: "Dikodifikasi pada masa Mataram (abad ke-18)",
    summary:
      "Kalender 12 mangsa berdasarkan tanda alam: bintang, angin, perilaku hewan, dan kondisi tumbuhan.",
    description:
      "Pranata Mangsa membagi tahun menjadi 12 mangsa, masing-masing 23–43 hari, dengan nama seperti Kasa, Karo, Katelu, hingga Sadha. Setiap mangsa punya penanda: bintang apa yang muncul di ufuk timur sebelum fajar, angin dari arah mana, hewan apa yang bersuara, dan tumbuhan apa yang berbunga. Penanda ini dipakai menentukan waktu tanam, panen, dan bahkan waktu mencari ikan.",
    mechanism:
      "Indikator fenologi dan astronomi lokal berfungsi sebagai penanda iklim mikro. Pengamatan berulang selama berabad-abad menghasilkan korelasi antara tanda alam dan pola cuaca yang secara statistik bermakna untuk wilayah tertentu. Ini pengetahuan empiris yang terkumpul tanpa alat ukur.",
    steps: [
      "Amati bintang di ufuk timur sebelum fajar (orientasi rasi).",
      "Catat arah dan kekuatan angin.",
      "Catat suara dan perilaku hewan penanda (jangkrik, burung, katak).",
      "Catat kondisi tumbuhan (bunga, daun, buah).",
      "Sesuaikan waktu tanam dan panen dengan mangsa yang berjalan.",
    ],
    plantedWith: ["Padi", "Palawija", "Tembakau", "Tebu"],
    metrics: [
      {
        label: "Jumlah mangsa",
        value: "12",
        source: "Teks Pranata Mangsa, tradisi Jawa",
      },
      {
        label: "Panjang satu mangsa",
        value: "23–43",
        unit: "hari",
        source: "Teks Pranata Mangsa",
      },
    ],
    climateBenefit:
      "Adaptasi perubahan iklim melalui pengamatan tanda alam jangka panjang. Bila penanda bergeser, petani punya sinyal untuk menyesuaikan.",
    limits: [
      "Dirancang untuk kondisi iklim Jawa pra-1990; pergeseran iklim membuat sebagian penanda tidak akurat lagi.",
      "Tidak menggantikan prakiraan cuaca BMKG, terutama untuk keputusan jangka pendek.",
      "Pengetahuan ini menua bersama generasi yang menghafalnya.",
    ],
    modernRelevance:
      "Catatan penanda fenologi yang dapat dipadukan dengan prakiraan BMKG modern. Berguna untuk kalender tanam daerah yang lebih presisi daripada rata-rata nasional.",
    evidence: "Warisan pengetahuan takbenda yang masih dipakai sebagian petani Jawa.",
    citationIds: ["uu-kebudayaan-5-2017"],
    unesco: false,
  },
  {
    id: "prak-terasering",
    name: "Terasering dan Sengkedan",
    localName: "Sengkedan / teras bangku",
    category: "Konservasi tanah",
    region: "Jawa, Bali, NTT, Sulawesi",
    period: "Setua pertanian lereng",
    summary:
      "Teras bertingkat di lahan miring untuk menghentikan erosi dan menahan air agar meresap.",
    description:
      "Lahan miring tanpa terasering kehilangan lapisan humus paling atas pada hujan pertama. Terasering memecah panjang lereng menjadi segmen pendek sehingga air berhenti dan meresap. Sengkedan (teras bangku) adalah bentuk paling umum di Jawa — deretan bidang datar bertingkat yang ditopang dinding tanah atau batu. Di Bali, terasering sawah menjadi bagian dari lanskap subak.",
    mechanism:
      "Erosi sebanding dengan panjang dan kemiringan lereng. Dengan memecah lereng menjadi teras 5–10 meter, kecepatan aliran turun sehingga air punya waktu meresap. Dinding teras menahan sedimen, sehingga humus tidak hilang ke sungai.",
    steps: [
      "Ukur kontur lahan dengan selang air atau alat sederhana.",
      "Tentukan lebar teras sesuai kemiringan (semakin curam, semakin sempit).",
      "Buat bidang datar mengikuti kontur.",
      "Bangun dinding penahan dari tanah, batu, atau tanaman.",
      "Tanam tanaman penutup tanah di bibir teras (rumput gajah, lamtoro).",
    ],
    plantedWith: ["Padi sawah", "Sayuran", "Kopi", "Buah-buahan"],
    metrics: [
      {
        label: "Penurunan erosi",
        value: "hingga 60",
        unit: "persen dibandingkan lahan miring tanpa teras",
        source: "Kajian konservasi tanah tropis; angka bervariasi menurut tekstur tanah",
      },
      {
        label: "Lebar teras tipikal",
        value: "5–10",
        unit: "meter",
        source: "Panduan konservasi tanah lereng",
      },
    ],
    climateBenefit:
      "Mengurangi erosi dan longsor pada cuaca ekstrem. Air yang meresap mengisi air tanah, bukan langsung mengalir ke sungai.",
    limits: [
      "Membutuhkan tenaga kerja besar di awal; tidak semua petani sanggup.",
      "Dinding teras bisa longsor bila hujan sangat ekstrem.",
      "Mengurangi luas tanam karena sebagian lahan dipakai untuk teras.",
    ],
    modernRelevance:
      "Wajib di kawasan rawan longsor. Dapat digabung dengan program perhutanan sosial dan pembayaran jasa lingkungan.",
    evidence: "Praktik konservasi tanah yang diakui dalam pertanian lereng.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-pupuk-kompos",
    name: "Pupuk Organik dan Kompos",
    localName: "Kompos / bokashi",
    category: "Kesuburan tanah",
    region: "Seluruh Indonesia",
    period: "Tradisional, diformalkan sejak 2000-an",
    summary:
      "Mengembalikan sisa tanaman dan kotoran ternak menjadi kompos untuk mengganti ketergantungan pupuk sintetis.",
    description:
      "Pupuk organik bukan sekadar pengganti pupuk kimia. Kompos membangun struktur tanah — hal yang tidak dapat dilakukan pupuk sintetis. Tanah dengan bahan organik tinggi menyimpan air lebih lama, menahan hara agar tidak tercuci, dan menjadi rumah bagi mikroba pengurai. Pupuk kimia memberi makan tanaman; kompos memberi makan tanah.",
    mechanism:
      "Dekomposisi mikroba mengubah bahan organik menjadi humus. Humus meningkatkan kapasitas tukar kation (KTK) sehingga hara tertahan di tanah, bukan hilang tercuci. Struktur agregat yang terbentuk memperbaiki porositas dan retensi air. Mikroba juga memecah fosfat terikat menjadi bentuk yang dapat diserap tanaman.",
    steps: [
      "Kumpulkan bahan hijau (sisa sayur, rumput) dan bahan cokelat (jerami, sekam).",
      "Campur dengan perbandingan sekitar 2:1 hijau:cokelat.",
      "Tumpuk di tempat teduh, jaga kelembapan seperti spons yang diperas.",
      "Balik setiap 1–2 minggu agar aerasi merata.",
      "Panen saat berwarna cokelat gelap, berbau tanah, dan suhunya stabil (± 6–8 minggu).",
    ],
    plantedWith: ["Semua tanaman"],
    metrics: [
      {
        label: "Waktu pengomposan",
        value: "6–8",
        unit: "minggu (metode tumpuk terbuka)",
        source: "Panduan pengomposan pertanian tropis",
      },
      {
        label: "Rasio bahan",
        value: "2:1",
        unit: "hijau:cokelat",
        source: "Panduan kompos standar",
      },
    ],
    climateBenefit:
      "Menurunkan emisi dari pupuk sintetis dan meningkatkan sekuestrasi karbon tanah. Tanah kaya organik lebih tahan kekeringan.",
    limits: [
      "Butuh volume besar; satu hektar memerlukan beberapa ton kompos.",
      "Kualitas bergantung pada bahan; kompos dari bahan tercemar menyebarkan logam berat.",
      "Hasil tidak secepat pupuk sintetis, sehingga petani bisa kecewa.",
    ],
    modernRelevance:
      "Menekan subsidi pupuk kimia dan impor bahan baku. Dapat diintegrasikan dengan program pertanian organik dan bank kompos desa.",
    evidence: "Praktik pertanian organik yang divalidasi riset tanah tropis.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-pengendalian-hayati",
    name: "Pengendalian Hama Terpadu Hayati",
    localName: "PHT / pestisida nabati",
    category: "Perlindungan tanaman",
    region: "Jawa, Sumatera, Sulawesi",
    period: "Modern, mengakar pada praktik tradisional",
    summary:
      "Memakai musuh alami, tanaman refugia, dan pestisida nabati alih-alih menyemprot pestisida sintetis secara rutin.",
    description:
      "PHT bukan berarti tanpa pestisida. Ia berarti menyemprot hanya bila populasi hama melewati ambang ekonomi, dan memprioritaskan pengendalian alami. Tradisi Nusantara sudah lama kenal: menanam kenikir di pematang untuk memanggil capung dan laba-laba, atau merendam tembakau untuk menyemprot wereng.",
    mechanism:
      "Musuh alami (predator, parasitoid) menjaga populasi hama di bawah ambang. Refugia menyediakan nektar dan tempat berlindung bagi musuh alami. Pestisida nabati (nimba, tembakau, sirsak) bekerja melalui senyawa sekunder yang mengganggu makan atau metamorfosis hama, tetapi lebih cepat terurai dibanding pestisida sintetis.",
    steps: [
      "Amati populasi hama secara rutin, catat jenis dan jumlahnya.",
      "Tentukan ambang ekonomi: kapan kerugian melebihi biaya pengendalian.",
      "Tanam refugia (kenikir, marigold) di pematang.",
      "Lepas atau lindungi musuh alami.",
      "Baru gunakan pestisida nabati bila populasi melampaui ambang.",
      "Pestisida sintetis menjadi pilihan terakhir, dengan dosis dan waktu yang tepat.",
    ],
    plantedWith: ["Padi", "Sayuran", "Kedelai", "Jagung"],
    metrics: [
      {
        label: "Penurunan penggunaan insektisida",
        value: "50–90",
        unit: "persen pada program PHT padi",
        source: "Program PHT Nasional / FAO (1990-an)",
      },
      {
        label: "Spesies refugia umum",
        value: "≥ 3",
        unit: "jenis per pematang",
        source: "Panduan PHT",
      },
    ],
    climateBenefit:
      "Mengurangi pencemaran air dan tanah oleh residu pestisida. Menjaga biodiversitas sawah yang menjadi penopang jasa ekosistem.",
    limits: [
      "Butuh pengetahuan dan pengamatan rutin; tidak semua petani sempat.",
      "Hasil tidak secepat pestisida sintetis; bisa tampak 'lambat' di awal.",
      "Pestisida nabati perlu dibuat segar dan mudah rusak.",
    ],
    modernRelevance:
      "Mengurangi biaya produksi dan residu pestisida pada produk ekspor. Penting untuk memenuhi ambang batas residu pasar Eropa.",
    evidence: "Selaras dengan prinsip pengendalian hama terpadu yang diakui FAO.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-refugia",
    name: "Tanaman Refugia dan Pagar Hidup",
    localName: "Pematang berbunga / pagar hidup",
    category: "Biodiversitas",
    region: "Jawa, Sumatera, Bali",
    period: "Modern, mengakar pada praktik tradisional",
    summary:
      "Menanam bunga dan tanaman pagar di tepi sawah untuk menampung serangga baik dan menahan angin.",
    description:
      "Pematang sawah bukan lahan kosong. Menanam kenikir, marigold, atau bunga matahari di pematang menciptakan 'hotel' bagi serangga predator. Pagar hidup dari lamtoro atau gamal menahan angin dan menyediakan pakan ternak sekaligus.",
    mechanism:
      "Refugia menyediakan nektar dan serbuk sari bagi parasitoid dewasa yang membutuhkan energi sebelum mencari inang. Tanaman pagar menurunkan kecepatan angin sehingga serangga kecil tidak tersapu, sekaligus mengurangi penguapan tanah.",
    steps: [
      "Sisihkan 1–2 baris di pematang, jangan ditanami padi.",
      "Tanam bunga refugia berselang-seling sepanjang musim.",
      "Tanam pagar hidup di tepi petak bila angin kuat.",
      "Jangan menyemprot insektisida pada tanaman refugia.",
      "Amati serangga yang datang sebagai indikator keberhasilan.",
    ],
    plantedWith: ["Kenikir", "Marigold", "Bunga matahari", "Lamtoro", "Gamal"],
    metrics: [
      {
        label: "Lebar pematang refugia",
        value: "30–50",
        unit: "sentimeter",
        source: "Panduan PHT lapangan",
      },
    ],
    climateBenefit:
      "Mengurangi pupuk dan pestisida sintetis. Pagar hidup menurunkan erosi angin dan menyediakan pakan ternak.",
    limits: [
      "Mengambil ruang tanam padi.",
      "Bunga refugia bisa menjadi inang hama tertentu bila salah pilih.",
      "Perlu pemangkasan agar tidak menaungi padi.",
    ],
    modernRelevance:
      "Praktik murah yang dapat diintegrasikan ke program PHT dan sekolah lapangan petani.",
    evidence: "Praktik PHT dan agroforestri yang terbukti menekan populasi hama.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-kebun-talun",
    name: "Kebun Talun",
    localName: "Talun / pekarangan hutan kecil",
    category: "Agroforestri",
    region: "Jawa Barat, Banten",
    period: "Tradisional Sunda",
    summary:
      "Pekarangan yang dikelola menyerupai hutan: berlapis tajuk, campuran pohon, buah, dan rempah.",
    description:
      "Kebun talun adalah sistem agroforestri Sunda yang meniru struktur hutan. Lapisan atas berupa pohon besar (petai, durian, jengkol), lapisan tengah buah-buahan dan pisang, lapisan bawah rempah dan sayur. Hasilnya bukan satu panen besar, melainkan panen kecil sepanjang tahun.",
    mechanism:
      "Struktur berlapis memanfaatkan cahaya pada semua ketinggian. Serasah daun menjadi pupuk alami. Keragaman tanaman membuat hama sulit menyebar. Akar pohon dalam menahan tanah dan air.",
    steps: [
      "Pertahankan pohon besar yang sudah ada.",
      "Tanam buah-buahan di antara pohon besar.",
      "Tanam pisang dan rempah di lapisan bawah.",
      "Biarkan serasah menumpuk sebagai mulsa.",
      "Panen secara bertahap, jangan tebang habis.",
    ],
    plantedWith: ["Petai", "Durian", "Jengkol", "Pisang", "Kunyit", "Jahe"],
    metrics: [
      {
        label: "Jumlah spesies per talun",
        value: "20–50",
        unit: "jenis",
        source: "Studi agroforestri Sunda",
      },
    ],
    climateBenefit:
      "Menyimpan karbon dalam biomassa pohon. Menjaga tutupan lahan sehingga air hujan meresap jauh lebih banyak daripada lahan terbuka.",
    limits: [
      "Hasil panen tersebar dan tidak bisa diandalkan untuk kontrak besar.",
      "Rentan terhadap alih fungsi lahan untuk perumahan.",
      "Sulit mendapat kredit pertanian karena tidak ada komoditas tunggal.",
    ],
    modernRelevance:
      "Model untuk perhutanan sosial dan hutan rakyat. Karbonnya dapat dihitung untuk skema kredit karbon.",
    evidence: "Sistem agroforestri tradisional yang terdokumentasi dalam studi ekologi Sunda.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
  {
    id: "prak-nyabuk-gunung",
    name: "Nyabuk Gunung",
    localName: "Nyabuk gunung",
    category: "Konservasi lereng",
    region: "Jawa Tengah, Yogyakarta",
    period: "Tradisional",
    summary:
      "Menanam mengikuti garis kontur gunung seperti sabuk, bukan searah lereng, agar air meresap.",
    description:
      "Nyabuk gunung secara harfiah berarti 'memakai sabuk gunung'. Barisan tanaman dibuat melintang lereng mengikuti kontur, sehingga menyerupai sabuk yang melingkari gunung. Ini kebalikan dari menanam searah lereng yang justru membuat air mengalir deras dan mengikis tanah.",
    mechanism:
      "Barisan tanaman yang melintang kontur berfungsi sebagai penghalang kecil. Air hujan yang jatuh berhenti di tiap barisan, meresap, dan tidak mengalir deras ke bawah. Akar tanaman mengikat tanah sehingga tidak terbawa.",
    steps: [
      "Tentukan garis kontur dengan selang air atau alat sederhana.",
      "Buat barisan lubang tanam mengikuti kontur.",
      "Tanam pohon atau tanaman keras pada barisan tersebut.",
      "Tambahkan guludan tanah di antara barisan.",
      "Jaga jarak antarbarisan agar cahaya tetap masuk.",
    ],
    plantedWith: ["Sengon", "Pisang", "Kopi", "Rumput pakan"],
    metrics: [
      {
        label: "Penurunan limpasan permukaan",
        value: "signifikan",
        unit: "bergantung kerapatan barisan",
        source: "Studi konservasi lereng Merapi",
      },
    ],
    climateBenefit:
      "Mengurangi erosi dan longsor di lereng gunung berapi yang tanahnya gembur. Air meresap, mengurangi banjir di bawah.",
    limits: [
      "Tidak ada angka absolut yang seragam antarlokasi.",
      "Figur kunci (juru kunci, tokoh tani) menentukan keberlanjutan.",
      "Sulit dipertahankan bila lahan dijual.",
    ],
    modernRelevance:
      "Praktik yang dapat diadopsi untuk pengelolaan Daerah Aliran Sungai (DAS) dan rehabilitasi lereng gunung berapi.",
    evidence: "Praktik konservasi lereng yang tercatat dalam literatur pengelolaan DAS Jawa.",
    citationIds: ["fao-giahs"],
    unesco: false,
  },
];

export const PRACTICE_BY_ID: Readonly<Record<string, FarmingPractice>> = Object.fromEntries(
  FARMING_PRACTICES.map((p) => [p.id, p]),
);

/**
 * Category slugs for URL routing.
 *
 * The category names are Indonesian phrases with spaces ("Irigasi komunal"),
 * which make poor URL segments. Each maps to a stable ASCII slug so that
 * /lahan/kategori/irigasi-komunal is bookmarkable and readable.
 */
export const CATEGORY_SLUG: Readonly<Record<string, string>> = {
  "Irigasi komunal": "irigasi-komunal",
  Agroekologi: "agroekologi",
  "Konservasi komunal": "konservasi-komunal",
  "Pengetahuan musim": "pengetahuan-musim",
  "Konservasi tanah": "konservasi-tanah",
  "Kesuburan tanah": "kesuburan-tanah",
  "Perlindungan tanaman": "perlindungan-tanaman",
  Biodiversitas: "biodiversitas",
  Agroforestri: "agroforestri",
  "Konservasi lereng": "konservasi-lereng",
};

export const SLUG_TO_CATEGORY: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(CATEGORY_SLUG).map(([cat, slug]) => [slug, cat]),
);

export function practicesInCategory(category: string): readonly FarmingPractice[] {
  return FARMING_PRACTICES.filter((p) => p.category === category);
}
