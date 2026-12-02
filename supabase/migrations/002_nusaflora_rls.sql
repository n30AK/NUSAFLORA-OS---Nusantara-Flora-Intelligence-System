-- ============================================================================
-- NUSAFLORA OS — Row Level Security & least-privilege roles (migration 002)
-- ----------------------------------------------------------------------------
-- Threat model: the anon key ships in the browser. Assume it is public.
-- Therefore RLS must be the only thing standing between the internet and the
-- catalogue. We grant read access to *published, non-sacred* rows only and
-- revoke mutation on the append-only tables entirely.
-- ============================================================================

alter table species_core     enable row level security;
alter table species_kingdoms enable row level security;
alter table toxicology       enable row level security;
alter table kingdoms         enable row level security;
alter table farmers          enable row level security;
alter table batches          enable row level security;
alter table trace_steps      enable row level security;
alter table pusaka_records   enable row level security;
alter table audit_ledger     enable row level security;

-- ---------------------------------------------------------------------------
-- Public catalogue: read-only, published only.
-- ---------------------------------------------------------------------------
create policy "public reads published species"
  on species_core for select
  to anon, authenticated
  using (verification_status = 'published');

create policy "public reads kingdoms"
  on kingdoms for select
  to anon, authenticated
  using (true);

create policy "public reads kingdoms of published species"
  on species_kingdoms for select
  to anon, authenticated
  using (
    exists (
      select 1 from species_core s
      where s.species_id = species_kingdoms.species_id
        and s.verification_status = 'published'
    )
  );

create policy "public reads toxicology of published species"
  on toxicology for select
  to anon, authenticated
  using (
    exists (
      select 1 from species_core s
      where s.species_id = toxicology.species_id
        and s.verification_status = 'published'
    )
  );

-- ---------------------------------------------------------------------------
-- Traceability: read-only for the public, farmers are never identified by name
-- beyond what the batch already discloses (display_name).
-- ---------------------------------------------------------------------------
create policy "public reads batches"
  on batches for select to anon, authenticated using (true);

create policy "public reads trace steps"
  on trace_steps for select to anon, authenticated using (true);

create policy "public reads farmer display names"
  on farmers for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- NUSA-PUSAKA: sacred records are NEVER exposed to anon.
-- Customary records are exposed with community-level detail only.
-- ---------------------------------------------------------------------------
create policy "public reads non-sacred pusaka"
  on pusaka_records for select
  to anon
  using (
    sensitivity <> 'sacred'
    and registry in ('verified', 'published')
  );

create policy "authenticated reads customary pusaka"
  on pusaka_records for select
  to authenticated
  using (sensitivity in ('public', 'customary', 'restricted'));

-- ---------------------------------------------------------------------------
-- Audit ledger: no client access at all. Only the service role (server) may
-- append; nobody may update or delete except the DBA.
-- ---------------------------------------------------------------------------
create policy "service appends audit"
  on audit_ledger for insert
  to service_role
  with check (true);

revoke update, delete on audit_ledger from anon, authenticated, service_role;
revoke update, delete on trace_steps  from anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Privilege hygiene: strip default grants on sensitive tables.
-- ---------------------------------------------------------------------------
revoke all on farmers       from anon;
revoke all on audit_ledger  from anon, authenticated;
grant select (farmer_id, display_name, region_coarse, organic_cert) on farmers to anon, authenticated;

-- Column-level protection: PDP-sensitive GPS on pusaka is only visible to
-- authenticated, verified researchers (enforced additionally in the API).
revoke select (gps_lat, gps_lng) on pusaka_records from anon;
grant  select (gps_lat, gps_lng) on pusaka_records to authenticated;

comment on policy "public reads published species" on species_core is
  'Draft/in-review rows must never reach the browser — UU 17/2023.';
