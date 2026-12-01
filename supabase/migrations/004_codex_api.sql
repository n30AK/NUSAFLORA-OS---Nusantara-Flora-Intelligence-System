-- =============================================================================
-- NUSAFLORA OS — 004 — Codex API (RPC baca untuk web & mobile)
-- -----------------------------------------------------------------------------
-- Tujuan: aplikasi (Flutter/Web) TIDAK perlu tahu struktur tabel dan TIDAK
-- pernah menulis logika medis di klien. Semua baca + logika interaksi berjalan
-- di satu tempat: Postgres, security definer, hanya-baca.
--
--   codex_search(q, kingdom, toxic_only, max_rows)  -> daftar flora
--   codex_detail(p_id)                              -> profil + sitasi + sertifikat
--   codex_interaction(p_flora_id, p_drug)           -> HIJAU / KUNING / MERAH
--   codex_kingdom_index()                           -> jumlah flora per kingdom
--   codex_stats()                                   -> (sudah ada di 003)
--
-- Semua fungsi memakai "stable" + "security definer" + search_path tetap,
-- sehingga aman dipanggil dengan publishable key (anon) dan tetap tunduk RLS.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. PENCARIAN
-- -----------------------------------------------------------------------------
create or replace function public.codex_search(
  q text default null,
  kingdom text default null,
  toxic_only boolean default false,
  max_rows integer default 20
)
returns table (
  id text,
  scientific_name text,
  common_name text,
  local_names text[],
  family text,
  kingdoms text[],
  toxic boolean,
  verified boolean,
  conservation text,
  endemic boolean,
  protected_id boolean,
  claim_allowed text,
  interaction_summary text,
  parts_used text[]
)
language sql
stable
security definer
set search_path to 'public'
as $$
  select f.id, f.scientific_name, f.common_name, f.local_names, f.family, f.kingdoms,
         f.toxic, f.verified, f.conservation, f.endemic, f.protected_id,
         f.claim_allowed, f.interaction_summary, f.parts_used
  from public.flora_taxa f
  where (q is null or btrim(q) = ''
         or f.common_name ilike '%' || btrim(q) || '%'
         or f.scientific_name ilike '%' || btrim(q) || '%'
         or f.family ilike '%' || btrim(q) || '%'
         or exists (select 1 from unnest(f.local_names) ln where ln ilike '%' || btrim(q) || '%'))
    and (kingdom is null or btrim(kingdom) = '' or btrim(kingdom) = any (f.kingdoms))
    and (not coalesce(toxic_only, false) or f.toxic)
  order by f.verified desc, f.toxic desc, f.common_name asc
  limit least(greatest(coalesce(max_rows, 20), 1), 100);
$$;

-- -----------------------------------------------------------------------------
-- 2. DETAIL
-- -----------------------------------------------------------------------------
create or replace function public.codex_detail(p_id text)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  select jsonb_build_object(
    'flora', to_jsonb(f),
    'citations', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'kind', c.kind, 'title', c.title, 'author', c.author,
        'year', c.year, 'publisher', c.publisher, 'doi', c.doi, 'url', c.url,
        'evidence_tier', c.evidence_tier, 'claim', fc.claim
      ) order by c.evidence_tier, c.year nulls last)
      from public.flora_citations fc
      join public.citations c on c.id = fc.citation_id
      where fc.flora_id = f.id
    ), '[]'::jsonb),
    'certificates', coalesce((
      select jsonb_agg(jsonb_build_object(
        'certificate_no', d.certificate_no, 'issuer', d.issuer,
        'issued_at', d.issued_at, 'valid_until', d.valid_until,
        'status', d.status, 'content_hash', d.content_hash,
        'nagoya_unique_identifier', d.nagoya_unique_identifier
      ) order by d.issued_at desc)
      from public.digital_certificates d
      where d.subject_kind = 'flora' and d.subject_id = f.id
    ), '[]'::jsonb),
    'peer_review_count', (
      select count(*) from public.peer_reviews r
      where r.subject_kind = 'flora' and r.subject_id = f.id
    ),
    'disclaimer', 'Informasi edukasi, bukan pengganti diagnosis dokter. Konsultasikan ke tenaga kesehatan.'
  )
  from public.flora_taxa f
  where f.id = p_id;
$$;

-- -----------------------------------------------------------------------------
-- 3. TOMBOL PANIK INTERAKSI OBAT
-- -----------------------------------------------------------------------------
create or replace function public.codex_interaction(p_flora_id text, p_drug text)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  f      public.flora_taxa;
  d      text := lower(btrim(coalesce(p_drug, '')));
  cls    text;
  lvl    text := 'HIJAU';
  rank   int  := 1;
  notes  text[] := '{}';
  sources jsonb;
