-- =============================================================================
-- NUSAFLORA OS — 003 — Codex Knowledge Layer
-- -----------------------------------------------------------------------------
-- "Codex" adalah lapisan pengetahuan terverifikasi yang menjadi SATU-SATUNYA
-- sumber jawaban aplikasi (single source of truth). Semua klaim wajib punya
-- sitasi + tier bukti. Tanpa sitasi → klaim diblokir oleh Agen Regulasi.
--
-- Tabel:
--   flora_taxa          — profil taksonomi + klaim yang diizinkan + interaksi
--   citations           — daftar pustaka bertingkat (tier 1..5)
--   flora_citations     — penghubung flora ↔ sitasi + klaim yang didukung
--   manuscripts         — naskah Nusantara (Serat Centhini, Usada, dsb.)
--   manuscript_recipes  — resep dari naskah + status klinis
--   farming_practices   — praktik pertanian (termasuk warisan UNESCO)
--   digital_certificates— sertifikat FPIC/Nagoya ber-hash SHA-256 (anti-biopiracy)
--   peer_reviews        — telaah sejawat BRIN/universitas
--   agent_runs          — jejak audit 7 agen AI (transparansi + UU PDP)
--   codex_stats()       — ringkasan angka untuk dashboard
--
-- CATATAN: dataset produksi berisi 19 flora, 26 sitasi, 10 naskah, 8 resep,
-- 8 praktik. Berkas ini memuat DDL lengkap + seed starter 7 flora; untuk
-- snapshot penuh gunakan tools/export_codex.mjs (lihat docs/codex-api.md).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. FLORA
-- -----------------------------------------------------------------------------
create table if not exists public.flora_taxa (
  id                 text primary key,                    -- slug stabil, mis. sp-sambiloto
  scientific_name    text not null unique,
  common_name        text not null,
  local_names        text[] not null default '{}',
  family             text not null,
  genus              text not null,
  kingdoms           text[] not null default '{}',        -- medika, venenum, pangan, tani, horti, silva, gulma
  life_form          text,
  habitat            text,
  distribution       text[] not null default '{}',
  conservation       text not null default 'NE',          -- IUCN: LC, NT, VU, EN, CR, NE
  endemic            boolean not null default false,
  protected_id       boolean not null default false,      -- dilindungi regulasi Indonesia
  morphology         jsonb not null default '{}'::jsonb,
  parts_used         text[] not null default '{}',
  preparations       text[] not null default '{}',
  dose_note          text,
  claim_allowed      text,                                -- HANYA klaim yang boleh dipakai marketing
  contraindications  text[] not null default '{}',
  interaction_summary text,
  toxic              boolean not null default false,
  verified           boolean not null default false,
  version            text not null default '1.0.0',
  created_at         timestamptz not null default now()
);

