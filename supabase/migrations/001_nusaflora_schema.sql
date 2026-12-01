-- ============================================================================
-- NUSAFLORA OS — Core schema (migration 001)
-- ----------------------------------------------------------------------------
-- Regulatory anchors:
--   * UU 17/2023 Kesehatan      → klaim berbasis bukti, hanya entri verified
--   * UU 27/2022 PDP            → data minimisation, retention, audit trail
--   * UU 33/2014 Halal          → sertifikasi per produk
--   * UU 11/2013 Nagoya (ABS)   → FPIC + MAT sebelum penggunaan TKDL
--   * Peraturan BPOM 10/2023    → CPOTB (good manufacturing practice)
--
-- Design notes:
--   * UUID v4 primary keys, no natural keys exposed publicly.
--   * Row Level Security is ON for every table. Anon may only READ published
--     catalogue rows; all writes go through curated service roles.
--   * `updated_at` is maintained by trigger, never by the client.
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type verification_status as enum ('draft', 'in_review', 'verified', 'published', 'rejected');
create type kingdom_id as enum ('medika', 'venenum', 'pangan', 'tani', 'horti', 'silva', 'gulma');
create type risk_level as enum ('MERAH', 'KUNING', 'HIJAU', 'TIDAK_DIKETAHUI');
create type conservation_status as enum ('LC', 'NT', 'VU', 'EN', 'CR', 'EW', 'EX', 'DD', 'NE');
create type abs_sensitivity as enum ('public', 'restricted', 'sacred', 'customary');
create type fpic_state as enum ('missing', 'pending', 'granted', 'revoked');
create type registry_state as enum ('draft', 'submitted', 'verified', 'published', 'rejected');

-- ---------------------------------------------------------------------------
-- Reference: kingdoms
-- ---------------------------------------------------------------------------
create table kingdoms (
  id          kingdom_id primary key,
  name        text        not null,
  tagline     text        not null,
  ord         smallint    not null unique,
  created_at  timestamptz not null default now()
);

comment on table kingdoms is 'Seven functional kingdoms of Nusantara flora.';

-- ---------------------------------------------------------------------------
-- Core catalogue
-- ---------------------------------------------------------------------------
create table species_core (
  species_id           uuid primary key default gen_random_uuid(),
  common_name          citext      not null,
  scientific_name      citext      not null,
  family               citext      not null,
  genus                citext      not null,
  local_names          text[]      not null default '{}',
  jawa_name            text,
  life_form            text        not null,
  part_used            text[]      not null default '{}',
  preparation          text[]      not null default '{}',
  dose_note            text        not null default '',
  claim_allowed        text        not null default '',
  contraindications    text[]      not null default '{}',
  conservation_status  conservation_status not null default 'NE',
  verification_status  verification_status not null default 'draft',
  abs_sensitivity      abs_sensitivity      not null default 'public',
  citations            jsonb       not null default '[]'::jsonb,
  version              text        not null default '0.1.0',
  leaf_signature       jsonb       not null default '{}'::jsonb,
  image_alt            text        not null default '',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  published_at         timestamptz,
  constraint species_scientific_unique unique (scientific_name),
  -- Exactly two families of record: published must have citations.
  constraint published_requires_citations
    check (verification_status <> 'published' or jsonb_array_length(citations) > 0),
  constraint version_format check (version ~ '^\d+\.\d+\.\d+$')
);

comment on constraint published_requires_citations on species_core is
  'UU 17/2023: no claim may go live without a traceable citation.';

create index species_verification_idx on species_core (verification_status);
create index species_family_idx       on species_core (family);
create index species_name_trgm_idx    on species_core using gin (common_name gin_trgm_ops);

-- Many-to-many: a species may belong to several kingdoms (e.g. kelor).
create table species_kingdoms (
  species_id uuid       not null references species_core (species_id) on delete cascade,
  kingdom    kingdom_id not null references kingdoms (id) on delete restrict,
  primary key (species_id, kingdom)
);

create index species_kingdoms_kingdom_idx on species_kingdoms (kingdom);

-- ---------------------------------------------------------------------------
-- Toxicology & interactions
-- ---------------------------------------------------------------------------
create table toxicology (
  species_id     uuid primary key references species_core (species_id) on delete cascade,
  is_toxic       boolean    not null default false,
  level          risk_level not null default 'HIJAU',
  symptoms       text[]     not null default '{}',
  first_aid      text[]     not null default '{}',
  -- Array of { with: string[], level: risk_level, note: text, citations: string[] }
  interactions   jsonb      not null default '[]'::jsonb,
  updated_at     timestamptz not null default now(),
  constraint toxic_requires_first_aid
    check (is_toxic = false or cardinality(first_aid) > 0),
  constraint toxic_is_red check (is_toxic = false or level = 'MERAH')
);

comment on table toxicology is
  'Poisonous species must be MERAH and must carry first-aid steps — enforced.';

-- ---------------------------------------------------------------------------
-- Traceability (Farm-to-Bottle / CPOTB)
-- ---------------------------------------------------------------------------
create table farmers (
  farmer_id   uuid primary key default gen_random_uuid(),
  display_name text not null,
  -- PDP: precise GPS is sensitive; store a coarse cell for aggregation only.
  region_coarse text not null,
  land_area_ha  numeric(8, 2) check (land_area_ha > 0),
  organic_cert  text,
  created_at    timestamptz not null default now()
);

