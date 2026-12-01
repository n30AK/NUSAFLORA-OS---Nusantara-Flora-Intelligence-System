-- =============================================================================
-- NUSAFLORA OS — 001 — Skema Inti (Core Schema)
-- Nusantara Flora Intelligence System
-- -----------------------------------------------------------------------------
-- Lapisan ini adalah "tulang punggung" 7 Kingdom + NUSA-TANIA + ERP CPOTB.
-- Semua tabel di sini SUDAH ada di project Supabase produksi
-- (ref: emewanoimhpualuegduw) — migrasi ini ditulis ulang agar repo dapat
-- membangun ulang database dari nol (disaster recovery / environment baru).
--
-- Urutan migrasi:
--   001_nusaflora_schema.sql        ← file ini (inti + RLS baca publik)
--   003_codex_knowledge_layer.sql   ← Codex: flora_taxa, citations, manuskrip
--   004_codex_api.sql               ← RPC baca Codex untuk web & mobile
--
-- Kepatuhan: UU 17/2023 (Kesehatan), UU PDP 27/2022, UU Halal 33/2014,
--            CPOTB BPOM, UU Nagoya 11/2013, WHO Traditional Medicine 2025-2034.
-- =============================================================================

create extension if not exists postgis;
create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. IDENTITAS SPESIES
-- -----------------------------------------------------------------------------
create table if not exists public.species_core (
  species_id          uuid primary key default gen_random_uuid(),
  scientific_name     varchar not null unique,
  family              varchar not null,
  genus               varchar,
  life_form           varchar default 'Herba',
  iucn_status         varchar default 'LC',        -- LC, NT, VU, EN, CR, EW, EX
  cites_appendix      varchar default 'None',      -- None, I, II, III
  indonesia_protected boolean default false,       -- PP 7/1999 & Permen LHK
  verification_status varchar default 'draft',     -- draft, review, published
  created_at          timestamptz default now()
);

comment on table public.species_core is
  'Registry taksonomi tunggal NUSAFLORA. Satu species_id dipakai seluruh sistem.';

-- -----------------------------------------------------------------------------
-- 2. 7 KINGDOM — ekstensi spesifik per kingdom
-- -----------------------------------------------------------------------------
create table if not exists public.kingdom_medika (
  species_id      uuid primary key references public.species_core(species_id) on delete cascade,
  part_used       varchar,
  bpom_category   varchar,        -- OHT, Jamu, Fitofarmaka, Bukan Obat
  safety_level    varchar,        -- AMAN, HATI-HATI, BAHAYA
  contraindication text,
  fhi_reference   varchar,        -- Farmakope Herbal Indonesia
  dosage_adult    text
);

create table if not exists public.kingdom_venenum (
  species_id      uuid primary key references public.species_core(species_id) on delete cascade,
  toxin_compound  varchar,
  symptom         text,
  first_aid_p3k   text,
  risk_level      varchar         -- RENDAH, SEDANG, TINGGI, FATAL
);

create table if not exists public.kingdom_pangan (
  species_id      uuid primary key references public.species_core(species_id) on delete cascade,
  edible_part     varchar(100),
  nutrition_per_100g jsonb,
  glycemic_index  integer
);

create table if not exists public.kingdom_tani (
  species_id      uuid primary key references public.species_core(species_id) on delete cascade,
  commodity_type  varchar(100),
  harvest_age_days integer,
  pest_list       jsonb,
  disease_list    jsonb
);

create table if not exists public.kingdom_horti (
  species_id      uuid primary key references public.species_core(species_id) on delete cascade,
  light_need      varchar(50),
  watering_frequency varchar(50),
  market_price_range_idr numeric
);

create table if not exists public.kingdom_silva (
  species_id      uuid primary key references public.species_core(species_id) on delete cascade,
  wood_class      varchar(50),
  carbon_sequestration_kg numeric
);

create table if not exists public.kingdom_gulma (
  species_id      uuid primary key references public.species_core(species_id) on delete cascade,
  invasiveness_level varchar(20),
  control_method  text
);

-- -----------------------------------------------------------------------------
-- 3. TOKSIKOLOGI & FARMAKOLOGI (dipakai Tombol Panik Interaksi Obat)
-- -----------------------------------------------------------------------------
create table if not exists public.toxicology (
  id                   uuid primary key default gen_random_uuid(),
  species_id           uuid references public.species_core(species_id) on delete cascade,
  interaction_with_drug jsonb,   -- {"warfarin": "MERAH: risiko perdarahan ..."}
  warning_text         text
);

