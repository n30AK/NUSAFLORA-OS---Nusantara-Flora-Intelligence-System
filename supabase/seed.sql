-- ============================================================================
-- NUSAFLORA OS — Seed data (mirrors src/lib/domain/species.ts v1.0.0)
-- Run after migrations:  supabase db reset
-- ============================================================================

insert into species_core (
  species_id, common_name, scientific_name, family, genus, local_names, jawa_name,
  life_form, part_used, preparation, dose_note, claim_allowed, contraindications,
  conservation_status, verification_status, abs_sensitivity, citations, version,
  image_alt
) values
(
  '22222222-2222-2222-2222-222222222222', 'Sambiloto', 'Andrographis paniculata',
  'Acanthaceae', 'Andrographis', '{Sambiloto,Ki pait,Sambiroto}', 'Sambiroto',
  'Herba tegak, tinggi 50–90 cm', '{Daun,Batang}', '{Direbus (dekok),Ekstrak kering terstandar}',
  'Dekok 2–3 g daun kering/hari. Hindari >8 minggu tanpa pemantauan.',
  'Membantu memelihara daya tahan tubuh dan meredakan demam (klaim terbatas FHI/BPOM).',
  '{Ibu hamil dan menyusui,Penyakit autoimun,Gangguan pembekuan darah}',
  'LC', 'published', 'public',
  '[{"id":"fhi-1","source":"Farmakope Herbal Indonesia Edisi II","year":2017}]',
  '1.0.0', 'Daun sambiloto berbentuk lanset hijau tua dengan tepi rata'
),
(
  '33333333-3333-3333-3333-333333333333', 'Jahe Merah', 'Zingiber officinale var. rubrum',
  'Zingiberaceae', 'Zingiber', '{Jahe merah,Jahe sunti,Halia}', 'Jahe abang',
  'Herba berimpang, tinggi 60–100 cm', '{Rimpang}', '{Diseduh,Dekok,Serbuk}',
  '1–3 g rimpang kering/hari atau 100–200 ml seduhan.',
  'Membantu meredakan mual dan menghangatkan badan.',
  '{Gastritis/refluks akut,Batu empedu simtomatik}',
  'LC', 'published', 'public',
  '[{"id":"fhi-1","source":"Farmakope Herbal Indonesia Edisi II","year":2017}]',
  '1.0.0', 'Rimpang jahe merah dengan daun lanset menyirip paralel'
),
(
  '44444444-4444-4444-4444-444444444444', 'Kunyit', 'Curcuma longa',
  'Zingiberaceae', 'Curcuma', '{Kunyit,Kunir,Safran}', 'Kunir',
  'Herba berimpang, tinggi 70–110 cm', '{Rimpang}', '{Dekok,Serbuk,Ekstrak}',
  '1,5–3 g rimpang kering/hari. Jangan >4 g/hari.',
  'Membantu memelihara fungsi hati dan meredakan nyeri ringan sendi.',
  '{Saluran empedu tersumbat,Batu empedu,Kehamilan (dosis obat)}',
  'LC', 'published', 'public',
  '[{"id":"fhi-1","source":"Farmakope Herbal Indonesia Edisi II","year":2017}]',
  '1.0.0', 'Daun kunyit eliptik dengan tepi rata'
)
on conflict (species_id) do nothing;

insert into species_kingdoms (species_id, kingdom) values
  ('22222222-2222-2222-2222-222222222222', 'medika'),
  ('33333333-3333-3333-3333-333333333333', 'medika'),
  ('33333333-3333-3333-3333-333333333333', 'pangan'),
  ('44444444-4444-4444-4444-444444444444', 'medika'),
  ('44444444-4444-4444-4444-444444444444', 'pangan')
on conflict do nothing;

insert into toxicology (species_id, is_toxic, level, symptoms, first_aid, interactions) values
(
  '22222222-2222-2222-2222-222222222222', false, 'HIJAU',
  '{Mual ringan bila dosis berlebih}',
  '{Hentikan konsumsi,Minum air putih}',
  '[{"with":["warfarin","antikoagulan"],"level":"MERAH","note":"Andrographolide memperkuat efek antikoagulan.","citations":["pubmed-warfarin"]}]'
)
on conflict (species_id) do nothing;

-- Traceability demo batch
insert into farmers (farmer_id, display_name, region_coarse, land_area_ha, organic_cert) values
  ('11111111-1111-1111-1111-111111111111', 'Pak Slamet', 'Wonogiri', 0.5, 'Organic ID-ORG-2025-118')
on conflict do nothing;

insert into batches (batch_id, product_name, nie, halal_id, farmer_id, produced_at, integrity_ok) values
  ('NF-2026-001', 'Ekstrak Sambiloto 350 mg', 'NIE TR.213654321', 'ID00110000234567',
   '11111111-1111-1111-1111-111111111111', '2026-01-22T06:45:00Z', true)
on conflict (batch_id) do nothing;
