-- =============================================================================
-- NUSAFLORA OS — 005 — Perbaikan array append pada codex_interaction
-- -----------------------------------------------------------------------------
-- Migrasi 004 memakai `notes := notes || 'teks'`. Di PostgreSQL, `text[] || text`
-- dengan literal string tunggal ditafsirkan sebagai literal array (`{...}`),
-- sehingga muncul ERROR 22P02 malformed array literal. Perbaikan: array_append.
-- Isi fungsi sama dengan 004, hanya operator array yang benar.
-- =============================================================================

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

  if f.toxic then
    lvl := 'MERAH'; rank := 3;
    notes := array_append(notes, 'Tanaman ini tercatat TOKSIK oleh Codex. Jangan dikonsumsi bersama obat apa pun.');
  end if;

  if cls = 'antikoagulan'
     and coalesce(f.interaction_summary, '') ~* '(antikoagulan|perdarahan|trombosit|kumarin|vitamin k|warfarin)' then
    lvl := 'MERAH'; rank := 3;
    notes := array_append(notes, 'Ringkasan interaksi Codex menyebut risiko perdarahan / efek antikoagulan.');
  end if;

  if cls = 'antihipertensi'
     and coalesce(f.interaction_summary, '') ~* '(tekanan darah|antihipertensi|tensi)' and rank < 3 then
    lvl := 'KUNING'; rank := greatest(rank, 2);
    notes := array_append(notes, 'Dapat menambah penurunan tekanan darah. Pantau tensi dan konsultasikan dosis.');
  end if;

  if cls = 'antidiabetes'
     and coalesce(f.interaction_summary, '') ~* '(gula darah|antidiabetes|hipoglikemia|insulin)' and rank < 3 then
    lvl := 'KUNING'; rank := greatest(rank, 2);
    notes := array_append(notes, 'Dapat menurunkan gula darah lebih lanjut. Waspadai hipoglikemia.');
  end if;

  if cls = 'hati'
     and coalesce(f.interaction_summary, '') ~* '(hati|hepatotoksik|parasetamol|paracetamol|isoniazid)' and rank < 3 then
    lvl := 'KUNING'; rank := greatest(rank, 2);
    notes := array_append(notes, 'Ada catatan beban/interaksi hati. Hindari parasetamol dosis tinggi bersamaan.');
  end if;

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

grant execute on function public.codex_interaction(text, text) to anon, authenticated;