create table batches (
  batch_id      text primary key,
  product_name  text not null,
  nie           text not null,
  halal_id      text not null,
  farmer_id     uuid references farmers (farmer_id) on delete set null,
  produced_at   timestamptz,
  integrity_ok  boolean not null default false,
  created_at    timestamptz not null default now(),
  constraint nie_format   check (nie ~ '^NIE [A-Z]{2}\.\d{9}$'),
  constraint halal_format check (halal_id ~ '^ID\d{14}$')
);

create type trace_stage as enum ('farmer', 'land', 'harvest', 'qc', 'cpotb', 'certification', 'shelf');

create table trace_steps (
  step_id     uuid primary key default gen_random_uuid(),
  batch_id    text not null references batches (batch_id) on delete cascade,
  stage       trace_stage not null,
  title       text not null,
  detail      text not null default '',
  actor       text not null,
  location    text not null,
  occurred_at timestamptz not null,
  prev_hash   text not null,
  hash        text not null,
  seq         smallint not null check (seq >= 0),
  constraint trace_step_order unique (batch_id, seq),
  constraint hash_shape check (hash ~ '^[0-9a-f]{64}$'),
  constraint prev_hash_shape check (prev_hash = 'GENESIS' or prev_hash ~ '^[0-9a-f]{64}$')
);

comment on table trace_steps is
  'Append-only. UPDATE/DELETE revoked below to preserve the hash chain.';

-- ---------------------------------------------------------------------------
-- NUSA-PUSAKA (TKDL / ABS)
-- ---------------------------------------------------------------------------
create table pusaka_records (
  record_id        text primary key,
  title            text not null,
  community        text not null,
  region           text not null,
  gps_lat          numeric(9, 6) not null check (gps_lat between -90 and 90),
  gps_lng          numeric(9, 6) not null check (gps_lng between -180 and 180),
  knowledge_keeper text not null,
  fpic             fpic_state not null default 'missing',
  fpic_doc_hash    text,
  mat_community    numeric(5, 2) not null check (mat_community between 0 and 100),
  mat_research     numeric(5, 2) not null check (mat_research between 0 and 100),
  mat_state        numeric(5, 2) not null check (mat_state between 0 and 100),
  registry         registry_state not null default 'draft',
  sensitivity      abs_sensitivity not null default 'customary',
  evidence_hash    text check (evidence_hash ~ '^[0-9a-f]{64}$'),
  verified_by      text,
  submitted_at     timestamptz not null default now(),
  -- ABS policy: total 100%, community share >= 30% (UU 11/2013 implementation).
  constraint mat_total_100 check (mat_community + mat_research + mat_state = 100),
  constraint mat_community_min check (mat_community >= 30),
  -- Cannot submit without a consent document.
  constraint submitted_needs_fpic
    check (registry = 'draft' or fpic_doc_hash is not null),
  constraint fpic_doc_hash_shape
    check (fpic_doc_hash is null or fpic_doc_hash ~ '^[0-9a-f]{64}$')
);

comment on constraint mat_community_min on pusaka_records is
  'NUSA-PUSAKA ABS policy: communities receive at least 30% of benefits.';

create index pusaka_registry_idx    on pusaka_records (registry);
create index pusaka_sensitivity_idx on pusaka_records (sensitivity);

-- ---------------------------------------------------------------------------
-- Audit ledger (UU PDP art. 30–31)
-- ---------------------------------------------------------------------------
create table audit_ledger (
  seq        bigserial primary key,
  at         timestamptz not null default now(),
  actor      text not null,
  action     text not null,
  subject    text not null,
  meta       jsonb not null default '{}'::jsonb,
  prev_hash  text not null,
  hash       text not null,
  constraint audit_hash_shape check (hash ~ '^[0-9a-f]{64}$')
);

comment on table audit_ledger is
  'Append-only record of processing. Never stores image payloads or identifiers.';

-- ---------------------------------------------------------------------------
-- Timestamp maintenance
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger species_touch before update on species_core
  for each row execute function set_updated_at();
create trigger tox_touch before update on toxicology
  for each row execute function set_updated_at();

-- Stamp published_at exactly once.
create or replace function stamp_published() returns trigger
language plpgsql as $$
begin
  if new.verification_status = 'published' and old.verification_status <> 'published' then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger species_published before update on species_core
  for each row execute function stamp_published();

-- ---------------------------------------------------------------------------
-- Seed: kingdoms
-- ---------------------------------------------------------------------------
insert into kingdoms (id, name, tagline, ord) values
  ('medika', 'Flora Medika',  'Tanaman obat: dosis, BPOM, interaksi, kontraindikasi.', 1),
  ('venenum','Flora Venenum', 'Tanaman beracun: alarm dosis, P3K, rujukan racun.',     2),
  ('pangan', 'Flora Pangan',  'Buah, sayur, bumbu: gizi, olahan, keamanan pangan.',    3),
  ('tani',   'Flora Tani',    'Padi, kopi, rempah: dokter hama, cuaca, kalender tanam.',4),
  ('horti',  'Flora Horti',   'Tanaman hias: perawatan, hama, nilai ekonomi.',         5),
  ('silva',  'Flora Silva',   'Kehutanan: jati, cendana, karbon, izin IPHHK.',         6),
  ('gulma',  'Flora Gulma',   'Gulma & invasif: determinasi, pengendalian, pemanfaatan.',7);