create table if not exists public.pharmacology (
  id                      uuid primary key default gen_random_uuid(),
  species_id              uuid references public.species_core(species_id) on delete cascade,
  pharmacological_activity varchar,
  evidence_level          varchar,
  bpom_claim_allowed_text text
);

create table if not exists public.phytochemistry (
  id             uuid primary key default gen_random_uuid(),
  species_id     uuid references public.species_core(species_id) on delete cascade,
  compound_name  varchar,
  compound_class varchar,
  concentration_mg numeric
);

create table if not exists public.morphology (
  id                 uuid primary key default gen_random_uuid(),
  species_id         uuid references public.species_core(species_id) on delete cascade,
  leaf_shape         varchar,
  distinctive_features jsonb
);

create table if not exists public.cultivation_budidaya (
  id               uuid primary key default gen_random_uuid(),
  species_id       uuid references public.species_core(species_id) on delete cascade,
  harvest_age_days integer,
  altitude_optimal varchar,
  rainfall_optimal varchar
);

create table if not exists public.common_names (
  id           uuid primary key default gen_random_uuid(),
  species_id   uuid references public.species_core(species_id) on delete cascade,
  name_text    varchar,
  language_code varchar,      -- id, jv, su, mad, ...
  ethnic_group  varchar,
  audio_url    text
);

create table if not exists public.species_formulation (
  id          uuid primary key default gen_random_uuid(),
  species_id  uuid references public.species_core(species_id) on delete cascade,
  title       varchar,
  ingredients jsonb,
  steps       jsonb,
  dosage      text,
  storage     text
);

create table if not exists public.species_images (
  id          uuid primary key default gen_random_uuid(),
  species_id  uuid references public.species_core(species_id) on delete cascade,
  label       varchar,
  url         text,
  sort_order  integer
);

create table if not exists public.species_references (
  id          uuid primary key default gen_random_uuid(),
  species_id  uuid references public.species_core(species_id) on delete cascade,
  source      varchar,
  detail      text
);

create table if not exists public.media_asset (
  media_id     uuid primary key default gen_random_uuid(),
  species_id   uuid references public.species_core(species_id),
  media_type   varchar,
  url          text,
  health_status varchar
);

-- -----------------------------------------------------------------------------
-- 4. ERP CPOTB (pabrik) + Marketplace
-- -----------------------------------------------------------------------------
create table if not exists public.erp_product (
  product_id  uuid primary key default gen_random_uuid(),
  species_id  uuid references public.species_core(species_id),
  name        varchar,
  nie_bpom    varchar,
  halal_cert  varchar,
  price_idr   numeric
);

create table if not exists public.erp_inventory (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid references public.erp_product(product_id),
  batch_number  varchar(100),
  expiry_date   date,
  stock_qty     numeric,
  status        varchar(20) default 'available'
);

create table if not exists public.erp_qc_lab (
  id            uuid primary key default gen_random_uuid(),
  batch_number  varchar(100),
  test_type     varchar(100),
  result        varchar(20),   -- PASS / FAIL (FAIL = blokir otomatis)
  tested_at     timestamptz default now()
);

create table if not exists public.regulatory_bpom (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid references public.erp_product(product_id),
  nie_number  varchar,
  expiry_date date
);

create table if not exists public.stores (
  id          uuid primary key default gen_random_uuid(),
  name        varchar,
  province    varchar,
  city        varchar,
  rating      numeric,
  wa_number   varchar,
  address     text
);

-- -----------------------------------------------------------------------------
-- 5. NUSA-TANIA (petani, lahan, panen, harga)
-- -----------------------------------------------------------------------------
create table if not exists public.tania_farmer (
  farmer_id  uuid primary key default gen_random_uuid(),
  name       varchar,
  phone      varchar,
  province   varchar,
  district   varchar
);

create table if not exists public.tania_land_parcel (
  parcel_id  uuid primary key default gen_random_uuid(),
  farmer_id  uuid references public.tania_farmer(farmer_id),
  geometry   geometry(Geometry, 4326),
  area_m2    numeric
);

create table if not exists public.tania_harvest_batch (
  batch_id      uuid primary key default gen_random_uuid(),
  species_id    uuid references public.species_core(species_id),
  harvest_date  date,
  weight_kg     numeric,
  status        varchar(20) default 'quarantine',   -- quarantine, lab_pass, blocked
  blockchain_hash varchar(255)
);

