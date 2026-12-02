-- =============================================================================
-- NUSAFLORA OS — 003 · Codex knowledge layer
-- =============================================================================
-- APPLIED to the live project on 2026-12-01 as migration `003_codex_knowledge_layer`
-- (Supabase ref: emewanoimhpualuegduw). This file mirrors that migration so the
-- schema is reproducible from the repository.
--
-- Nine tables turn the app from a catalogue into a codex:
--   manuscripts          primary sources (Serat Centhini, lontar usada, Kitab Tibb…)
--   citations            every claim points here, with an evidence tier
--   flora_taxa           the pharmacopoeia corpus (19 species across 7 kingdoms)
--   flora_citations      M:N between species and citations
--   manuscript_recipes   quoted recipes, clinical status made explicit
--   farming_practices    indigenous non-destructive agriculture
--   digital_certificates IRCC-aligned provenance certificates (DPC-1.0)
--   agent_runs           audit trail of the 10-agent consensus
--   peer_reviews         community/expert review of corpus records
--
-- Access model
--   * anon/authenticated: SELECT on all tables
--   * anon/authenticated: INSERT only on certificates, agent runs, reviews
--   * no UPDATE or DELETE ever granted to anon/authenticated
--   * RLS enabled everywhere, explicit policies, default deny
--
-- Legal anchors: Nagoya Protocol Art. 6(3)(e) & 17(2)-(4) · UU 11/2013 ·
-- WIPO GRATK (2024) · UU 5/2017 · UU 27/2022 · UU 17/2023 · BPOM 32/2022
-- =============================================================================

create extension if not exists pg_trgm;

-- -----------------------------------------------------------------------------
-- manuscripts
-- -----------------------------------------------------------------------------
create table if not exists manuscripts (
  id                 text primary key,
  title              text not null,
  alternate_titles   text[] not null default '{}',
  kind               text not null,
  era                text not null,
  year_approx        integer,
  language           text not null,
  script             text not null,
  origin_region      text not null,
  custodian          text not null,
  access_note        text not null,
  summary            text not null,
  plant_count        integer,
  recipe_count       integer,
  source_url         text,
  digitized          boolean not null default false,
  created_at         timestamptz not null default now()
);

create index if not exists manuscripts_title_trgm
  on manuscripts using gin (title gin_trgm_ops);

alter table manuscripts enable row level security;

drop policy if exists "manuscripts public read" on manuscripts;
create policy "manuscripts public read" on manuscripts
  for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- citations
-- -----------------------------------------------------------------------------
create table if not exists citations (
  id             text primary key,
  kind           text not null check (kind in (
                   'manuscript','peer_reviewed','systematic_review','ethnobotany',
                   'regulation','institutional','book','treaty')),
  title          text not null,
  author         text,
  year           integer,
  publisher      text,
  doi            text,
  url            text,
  evidence_tier  smallint not null check (evidence_tier between 1 and 5),
  note           text,
  created_at     timestamptz not null default now()
);

create index if not exists citations_title_trgm
  on citations using gin (title gin_trgm_ops);
create index if not exists citations_tier_idx on citations (evidence_tier);

alter table citations enable row level security;

drop policy if exists "citations public read" on citations;
create policy "citations public read" on citations
  for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- flora_taxa  (pharmacopoeia corpus; primary key is a stable slug, not a uuid)
