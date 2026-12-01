#!/usr/bin/env bash
# Smoke test NUSAFLORA OS — memeriksa lapisan live tanpa aplikasi.
#
#   ./scripts/smoke.sh
#
# Keluar dengan kode != 0 bila ada pemeriksaan yang gagal.

set -uo pipefail

BASE="${BASE_URL:-https://emewanoimhpualuegduw.supabase.co}"
KEY="${PUBLISHABLE_KEY:-sb_publishable_sf2yewihT9pTPbAMdPYBZQ_EALPTvk_}"
FAILED=0

check() {
  local name="$1" expected="$2" body="$3"
  if printf '%s' "$body" | grep -q "$expected"; then
    printf '  ✅ %s\n' "$name"
  else
    printf '  ❌ %s (tidak menemukan %q)\n' "$name" "$expected"
    printf '     respons: %s\n' "$(printf '%s' "$body" | head -c 200)"
    FAILED=1
  fi
}

echo "NUSAFLORA smoke test → $BASE"

echo "1. Codex stats"
body=$(curl -sS "$BASE/rest/v1/rpc/codex_stats" -H "apikey: $KEY")
check "codex_stats mengembalikan flora" '"flora"' "$body"

echo "2. Pencarian"
body=$(curl -sS "$BASE/rest/v1/rpc/codex_search?q=kunyit&max_rows=3" -H "apikey: $KEY")
check "codex_search menemukan Kunyit" 'sp-kunyit' "$body"

echo "3. Interaksi warfarin + sambiloto harus MERAH"
body=$(curl -sS "$BASE/rest/v1/rpc/codex_interaction?p_flora_id=sp-sambiloto&p_drug=Warfarin" -H "apikey: $KEY")
check "level MERAH" '"level":"MERAH"' "$body"

echo "4. Interaksi metformin + kunyit harus KUNING"
body=$(curl -sS "$BASE/rest/v1/rpc/codex_interaction?p_flora_id=sp-kunyit&p_drug=Metformin" -H "apikey: $KEY")
check "level KUNING" '"level":"KUNING"' "$body"

echo "5. Flora toksik + obat apa pun harus MERAH"
body=$(curl -sS "$BASE/rest/v1/rpc/codex_interaction?p_flora_id=sp-kecubung&p_drug=Parasetamol" -H "apikey: $KEY")
check "level MERAH untuk kecubung" '"level":"MERAH"' "$body"

echo "6. Edge function ai-scan"
body=$(curl -sS "$BASE/functions/v1/ai-scan" -H "apikey: $KEY")
check "health check" 'nusaflora-ai-scan' "$body"

echo "7. Pipeline 7 agen (selftest, tanpa audit log)"
body=$(curl -sS "$BASE/functions/v1/ai-scan?selftest=Sambiloto&drug=Warfarin" -H "apikey: $KEY")
check "7 agen lengkap" '"agent":"Detektor Hoax"' "$body"
check "verdict MERAH" '"verdict":"MERAH"' "$body"

echo "8. Hint tak dikenal tidak boleh menebak flora lain"
body=$(curl -sS "$BASE/functions/v1/ai-scan?selftest=Bunga%20Nirwana" -H "apikey: $KEY")
check "species null" '"species":null' "$body"

echo
if [ "$FAILED" -eq 0 ]; then
  echo "Semua pemeriksaan lulus."
else
  echo "Ada pemeriksaan yang gagal."
fi
exit "$FAILED"