create table if not exists public.tania_market_price (
  id              uuid primary key default gen_random_uuid(),
  species_id      uuid references public.species_core(species_id),
  province        varchar,
  date            date,
  price_per_kg_idr numeric
);

-- -----------------------------------------------------------------------------
-- 6. NUSA-PUSAKA (pengetahuan komunitas, FPIC, anti-biopiracy)
-- -----------------------------------------------------------------------------
create table if not exists public.pusaka_knowledge (
  pusaka_id   uuid primary key default gen_random_uuid(),
  species_id  uuid references public.species_core(species_id),
  community_name varchar,
  village        varchar,
  province       varchar,
  formula_name_traditional text,
  access_level   varchar default 'public',  -- public, restricted, sacred
  blockchain_tx_hash varchar,
  consent_letter_url text,
  created_at     timestamptz default now()
);

-- -----------------------------------------------------------------------------
-- 7. AUDIT AI
-- -----------------------------------------------------------------------------
create table if not exists public.ai_identification_log (
  id                   uuid primary key default gen_random_uuid(),
  species_predicted_id uuid references public.species_core(species_id),
  confidence_score     numeric,
  created_at           timestamptz default now()
);

-- -----------------------------------------------------------------------------
-- 8. RLS — baca publik hanya untuk data katalog (tanpa PII)
-- -----------------------------------------------------------------------------
alter table public.species_core         enable row level security;
alter table public.kingdom_medika       enable row level security;
alter table public.kingdom_venenum      enable row level security;
alter table public.kingdom_pangan       enable row level security;
alter table public.kingdom_tani         enable row level security;
alter table public.kingdom_horti        enable row level security;
alter table public.kingdom_silva        enable row level security;
alter table public.kingdom_gulma        enable row level security;
alter table public.toxicology           enable row level security;
alter table public.pharmacology         enable row level security;
alter table public.phytochemistry       enable row level security;
alter table public.morphology           enable row level security;
alter table public.cultivation_budidaya enable row level security;
alter table public.common_names         enable row level security;
alter table public.species_formulation  enable row level security;
alter table public.species_images       enable row level security;
alter table public.species_references   enable row level security;
alter table public.media_asset          enable row level security;
alter table public.erp_product          enable row level security;
alter table public.erp_inventory        enable row level security;
alter table public.erp_qc_lab           enable row level security;
alter table public.regulatory_bpom      enable row level security;
alter table public.stores               enable row level security;
alter table public.tania_farmer         enable row level security;
alter table public.tania_land_parcel    enable row level security;
alter table public.tania_harvest_batch  enable row level security;
alter table public.tania_market_price   enable row level security;
alter table public.pusaka_knowledge     enable row level security;
alter table public.ai_identification_log enable row level security;

drop policy if exists "public read species"    on public.species_core;
create policy "public read species"    on public.species_core        for select using (true);

drop policy if exists "public read medika"     on public.kingdom_medika;
create policy "public read medika"     on public.kingdom_medika      for select using (true);

drop policy if exists "public read venenum"    on public.kingdom_venenum;
create policy "public read venenum"    on public.kingdom_venenum     for select using (true);

drop policy if exists "public read toxicology" on public.toxicology;
create policy "public read toxicology" on public.toxicology          for select using (true);

drop policy if exists "public read stores"     on public.stores;
create policy "public read stores"     on public.stores              for select using (true);

drop policy if exists "public read price"      on public.tania_market_price;
create policy "public read price"      on public.tania_market_price   for select using (true);

-- Cegah PII petani terbaca anon: tidak ada policy baca publik untuk
-- tania_farmer / tania_land_parcel. Akses hanya lewat RPC terkontrol.

-- -----------------------------------------------------------------------------
-- 9. Seed minimal (katalog inti; Codex lengkap ada di 003_codex_knowledge_layer)
-- -----------------------------------------------------------------------------
insert into public.species_core
  (species_id, scientific_name, family, genus, life_form, verification_status)
values
  ('22222222-2222-2222-2222-222222222222', 'Andrographis paniculata', 'Acanthaceae', 'Andrographis', 'Herba', 'published'),
  ('33333333-3333-3333-3333-333333333333', 'Curcuma longa',           'Zingiberaceae', 'Curcuma',      'Herba', 'published'),
  ('44444444-4444-4444-4444-444444444444', 'Curcuma zanthorrhiza',    'Zingiberaceae', 'Curcuma',      'Herba', 'published'),
  ('55555555-5555-5555-5555-555555555555', 'Zingiber officinale',     'Zingiberaceae', 'Zingiber',     'Herba', 'published'),
  ('66666666-6666-6666-6666-666666666666', 'Datura metel',            'Solanaceae',    'Datura',       'Herba', 'published'),
  ('77777777-7777-7777-7777-777777777777', 'Jatropha curcas',         'Euphorbiaceae', 'Jatropha',     'Perdu', 'published'),
  ('88888888-8888-8888-8888-888888888888', 'Moringa oleifera',        'Moringaceae',   'Moringa',      'Pohon', 'published')