-- -----------------------------------------------------------------------------
create table if not exists flora_taxa (
  id                   text primary key,
  scientific_name      text not null unique,
  common_name          text not null,
  local_names          text[] not null default '{}',
  family               text not null,
  genus                text not null,
  kingdoms             text[] not null default '{}',
  life_form            text,
  habitat              text,
  distribution         text[] not null default '{}',
  conservation         text check (conservation in
                         ('LC','NT','VU','EN','CR','EW','EX','DD','NE')),
  endemic              boolean not null default false,
  protected_id         boolean not null default false,
  morphology           jsonb not null default '{}',
  parts_used           text[] not null default '{}',
  preparations         text[] not null default '{}',
  dose_note            text,
  claim_allowed        text,
  contraindications    text[] not null default '{}',
  interaction_summary  text,
  toxic                boolean not null default false,
  verified             boolean not null default false,
  version              text not null default '1.0.0',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists flora_taxa_common_trgm
  on flora_taxa using gin (common_name gin_trgm_ops);
create index if not exists flora_taxa_sci_trgm
  on flora_taxa using gin (scientific_name gin_trgm_ops);
create index if not exists flora_taxa_kingdoms_idx on flora_taxa using gin (kingdoms);
create index if not exists flora_taxa_toxic_idx on flora_taxa (toxic) where toxic;

alter table flora_taxa enable row level security;

drop policy if exists "flora_taxa public read" on flora_taxa;
create policy "flora_taxa public read" on flora_taxa
  for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- flora_citations (M:N)
-- -----------------------------------------------------------------------------
create table if not exists flora_citations (
  flora_id    text not null references flora_taxa(id) on delete cascade,
  citation_id text not null references citations(id) on delete cascade,
  note        text,
  primary key (flora_id, citation_id)
);

alter table flora_citations enable row level security;

drop policy if exists "flora_citations public read" on flora_citations;
create policy "flora_citations public read" on flora_citations
  for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- manuscript_recipes
-- -----------------------------------------------------------------------------
create table if not exists manuscript_recipes (
  id                text primary key,
  manuscript_id     text not null references manuscripts(id) on delete restrict,
  title             text not null,
  indication        text not null,
  ingredients       jsonb not null default '[]',
  preparation       text[] not null default '{}',
  dosage            text,
  mantra            text,
  regional_context  text,
  clinical_status   text not null default 'traditional_only'
                      check (clinical_status in
                        ('traditional_only','preclinical','clinical_early','clinical_supported')),
  notes             text,
  citation_ids      text[] not null default '{}',
  verified          boolean not null default false,
  created_at        timestamptz not null default now()
);

create index if not exists manuscript_recipes_title_trgm
  on manuscript_recipes using gin (title gin_trgm_ops);
create index if not exists manuscript_recipes_ms_idx on manuscript_recipes (manuscript_id);

alter table manuscript_recipes enable row level security;

drop policy if exists "recipe public read" on manuscript_recipes;
create policy "recipe public read" on manuscript_recipes
  for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- farming_practices
-- -----------------------------------------------------------------------------
create table if not exists farming_practices (
  id               text primary key,
  name             text not null,
  category         text not null,
  region           text not null,
  description      text not null,
  mechanism        text,
  climate_benefit  text,
  evidence         text,
  citation_ids     text[] not null default '{}',
  unesco           boolean not null default false,
  created_at       timestamptz not null default now()
);

alter table farming_practices enable row level security;

drop policy if exists "practice public read" on farming_practices;
create policy "practice public read" on farming_practices
  for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- digital_certificates  (DPC-1.0 — see docs/certification-standard.md)
-- -----------------------------------------------------------------------------
create table if not exists digital_certificates (
  id                        text primary key,
  certificate_no            text not null unique,
  subject_kind              text not null check (subject_kind in
                              ('flora','recipe','community','product')),
  subject_id                text not null,
  subject_label             text not null,
  issuer                    text not null,

  -- Nine minimum IRCC fields, Nagoya Protocol Art. 17(4)
  nagoya_issuing_authority  text not null,
  nagoya_unique_identifier  text not null,
  nagoya_provider           text not null,
  nagoya_pic_holder         text not null,
  nagoya_subject_matter     text not null,
  nagoya_mat_confirmed      boolean not null default false,
  nagoya_pic_confirmed      boolean not null default false,
  nagoya_use_type           text not null default 'both'
                              check (nagoya_use_type in ('commercial','non_commercial','both')),

  wipo_gratk_aligned        boolean not null default false,
  standards                 text[] not null default '{}',
  payload                   jsonb not null,
  content_hash              text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  status                    text not null default 'active'
                              check (status in ('active','superseded','revoked')),
  issued_at                 timestamptz not null default now(),
  valid_until               timestamptz,
  created_at                timestamptz not null default now()
);

create unique index if not exists digital_certificates_subject_idx
  on digital_certificates (subject_kind, subject_id, status)
  where status = 'active';

alter table digital_certificates enable row level security;

drop policy if exists "certificates public read" on digital_certificates;
create policy "certificates public read" on digital_certificates
  for select to anon, authenticated using (true);

drop policy if exists "certificates insert only" on digital_certificates;
create policy "certificates insert only" on digital_certificates
  for insert to anon, authenticated with check (true);

-- -----------------------------------------------------------------------------
-- agent_runs  (audit trail of the 10-agent consensus)
-- -----------------------------------------------------------------------------
create table if not exists agent_runs (
  id             uuid primary key default gen_random_uuid(),
  subject_kind   text not null check (subject_kind in ('flora','recipe')),
  subject_id     text not null,
  verdict        text not null check (verdict in ('CLEARED','CAUTION','BLOCKED')),
  confidence     numeric(4,3) check (confidence >= 0 and confidence <= 1),
  blocking_agents text[] not null default '{}',
  agents         jsonb not null default '[]',
  drugs_checked  text[] not null default '{}',
  ran_at         timestamptz not null default now()
);

create index if not exists agent_runs_subject_idx on agent_runs (subject_kind, subject_id);

alter table agent_runs enable row level security;

drop policy if exists "agent runs insert only" on agent_runs;
create policy "agent runs insert only" on agent_runs
  for insert to anon, authenticated with check (true);

drop policy if exists "agent runs public read" on agent_runs;
create policy "agent runs public read" on agent_runs
  for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- peer_reviews
-- -----------------------------------------------------------------------------
create table if not exists peer_reviews (
  id             uuid primary key default gen_random_uuid(),
  subject_kind   text not null check (subject_kind in ('flora','recipe','manuscript')),
  subject_id     text not null,
  reviewer_role  text not null check (reviewer_role in
                   ('botanist','pharmacist','toxicologist','ethnobotanist','community')),
  decision       text not null check (decision in ('accept','revise','reject')),
  rationale      text not null,
  citation_ids   text[] not null default '{}',
  created_at     timestamptz not null default now()
);

create index if not exists peer_reviews_subject_idx on peer_reviews (subject_kind, subject_id);

alter table peer_reviews enable row level security;

drop policy if exists "peer reviews public read" on peer_reviews;
create policy "peer reviews public read" on peer_reviews
  for select to anon, authenticated using (true);

drop policy if exists "peer reviews insert only" on peer_reviews;
create policy "peer reviews insert only" on peer_reviews
  for insert to anon, authenticated with check (true);

-- -----------------------------------------------------------------------------
-- Hardening: append-only corpus for the public roles
-- -----------------------------------------------------------------------------
revoke update, delete on manuscripts, citations, flora_taxa, flora_citations,
  manuscript_recipes, farming_practices, digital_certificates, agent_runs,
  peer_reviews
  from anon, authenticated;

-- -----------------------------------------------------------------------------
-- codex_stats() — one round-trip for the dashboard counters
-- -----------------------------------------------------------------------------
create or replace function codex_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'flora',              (select count(*) from flora_taxa),
    'flora_verified',     (select count(*) from flora_taxa where verified),
    'flora_toxic',        (select count(*) from flora_taxa where toxic),
    'flora_protected',    (select count(*) from flora_taxa where protected_id),
    'flora_endemic',      (select count(*) from flora_taxa where endemic),
    'manuscripts',        (select count(*) from manuscripts),
    'manuscripts_digitized', (select count(*) from manuscripts where digitized),
    'citations',          (select count(*) from citations),
    'recipes',            (select count(*) from manuscript_recipes),
    'recipes_verified',   (select count(*) from manuscript_recipes where verified),
    'practices',          (select count(*) from farming_practices),
    'pusaka_public',      (select count(*) from pusaka_knowledge where access_level = 'public'),
    'pusaka_protected',   (select count(*) from pusaka_knowledge where access_level <> 'public'),
    'kingdoms',           (select count(distinct k) from flora_taxa, unnest(kingdoms) as k),
    'evidence_tiers',     (select coalesce(jsonb_object_agg(evidence_tier, n), '{}'::jsonb)
                             from (select evidence_tier, count(*) n from citations group by 1) t)
  );
$$;

grant execute on function codex_stats() to anon, authenticated;

comment on table digital_certificates is
  'DPC-1.0 provenance certificates. IRCC-aligned, NOT an official IRCC. '
  'Issuing authority string must contain "bukan otoritas nasional" and is included in content_hash.';
comment on table flora_taxa is
  'Pharmacopoeia corpus. Conservation = IUCN Red List category. '
  'No species may be published without at least one citation.';