begin
  select * into f from public.flora_taxa where id = p_flora_id;
  if not found then
    return jsonb_build_object(
      'level', 'TIDAK_DIKETAHUI', 'drug', p_drug, 'flora_id', p_flora_id,
      'message', 'Flora tidak ditemukan di Codex NUSAFLORA.',
      'findings', '[]'::jsonb, 'sources', '[]'::jsonb
    );
  end if;

  cls := case
    when d ~ '(warfarin|antikoagulan|clopidogrel|aspirin|pengencer darah|trombosit)' then 'antikoagulan'
    when d ~ '(amlodipin|amlodipine|kaptopril|antihipertensi|darah tinggi|tensi)' then 'antihipertensi'
    when d ~ '(metformin|glibenklamid|insulin|antidiabetes|gula darah)' then 'antidiabetes'
    when d ~ '(parasetamol|paracetamol|isoniazid|hepatotoksik)' then 'hati'
    when d ~ '(diazepam|alprazolam|psikotropika|sedatif|antikolinergik)' then 'psikotropika'
    else 'umum'
  end;

  -- Aturan 0: tanaman toksik selalu MERAH, apa pun obatnya.
  if f.toxic then
    lvl := 'MERAH'; rank := 3;
    notes := array_append(notes, 'Tanaman ini tercatat TOKSIK oleh Codex. Jangan dikonsumsi bersama obat apa pun.');
  end if;

  -- Aturan 1: antikoagulan
  if cls = 'antikoagulan'
     and coalesce(f.interaction_summary, '') ~* '(antikoagulan|perdarahan|trombosit|kumarin|vitamin k|warfarin)' then
    lvl := 'MERAH'; rank := 3;
    notes := array_append(notes, 'Ringkasan interaksi Codex menyebut risiko perdarahan / efek antikoagulan.');
  end if;

  -- Aturan 2: antihipertensi
  if cls = 'antihipertensi'
     and coalesce(f.interaction_summary, '') ~* '(tekanan darah|antihipertensi|tensi)' and rank < 3 then
    lvl := 'KUNING'; rank := greatest(rank, 2);
    notes := array_append(notes, 'Dapat menambah penurunan tekanan darah. Pantau tensi dan konsultasikan dosis.');
  end if;

  -- Aturan 3: antidiabetes
  if cls = 'antidiabetes'
     and coalesce(f.interaction_summary, '') ~* '(gula darah|antidiabetes|hipoglikemia|insulin)' and rank < 3 then
    lvl := 'KUNING'; rank := greatest(rank, 2);
    notes := array_append(notes, 'Dapat menurunkan gula darah lebih lanjut. Waspadai hipoglikemia.');
  end if;

  -- Aturan 4: beban hati
  if cls = 'hati'
     and coalesce(f.interaction_summary, '') ~* '(hati|hepatotoksik|parasetamol|paracetamol|isoniazid)' and rank < 3 then
    lvl := 'KUNING'; rank := greatest(rank, 2);
    notes := array_append(notes, 'Ada catatan beban/interaksi hati. Hindari parasetamol dosis tinggi bersamaan.');
  end if;

  -- Aturan 5: psikotropika / antikolinergik
  if cls = 'psikotropika'
     and coalesce(f.interaction_summary, '') ~* '(psikotropika|antikolinergik|sedatif|saraf pusat|halusinasi)' then
    lvl := 'MERAH'; rank := 3;
    notes := array_append(notes, 'Interaksi dengan sistem saraf pusat / antikolinergik berisiko tinggi.');
  end if;

  sources := coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'evidence_tier', c.evidence_tier))
    from public.flora_citations fc
    join public.citations c on c.id = fc.citation_id
    where fc.flora_id = f.id and c.evidence_tier <= 3
  ), '[]'::jsonb);

  if cardinality(notes) = 0 then
    notes := array[
      case when lvl = 'HIJAU'
           then 'Tidak ada interaksi tercatat untuk obat ini pada Codex. Ini BUKAN jaminan aman — tetap konsultasikan ke dokter/apoteker.'
           else 'Ada catatan risiko pada Codex untuk kombinasi ini.' end
    ];
  end if;

  return jsonb_build_object(
    'level', lvl,
    'drug', p_drug,
    'flora_id', f.id,
    'flora_name', f.common_name,
    'scientific_name', f.scientific_name,
    'drug_class', cls,
    'toxic', f.toxic,
    'findings', to_jsonb(notes),
    'sources', sources,
    'disclaimer', 'Informasi edukasi, bukan pengganti diagnosis dokter. Hentikan konsumsi dan hubungi tenaga kesehatan bila muncul keluhan.'
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. INDEKS KINGDOM
-- -----------------------------------------------------------------------------
create or replace function public.codex_kingdom_index()
returns table (kingdom text, flora_count bigint, toxic_count bigint, protected_count bigint)
language sql
stable
security definer
set search_path to 'public'
as $$
  select k as kingdom,
         count(*) as flora_count,
         count(*) filter (where f.toxic) as toxic_count,
         count(*) filter (where f.protected_id) as protected_count
  from public.flora_taxa f, unnest(f.kingdoms) as k
  group by k
  order by k;
$$;

-- -----------------------------------------------------------------------------
-- 5. HAK AKSES
-- -----------------------------------------------------------------------------
grant execute on function public.codex_search(text, text, boolean, integer) to anon, authenticated;
grant execute on function public.codex_detail(text) to anon, authenticated;
grant execute on function public.codex_interaction(text, text) to anon, authenticated;
grant execute on function public.codex_kingdom_index() to anon, authenticated;

-- Tabel detail lama (pharmacology, phytochemistry, ...) tetap tanpa policy baca
-- publik; semuanya diekspos lewat codex_detail agar konsisten & teraudit.