on conflict (scientific_name) do nothing;

insert into public.kingdom_medika
  (species_id, part_used, bpom_category, safety_level, contraindication, fhi_reference, dosage_adult)
values
  ('22222222-2222-2222-2222-222222222222', 'Daun',  'Obat Herbal Terstandar', 'HATI-HATI', 'Ibu hamil, autoimun, pengguna antikoagulan', 'FHI Ed. II', '1-3 g serbuk daun kering / hari'),
  ('33333333-3333-3333-3333-333333333333', 'Rimpang','Obat Herbal Terstandar', 'AMAN',      'Batu empedu, penyumbatan saluran empedu',    'FHI Ed. II', '2-4 g serbuk rimpang / hari'),
  ('44444444-4444-4444-4444-444444444444', 'Rimpang','Obat Herbal Terstandar', 'HATI-HATI', 'Gangguan hati berat, pengguna antikoagulan','FHI Ed. II', '2-6 g serbuk rimpang / hari'),
  ('55555555-5555-5555-5555-555555555555', 'Rimpang','Obat Herbal Terstandar', 'AMAN',      'Gangguan lambung berat, batu empedu',        'FHI Ed. II', '1-4 g serbuk rimpang / hari')
on conflict (species_id) do nothing;

insert into public.kingdom_venenum
  (species_id, toxin_compound, symptom, first_aid_p3k, risk_level)
values
  ('66666666-6666-6666-6666-666666666666', 'Sko-lamin & hiosiamin (tropana alkaloid)',
   'Delirium, midriasis, takikardia, retensi urin, kejang',
   'Jangan rangsang penderita. Hubungi 119 / IGD terdekat. Jangan paksa muntah.',
   'FATAL'),
  ('77777777-7777-7777-7777-777777777777', 'Kursin & forbol ester',
   'Mual hebat, diare, nyeri perut, dehidrasi',
   'Minum arang aktif bila < 1 jam, cairan oralit, segera ke IGD.',
   'TINGGI')
on conflict (species_id) do nothing;

insert into public.toxicology (species_id, interaction_with_drug, warning_text)
values
  ('22222222-2222-2222-2222-222222222222',
   '{"warfarin":"MERAH: andrographolide memperkuat efek antikoagulan, risiko perdarahan.","amlodipin":"KUNING: dapat menambah penurunan tekanan darah.","metformin":"KUNING: dapat menurunkan gula darah lebih lanjut."}'::jsonb,
   'Tidak aman untuk ibu hamil dan penderita autoimun.'),
  ('33333333-3333-3333-3333-333333333333',
   '{"warfarin":"MERAH: kurkumin memperkuat efek antikoagulan.","paracetamol":"KUNING: pantau fungsi hati bila dosis tinggi."}'::jsonb,
   'Hindari dosis besar pada gangguan empedu.'),
  ('66666666-6666-6666-6666-666666666666',
   '{"diazepam":"MERAH: memperburuk depresi sistem saraf pusat.","paracetamol":"MERAH: bukan bahan konsumsi, keracunan akut."}'::jsonb,
   'BAHAYA: bukan bahan pangan atau obat. Hubungi 119 bila tertelan.')
on conflict do nothing;

-- Harga pasar awal (NUSA-TANIA)
insert into public.tania_market_price (species_id, province, date, price_per_kg_idr)
values
  ('33333333-3333-3333-3333-333333333333', 'Jawa Tengah', current_date, 8000),
  ('55555555-5555-5555-5555-555555555555', 'Jawa Tengah', current_date, 12500)
on conflict do nothing;

insert into public.stores (name, province, city, rating, wa_number, address)
values
  ('Koperasi Jamu Nusantara', 'Jawa Tengah', 'Wonogiri', 4.8, '6281200000001', 'Jl. Raya Wonogiri No. 12'),
  ('Herbal Care Surabaya',    'Jawa Timur',  'Surabaya', 4.7, '6281200000002', 'Jl. Diponegoro No. 45')
on conflict do nothing;