create index if not exists flora_kingdoms_idx on public.flora_taxa using gin (kingdoms);
create index if not exists flora_name_trgm   on public.flora_taxa using gin (common_name gin_trgm_ops);
create index if not exists flora_sci_trgm    on public.flora_taxa using gin (scientific_name gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- 2. SITASI & TINGKAT BUKTI
-- -----------------------------------------------------------------------------
create table if not exists public.citations (
  id            text primary key,        -- mis. cit-fhi-2, cit-who-2019
  kind          text not null check (kind in
                  ('manuscript','peer_reviewed','systematic_review','ethnobotany',
                   'regulation','institutional','book','treaty')),
  title         text not null,
  author        text,
  year          integer,
  publisher     text,
  doi           text,
  url           text,
  evidence_tier smallint not null check (evidence_tier between 1 and 5),
  note          text
);

comment on column public.citations.evidence_tier is
  '1 = uji klinis/regulasi primer, 2 = review sistematis, 3 = studi preklinik,
   4 = etnobotani lapangan, 5 = naskah/pengetahuan tradisional';

create table if not exists public.flora_citations (
  flora_id    text not null references public.flora_taxa(id) on delete cascade,
  citation_id text not null references public.citations(id) on delete cascade,
  claim       text,
  primary key (flora_id, citation_id)
);

-- -----------------------------------------------------------------------------
-- 3. NASKAH NUSANTARA
-- -----------------------------------------------------------------------------
create table if not exists public.manuscripts (
  id             text primary key,
  title          text not null,
  alternate_titles text[] not null default '{}',
  kind           text not null,           -- serat, usada, lontar, babad, ...
  era            text not null,
  year_approx    integer,
  language       text not null,
  script         text not null,
  origin_region  text not null,
  custodian      text,
  access_note    text,
  summary        text not null,
  plant_count    integer,
  recipe_count   integer,
  source_url     text,
  digitized      boolean not null default false,
  created_at     timestamptz not null default now()
);

create table if not exists public.manuscript_recipes (
  id                text primary key,
  manuscript_id     text references public.manuscripts(id) on delete set null,
  title             text not null,
  indication        text not null,
  ingredients       jsonb not null default '[]'::jsonb,
  preparation       text[] not null default '{}',
  dosage            text,
  mantra            text,
  regional_context  text,
  clinical_status   text not null default 'traditional_only'
                    check (clinical_status in ('traditional_only','preclinical','clinical_early','clinical_supported')),
  notes             text,
  citation_ids      text[] not null default '{}',
  verified          boolean not null default false,
  created_at        timestamptz not null default now()
);

create index if not exists recipe_manuscript_idx on public.manuscript_recipes (manuscript_id);

-- -----------------------------------------------------------------------------
-- 4. PRAKTIK PERTANIAN
-- -----------------------------------------------------------------------------
create table if not exists public.farming_practices (
  id             text primary key,
  name           text not null,
  category       text not null,
  region         text,
  description    text not null,
  mechanism      text,
  climate_benefit text,
  evidence       text,
  citation_ids   text[] not null default '{}',
  unesco         boolean not null default false,
  created_at     timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. SERTIFIKAT DIGITAL (FPIC / Nagoya / anti-biopiracy)
-- -----------------------------------------------------------------------------
create table if not exists public.digital_certificates (
  id                      text primary key,
  certificate_no          text not null unique,
  subject_kind            text not null check (subject_kind in ('flora','recipe','community','product')),
  subject_id              text not null,
  subject_label           text not null,
  issuer                  text not null,
  issued_at               timestamptz not null default now(),
  valid_until             timestamptz,
  nagoya_issuing_authority text,
  nagoya_unique_identifier text,
  nagoya_provider         text,
  nagoya_pic_holder       text,
  nagoya_subject_matter   text,
  nagoya_mat_confirmed    boolean not null default false,
  nagoya_pic_confirmed    boolean not null default false,
  nagoya_use_type         text check (nagoya_use_type in ('commercial','non_commercial','both')),
  wipo_gratk_aligned      boolean not null default true,
  standards               text[] not null default '{}',
  payload                 jsonb not null default '{}'::jsonb,
  content_hash            text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  status                  text not null default 'active' check (status in ('active','revoked','expired')),
  revoked_reason          text
);

create index if not exists cert_subject_idx on public.digital_certificates (subject_kind, subject_id);

-- -----------------------------------------------------------------------------
-- 6. TELAAH SEJAWAT & JEJAK AGEN AI
-- -----------------------------------------------------------------------------
create table if not exists public.peer_reviews (
  id                  uuid primary key default gen_random_uuid(),
  subject_kind        text not null,
  subject_id          text not null,
  reviewer_name       text,
  reviewer_affiliation text,
  credential          text,
  decision            text not null check (decision in ('endorse','request_changes','reject')),
  comment             text,
  created_at          timestamptz not null default now()
);

create table if not exists public.agent_runs (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  mode       text not null,               -- scan, search, interaction, claim_guard
  subject    text,                        -- flora id / image hash / query
  agents     jsonb not null default '[]'::jsonb,
  verdict    text not null,               -- HIJAU, KUNING, MERAH, BLOKIR
  confidence numeric,
  blocked    boolean not null default false
);

-- -----------------------------------------------------------------------------
-- 7. RLS
-- -----------------------------------------------------------------------------
alter table public.flora_taxa           enable row level security;
alter table public.citations            enable row level security;
alter table public.flora_citations      enable row level security;
alter table public.manuscripts          enable row level security;
alter table public.manuscript_recipes   enable row level security;
alter table public.farming_practices    enable row level security;
alter table public.digital_certificates enable row level security;
alter table public.peer_reviews         enable row level security;
alter table public.agent_runs           enable row level security;

drop policy if exists "codex_read_flora"       on public.flora_taxa;
create policy "codex_read_flora"       on public.flora_taxa           for select using (true);

drop policy if exists "codex_read_citations"   on public.citations;
create policy "codex_read_citations"   on public.citations            for select using (true);

drop policy if exists "codex_read_flora_citations" on public.flora_citations;
create policy "codex_read_flora_citations" on public.flora_citations  for select using (true);

drop policy if exists "codex_read_manuscripts" on public.manuscripts;
create policy "codex_read_manuscripts" on public.manuscripts          for select using (true);

drop policy if exists "codex_read_recipes"     on public.manuscript_recipes;
create policy "codex_read_recipes"     on public.manuscript_recipes   for select using (true);

drop policy if exists "codex_read_practices"   on public.farming_practices;
create policy "codex_read_practices"   on public.farming_practices    for select using (true);

drop policy if exists "codex_read_certs"       on public.digital_certificates;
create policy "codex_read_certs"       on public.digital_certificates for select using (true);

drop policy if exists "codex_issue_certs"      on public.digital_certificates;
create policy "codex_issue_certs"      on public.digital_certificates for insert
  with check (status = 'active' and content_hash ~ '^[0-9a-f]{64}$');

drop policy if exists "codex_read_reviews"     on public.peer_reviews;
create policy "codex_read_reviews"     on public.peer_reviews         for select using (true);

drop policy if exists "codex_write_reviews"    on public.peer_reviews;
create policy "codex_write_reviews"    on public.peer_reviews         for insert with check (true);

drop policy if exists "codex_read_agents"      on public.agent_runs;
create policy "codex_read_agents"      on public.agent_runs           for select using (true);

drop policy if exists "codex_write_agents"     on public.agent_runs;
create policy "codex_write_agents"     on public.agent_runs           for insert with check (true);

-- -----------------------------------------------------------------------------
-- 8. RINGKASAN UNTUK DASHBOARD
-- -----------------------------------------------------------------------------
create or replace function public.codex_stats()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  select jsonb_build_object(
    'flora', (select count(*) from flora_taxa),
    'flora_verified', (select count(*) from flora_taxa where verified),
    'flora_toxic', (select count(*) from flora_taxa where toxic),
    'flora_protected', (select count(*) from flora_taxa where protected_id),
    'flora_endemic', (select count(*) from flora_taxa where endemic),
    'manuscripts', (select count(*) from manuscripts),
    'manuscripts_digitized', (select count(*) from manuscripts where digitized),
    'citations', (select count(*) from citations),
    'recipes', (select count(*) from manuscript_recipes),
    'recipes_verified', (select count(*) from manuscript_recipes where verified),
    'practices', (select count(*) from farming_practices),
    'pusaka_public', (select count(*) from pusaka_knowledge where access_level = 'public'),
    'pusaka_protected', (select count(*) from pusaka_knowledge where access_level <> 'public'),
    'kingdoms', (select count(distinct k) from flora_taxa, unnest(kingdoms) as k),
    'certificates_issued', (select count(*) from digital_certificates),
    'peer_reviews', (select count(*) from peer_reviews),
    'evidence_tiers', (
      select jsonb_object_agg(evidence_tier, n)
      from (select evidence_tier, count(*) n from citations group by evidence_tier) t
    )
  );
$$;

grant execute on function public.codex_stats() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 9. SEED STARTER — 7 flora unggulan + sitasi
--    (data produksi 19 flora; starter ini menjaga repo tetap dapat dijalankan)
-- -----------------------------------------------------------------------------
insert into public.citations (id, kind, title, author, year, publisher, evidence_tier, note)
values
  ('cit-fhi-2', 'regulation',
   'Farmakope Herbal Indonesia Edisi II', 'Kementerian Kesehatan RI', 2017,
   'Kemenkes RI', 1, 'Monografi resmi simplisia & ekstrak; acuan klaim OHT'),
  ('cit-permenkes-6-2016', 'regulation',
   'Peraturan Menteri Kesehatan No. 6 Tahun 2016 tentang Formularium Ramuan Obat Tradisional Indonesia',
   'Kementerian Kesehatan RI', 2016, 'Kemenkes RI', 1, 'Formularium ramuan tradisional Indonesia'),
  ('cit-uu-17-2023', 'regulation',
   'Undang-Undang No. 17 Tahun 2023 tentang Kesehatan', 'Pemerintah Republik Indonesia', 2023,
   'JDIH BPK', 1, 'Dasar hukum layanan kesehatan & tenaga kesehatan'),
  ('cit-uu-pdp-27-2022', 'regulation',
   'Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi', 'Pemerintah Republik Indonesia', 2022,
   'JDIH BPK', 1, 'Kewajiban minimisasi data & hak penghapusan'),
  ('cit-nagoya-2010', 'treaty',
   'Nagoya Protocol on Access to Genetic Resources and the Fair and Equitable Sharing of Benefits Arising from their Utilization',
   'Secretariat of the Convention on Biological Diversity', 2010, 'CBD/UNEP', 1,
   'Diratifikasi Indonesia melalui UU No. 11 Tahun 2013'),
  ('cit-uu-nagoya-11-2013', 'regulation',
   'Undang-Undang No. 11 Tahun 2013 tentang Pengesahan Nagoya Protocol', 'Pemerintah Republik Indonesia',
   2013, 'JDIH BPK', 1, 'Anti-biopiracy & pembagian keuntungan'),
  ('cit-who-tm-strategy', 'institutional',
   'WHO Traditional Medicine Strategy', 'World Health Organization', 2025,
   'WHO', 2, 'Arah kebijakan obat tradisional global 2025-2034'),
  ('cit-hossain-2014', 'peer_reviewed',
   'Andrographis paniculata (Burm. f.) Wall. ex Nees: A Review of Ethnobotany, Phytochemistry, and Pharmacology',
   'Hossain MS, Urbi Z, Sule A, Hafizur Rahman KM', 2014, 'The Scientific World Journal', 2,
   'Review fitokimia & farmakologi sambiloto; DOI 10.1155/2014/274905'),
  ('cit-hewlings-2017', 'peer_reviewed',
   'Curcumin: A Review of Its Effects on Human Health', 'Hewlings SJ, Kalman DS', 2017,
   'Foods (MDPI)', 2, 'Review kurkumin; DOI 10.3390/foods6100092'),
  ('cit-bpom-oht', 'regulation',
   'Peraturan BPOM tentang Kriteria dan Tata Laksana Registrasi Obat Herbal',
   'Badan Pengawas Obat dan Makanan RI', 2023, 'BPOM RI', 1,
   'Batas klaim OHT vs klaim obat; dasar Agen Regulasi memblokir klaim penyakit')
on conflict (id) do nothing;

insert into public.flora_taxa
  (id, scientific_name, common_name, local_names, family, genus, kingdoms, life_form, habitat,
   distribution, conservation, endemic, protected_id, morphology, parts_used, preparations,
   dose_note, claim_allowed, contraindications, interaction_summary, toxic, verified, version)
values
  ('sp-sambiloto', 'Andrographis paniculata', 'Sambiloto',
   array['sambiloto','ki pait','pepat','kiorai'], 'Acanthaceae', 'Andrographis',
   array['medika'], 'Herba tegak 50-90 cm', 'Lahan terbuka, kebun, tepi rumah',
   array['Jawa','Sumatra','Kalimantan','Sulawesi'], 'NE', false, false,
   '{"daun":"lanset, pangkal runcing, hijau gelap","bunga":"majemuk, putih-ungu kecil","batang":"persegi, bercabang banyak"}'::jsonb,
   array['Daun','Batang'], array['Direbus','Serbuk','Ekstrak'],
   '1-3 g serbuk daun kering per hari; tidak melebihi 2 minggu tanpa supervisi.',
   'Membantu memelihara daya tahan tubuh dan meredakan demam (klaim terbatas FHI/BPOM).',
   array['Ibu hamil','Autoimun','Pengguna antikoagulan'],
   'Andrographolide memperkuat efek antikoagulan (warfarin) hingga risiko perdarahan; dapat menambah efek antihipertensi dan antidiabetes.',
   false, true, '1.0.0'),

  ('sp-kunyit', 'Curcuma longa', 'Kunyit',
   array['kunyit','kunir','koneng','kuning'], 'Zingiberaceae', 'Curcuma',
   array['medika','pangan','tani'], 'Herba berimpang 70-110 cm', 'Tanah gembur, ternaungi ringan',
   array['Jawa','Bali','Sumatra','Sulawesi'], 'NE', false, false,
   '{"rimpang":"berdaging, oranye tua, beraroma khas","daun":"lebar lanset, hijau","bunga":"putih kekuningan"}'::jsonb,
   array['Rimpang'], array['Jamu','Serbuk','Ekstrak','Bumbu'],
   '2-4 g serbuk rimpang per hari.',
   'Membantu memelihara fungsi hati dan meredakan nyeri ringan sendi.',
   array['Batu empedu','Penyumbatan saluran empedu'],
   'Kurkumin memperkuat antikoagulan; dapat menurunkan gula darah lebih lanjut (risiko hipoglikemia dengan antidiabetes).',
   false, true, '1.0.0'),

  ('sp-temulawak', 'Curcuma zanthorrhiza', 'Temulawak',
   array['temulawak','koneng gede','laga'], 'Zingiberaceae', 'Curcuma',
   array['medika','pangan','tani'], 'Herba berimpang 1-2 m', 'Tanah gembur, curah hujan tinggi',
   array['Jawa','Kalimantan','Sumatra'], 'NE', false, false,
   '{"rimpang":"besar, kuning kecokelatan, pahit","daun":"lanset besar","bunga":"merah gelap di ujung batang"}'::jsonb,
   array['Rimpang'], array['Jamu','Serbuk','Ekstrak'],
   '2-6 g serbuk rimpang per hari.',
   'Membantu memelihara kesehatan fungsi hati dan nafsu makan.',
   array['Gangguan hati berat','Pengguna antikoagulan'],
   'Beban hati berisiko bila dikombinasikan parasetamol dosis tinggi atau obat hepatotoksik (isoniazid); antiplatelet dengan antikoagulan.',
   false, true, '1.0.0'),

  ('sp-jahe-merah', 'Zingiber officinale var. rubrum', 'Jahe Merah',
   array['jahe merah','jahe sunti','halia'], 'Zingiberaceae', 'Zingiber',
   array['medika','pangan','tani'], 'Herba berimpang 60-100 cm', 'Lahan kering, sinar penuh',
   array['Jawa','Sumatra','Sulawesi'], 'NE', false, false,
   '{"rimpang":"kecil, kemerahan, pedas","daun":"lanset sempit","bunga":"malai kuning kehijauan"}'::jsonb,
   array['Rimpang'], array['Jamu','Wedang','Serbuk','Ekstrak'],
   '1-4 g serbuk rimpang per hari.',
   'Membantu meredakan mual dan menghangatkan badan; mendukung kesehatan pencernaan.',
   array['Gangguan lambung berat','Batu empedu'],
   'Gingerol menghambat agregasi trombosit; risiko perdarahan meningkat bila dikombinasikan antikoagulan.',
   false, true, '1.0.0'),

  ('sp-kecubung', 'Datura metel', 'Kecubung',
   array['kecubung','kecubung wulung','durman'], 'Solanaceae', 'Datura',
   array['venenum'], 'Herba atau perdu 1-2 m', 'Tepi jalan, lahan kosong',
   array['Jawa','Madura','Nusa Tenggara'], 'NE', false, false,
   '{"bunga":"terompet ungu/putih","daun":"oval bergerigi","buah":"kapsul berduri"}'::jsonb,
   array['Bunga','Daun','Biji'], array['TIDAK UNTUK KONSUMSI'],
   'Tidak ada dosis aman untuk konsumsi. Hanya untuk edukasi toksikologi.',
   'Tidak ada klaim konsumsi. Digunakan sebagai materi edukasi toksikologi dan pengelolaan risiko.',
   array['Ibu hamil','Anak-anak','Semua konsumsi oral'],
   'Kombinasi dengan obat apa pun memperburuk sindrom antikolinergik dan dapat fatal.',
   true, true, '1.0.0'),

  ('sp-jarak-pagar', 'Jatropha curcas', 'Jarak Pagar',
   array['jarak pagar','jarak kosta','kikandang'], 'Euphorbiaceae', 'Jatropha',
   array['venenum','tani'], 'Perdu 1-6 m', 'Lahan kering, pagar kebun',
   array['Jawa','NTB','NTT','Sulawesi'], 'NE', false, false,
   '{"daun":"menjari 3-5 lobus","buah":"kapsul hijau berisi 3 biji","getah":"bening, mengiritasi"}'::jsonb,
   array['Biji'], array['Biodiesel','Oleokimia'],
   'Tidak untuk konsumsi. Biji beracun (kursin).',
   'Tidak untuk konsumsi. Biji untuk energi dan oleokimia, bukan pangan atau obat.',
   array['Konsumsi oral','Anak-anak'],
   'Bukan isu interaksi: konsumsi biji menyebabkan keracunan akut.',
   true, true, '1.0.0'),

  ('sp-kelor', 'Moringa oleifera', 'Kelor',
   array['kelor','merunggai','moring'], 'Moringaceae', 'Moringa',
   array['pangan','medika','horti'], 'Pohon 7-12 m', 'Lahan kering tropis',
   array['Jawa','NTB','NTT','Sulawesi'], 'NE', false, false,
   '{"daun":"majemuk kecil bulat telur","bunga":"putih kekuningan","buah":"polong bersegi panjang"}'::jsonb,
   array['Daun','Polong','Biji'], array['Sayur','Serbuk','Teh'],
   'Konsumsi pangan wajar; suplemen daun 1-2 sdm/hari.',
   'Sebagai sumber pangan bergizi (daun dan polong) serta membantu memelihara asupan nutrisi.',
   array['Gangguan ginjal berat (kalium tinggi)'],
   'Daun dapat menurunkan tekanan darah (pantau dengan antihipertensi); kandungan vitamin K tinggi dapat mengubah efektivitas warfarin.',
   false, true, '1.0.0')
on conflict (id) do nothing;

insert into public.flora_citations (flora_id, citation_id, claim)
values
  ('sp-sambiloto', 'cit-fhi-2', 'Monografi simplisia sambiloto & parameter mutu'),
  ('sp-sambiloto', 'cit-hossain-2014', 'Aktivitas antipiretik & imunomodulator andrographolide'),
  ('sp-sambiloto', 'cit-bpom-oht', 'Batas klaim "daya tahan tubuh" sebagai OHT'),
  ('sp-kunyit', 'cit-fhi-2', 'Monografi rimpang kunyit'),
  ('sp-kunyit', 'cit-hewlings-2017', 'Aktivitas antiinflamasi kurkumin'),
  ('sp-temulawak', 'cit-fhi-2', 'Monografi temulawak, peringatan hepatotoksisitas'),
  ('sp-temulawak', 'cit-permenkes-6-2016', 'Ramuan jamu temulawak untuk nafsu makan'),
  ('sp-jahe-merah', 'cit-fhi-2', 'Monografi jahe & peringatan antiplatelet'),
  ('sp-kecubung', 'cit-uu-17-2023', 'Kerangka layanan kegawatdaruratan & informasi racun'),
  ('sp-jarak-pagar', 'cit-uu-17-2023', 'Regulasi bahan berbahaya non-pangan'),
  ('sp-kelor', 'cit-who-tm-strategy', 'Posisi pangan fungsional dalam strategi WHO')
on conflict (flora_id, citation_id) do nothing;

-- Starter manuskrip + resep (contoh struktur kearsipan NUSA-PUSAKA)
insert into public.manuscripts
  (id, title, kind, era, language, script, origin_region, custodian, summary, plant_count, recipe_count, digitized)
values
  ('ms-serat-centhini', 'Serat Centhini', 'serat', 'Awal abad ke-19', 'Jawa', 'Jawa',
   'Jawa Tengah / Yogyakarta', 'Keraton & perpustakaan daerah',
   'Ensiklopedia kebudayaan Jawa berisi resep jamu, tata cara, dan etika pengobatan.',
   120, 60, true)
on conflict (id) do nothing;

insert into public.manuscript_recipes
  (id, manuscript_id, title, indication, ingredients, preparation, dosage, regional_context,
   clinical_status, citation_ids, verified)
values
  ('rc-beras-kencur', 'ms-serat-centhini', 'Beras Kencur', 'Menjaga stamina dan nafsu makan',
   '[{"name":"beras","part":"biji","amount":"50 g"},{"name":"kencur","part":"rimpang","amount":"30 g"}]'::jsonb,
   array['Beras direndam 3 jam','Kencur diparut','Semua digiling halus','Disaring dan didiamkan','Minum pagi hari'],
   '1 gelas sehari', 'Jawa Tengah', 'traditional_only', array['cit-permenkes-6-2016'], true)
on conflict (id) do nothing;
