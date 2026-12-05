-- ============================================================================
-- 008 — nf_purge_ops: kolom yang benar, dan pintu yang tertutup
-- ============================================================================
--
-- ── APA YANG SALAH DI 007 ───────────────────────────────────────────────────
-- 007 menulis:
--
--     delete from ops_visitor_day where hari < current_date - ...
--
-- Tabel `ops_visitor_day` tidak punya kolom `hari`; kolomnya `day`. Fungsi
-- itu akan GAGAL saat dijalankan — bukan saat dipasang, karena badan plpgsql
-- baru diperiksa ketika dieksekusi. Akibatnya `purge-kedaluwarsa` akan
-- melaporkan galat setiap kali dijalankan, dan sidik pengunjung tidak pernah
-- kedaluwarsa. Migrasi ini menggantinya dengan definisi yang benar.
--
-- ── CELAH YANG LEBIH SERIUS ─────────────────────────────────────────────────
-- `nf_purge_ops` adalah SECURITY DEFINER dan, seperti semua fungsi di 006/007,
-- mendapat EXECUTE untuk `anon`. Artinya siapa pun yang memegang kunci publik
-- — yang memang tertanam di peramban — dapat memicu PENGHAPUSAN data dengan
-- satu permintaan HTTP. Yang dihapus memang data kedaluwarsa, jadi bukan
-- bencana; tetapi menghapus riwayat pemakaian atas permintaan orang luar
-- adalah kekeliruan yang tidak perlu dibiarkan.
--
-- Fungsi pencatat (`nf_record_*`) dan pembaca ringkasan tetap terbuka untuk
-- `anon`, karena peramban memang memakainya. `nf_purge_ops` tidak: ia hanya
-- dipanggil dashboard, yang memegang kunci server.
--
-- ── RETENSI ─────────────────────────────────────────────────────────────────
--   · sidik pengunjung  35 hari  — desainnya memang sependek itu
--   · sesi admin         7 hari setelah mati/dicabut
--   · durasi agregat      1 tahun — cukup untuk pola tahunan
--   · peristiwa operasi   1 tahun — memuat surel aktor, jadi tidak selamanya
--   · jejak tindakan      1 tahun — audit yang lebih tua jarang menjawab apa pun
-- ============================================================================

create or replace function nf_purge_ops(p_keep_visitor_days integer default 35)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hapus_visitor integer := 0;
  v_hapus_sesi    integer := 0;
  v_hapus_dwell   integer := 0;
  v_hapus_peristiwa integer := 0;
  v_hapus_tindakan  integer := 0;
begin
  -- `day`, bukan `hari`. Lihat catatan di kepala berkas.
  delete from ops_visitor_day
   where day < (current_date - greatest(coalesce(p_keep_visitor_days, 35), 1));
  get diagnostics v_hapus_visitor = row_count;

  delete from ops_sessions
   where expires_at < now() - interval '7 days'
      or revoked_at is not null;
  get diagnostics v_hapus_sesi = row_count;

  delete from ops_dwell_daily
   where hari < (current_date - interval '1 year');
  get diagnostics v_hapus_dwell = row_count;

  delete from ops_events
   where at < now() - interval '1 year';
  get diagnostics v_hapus_peristiwa = row_count;

  delete from ops_actions
   where at < now() - interval '1 year';
  get diagnostics v_hapus_tindakan = row_count;

  return jsonb_build_object(
    'pengunjung',  v_hapus_visitor,
    'sesi',        v_hapus_sesi,
    'durasi',      v_hapus_dwell,
    'peristiwa',   v_hapus_peristiwa,
    'tindakan',    v_hapus_tindakan
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Izin: fungsi yang MENGHAPUS tidak boleh dapat dipanggil kunci publik
-- ---------------------------------------------------------------------------
-- `revoke ... from public` dulu: di PostgreSQL, EXECUTE diberikan ke PUBLIC
-- secara bawaan, dan mencabutnya dari `anon` saja tidak cukup — `anon` tetap
-- mewarisi hak dari PUBLIC.
revoke all on function nf_purge_ops(integer) from public;
revoke all on function nf_purge_ops(integer) from anon, authenticated;
grant execute on function nf_purge_ops(integer) to service_role;

-- ---------------------------------------------------------------------------
-- Pastikan fungsi yang MEMANG dipakai peramban tetap terbuka
-- ---------------------------------------------------------------------------
-- Ditulis ulang di sini supaya migrasi ini juga memulihkan izin bila 007
-- sempat dipasang dengan `revoke` yang terlalu luas.
grant execute on function nf_record_visit(date, text)  to anon, authenticated;
grant execute on function nf_record_ai_run(boolean, integer, smallint, numeric, integer, text) to anon, authenticated;
grant execute on function nf_usage_summary(integer)    to anon, authenticated;
grant execute on function nf_record_dwell(integer)     to anon, authenticated;
grant execute on function nf_dwell_summary(integer)    to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Label sebaran yang SERAGAM dengan jalur berkas
-- ---------------------------------------------------------------------------
-- `nf_dwell_summary` mengembalikan label yang ditampilkan apa adanya oleh
-- dashboard. Jalur berkas (`ringkasanDurasi`) memakai tanda pisah en —
-- "10–60 detik" — sedangkan SQL memakai tanda hubung — "10-60 detik". Data
-- tidak pernah salah, tetapi dua bentuk untuk hal yang sama berarti
-- perbandingan label apa pun kelak akan gagal tanpa suara. Diseragamkan ke
-- tanda pisah en, mengikuti yang sudah dipakai di layar.
create or replace function nf_dwell_summary(p_days integer default 30)
returns jsonb
language sql
security definer
set search_path = public
as $$
  with rentang as (
    select
      coalesce(sum(sesi), 0)::bigint        as sesi,
      coalesce(sum(total_detik), 0)::bigint as total,
      coalesce(sum(k1), 0)::bigint          as k1,
      coalesce(sum(k2), 0)::bigint          as k2,
      coalesce(sum(k3), 0)::bigint          as k3,
      coalesce(sum(k4), 0)::bigint          as k4,
      coalesce(sum(k5), 0)::bigint          as k5
    from ops_dwell_daily
    where hari > current_date - greatest(coalesce(p_days, 30), 1)
  ),
  baris as (
    select hari, sesi, total_detik,
           case when sesi > 0 then total_detik / sesi else 0 end as rata
    from ops_dwell_daily
    where hari > current_date - greatest(coalesce(p_days, 30), 1)
    order by hari
  )
  select jsonb_build_object(
    'sesi', r.sesi,
    'totalDetik', r.total,
    'rataDetik', case when r.sesi > 0 then r.total / r.sesi else 0 end,
    'sebaran', jsonb_build_array(
      jsonb_build_object('label', '< 10 detik', 'n', r.k1),
      jsonb_build_object('label', '10–60 detik', 'n', r.k2),
      jsonb_build_object('label', '1–5 menit', 'n', r.k3),
      jsonb_build_object('label', '5–15 menit', 'n', r.k4),
      jsonb_build_object('label', '> 15 menit', 'n', r.k5)
    ),
    'deret', coalesce(
      (select jsonb_agg(jsonb_build_object(
                'tanggal', hari, 'sesi', sesi, 'rataDetik', rata)
              order by hari)
       from baris),
      '[]'::jsonb)
  )
  from rentang r;
$$;

grant execute on function nf_dwell_summary(integer) to anon, authenticated;
