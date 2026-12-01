#!/usr/bin/env node
/**
 * Snapshot Codex NUSAFLORA OS ke JSON.
 *
 * Kenapa ada: migrasi repo memuat DDL + seed starter, sedangkan dataset
 * produksi (flora, sitasi, naskah, resep) terus bertambah lewat kurasi.
 * Skrip ini membuat backup yang bisa dipulihkan dan dibandingkan antar waktu.
 *
 * Pakai:
 *   SUPABASE_URL=https://emewanoimhpualuegduw.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY=... \
 *   node tools/export_codex.mjs > snapshots/codex.json
 *
 * Butuh service_role karena beberapa tabel (PUSAKA non-publik) sengaja
 * tidak dapat dibaca anon. Jangan pernah commit kunci ini.
 */

const URL_BASE = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!URL_BASE || !KEY) {
  console.error(
    'Set SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY lebih dulu.\n' +
      'Contoh: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node tools/export_codex.mjs',
  );
  process.exit(1);
}

const TABLES = [
  'flora_taxa',
  'citations',
  'flora_citations',
  'manuscripts',
  'manuscript_recipes',
  'farming_practices',
  'digital_certificates',
  'peer_reviews',
  'pusaka_knowledge',
  'species_core',
  'kingdom_medika',
  'kingdom_venenum',
  'toxicology',
  'stores',
  'tania_market_price',
  'erp_product',
];

async function fetchTable(table) {
  const res = await fetch(`${URL_BASE}/rest/v1/${table}?select=*&limit=10000`, {
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
    },
  });
  if (!res.ok) {
    throw new Error(`${table}: HTTP ${res.status} ${await res.text()}`);
  }
  return res.json();
}

const snapshot = {
  exported_at: new Date().toISOString(),
  source: URL_BASE,
  tables: {},
  counts: {},
};

for (const table of TABLES) {
  try {
    const rows = await fetchTable(table);
    snapshot.tables[table] = rows;
    snapshot.counts[table] = rows.length;
  } catch (err) {
    snapshot.counts[table] = `ERROR: ${err.message}`;
  }
}

process.stdout.write(JSON.stringify(snapshot, null, 2) + '\n');
