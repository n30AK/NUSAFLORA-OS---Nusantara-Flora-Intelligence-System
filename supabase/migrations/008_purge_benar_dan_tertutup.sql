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
