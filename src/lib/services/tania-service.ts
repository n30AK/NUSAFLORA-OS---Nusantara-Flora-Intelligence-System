/**
 * NUSA-TANIA — market intelligence for farmers (e-Charak/NMPB style).
 *
 * Prices are *seeded synthetic reference prices* (Rp/kg) clearly labelled in the
 * UI as demo data. The service computes deterministic aggregates so charts and
 * tests are stable. A production deployment swaps `getPriceSeries` for the
 * Bapanas/BI price feed behind the same interface.
 */

export interface CommodityPrice {
  readonly id: string;
  readonly name: string;
  readonly grade: string;
  readonly region: string;
  readonly price: number;
  readonly previous: number;
  readonly unit: "kg";
  readonly updatedAt: string;
}

export interface PricePoint {
  readonly date: string;
  readonly price: number;
}

const SEED: readonly CommodityPrice[] = [
  { id: "kunyit", name: "Kunyit", grade: "A (kering)", region: "Jawa Tengah", price: 8000, previous: 7620, unit: "kg", updatedAt: "2026-11-30T02:00:00.000Z" },
  { id: "jahe-merah", name: "Jahe Merah", grade: "A (segar)", region: "Jawa Tengah", price: 12500, previous: 12250, unit: "kg", updatedAt: "2026-11-30T02:00:00.000Z" },
  { id: "sambiloto", name: "Sambiloto", grade: "Kering daun", region: "Jawa Timur", price: 34000, previous: 35200, unit: "kg", updatedAt: "2026-11-30T02:00:00.000Z" },
  { id: "temulawak", name: "Temulawak", grade: "A (kering)", region: "Jawa Tengah", price: 9600, previous: 9600, unit: "kg", updatedAt: "2026-11-30T02:00:00.000Z" },
  { id: "kopi-arabika", name: "Kopi Arabika", grade: "Green bean", region: "Jawa Timur", price: 68000, previous: 65500, unit: "kg", updatedAt: "2026-11-30T02:00:00.000Z" },
  { id: "kelor", name: "Kelor (daun kering)", grade: "Serbuk", region: "NTT", price: 25000, previous: 26800, unit: "kg", updatedAt: "2026-11-30T02:00:00.000Z" },
];

export function listPrices(): readonly CommodityPrice[] {
  return SEED;
}

export function changePercent(p: CommodityPrice): number {
  if (p.previous === 0) return 0;
  return Number((((p.price - p.previous) / p.previous) * 100).toFixed(1));
}

export function formatRupiah(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

/**
 * Deterministic 14-day series derived from the latest price using a seeded
 * pseudo-random walk (LCG). Stable for a given commodity id.
 */
export function getPriceSeries(id: string, days = 14): readonly PricePoint[] {
  const commodity = SEED.find((c) => c.id === id);
  if (!commodity) return [];
  const span = Math.min(Math.max(days, 2), 90);
  let seed = 0;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const series: PricePoint[] = [];
  const end = new Date("2026-11-30T00:00:00.000Z");
  for (let i = span - 1; i >= 0; i -= 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const swing = ((seed % 1000) / 1000 - 0.5) * 0.045;
    const drift = (i / span) * -0.02;
    const price = Math.round((commodity.price * (1 + swing + drift)) / 100) * 100;
    const d = new Date(end);
    d.setUTCDate(d.getUTCDate() - i);
    series.push({ date: d.toISOString().slice(0, 10), price: Math.max(price, 1000) });
  }
  series[series.length - 1] = { date: "2026-11-30", price: commodity.price };
  return series;
}

export interface ContractOffer {
  readonly id: string;
  readonly buyer: string;
  readonly commodityId: string;
  readonly volumeKg: number;
  readonly pricePerKg: number;
  readonly grade: string;
  readonly deadline: string;
  readonly escrow: boolean;
}

export const CONTRACT_OFFERS: readonly ContractOffer[] = [
  { id: "KT-001", buyer: "PT Herbal Nusantara", commodityId: "sambiloto", volumeKg: 500, pricePerKg: 35000, grade: "Kering daun, kadar air ≤10%", deadline: "2026-12-20", escrow: true },
  { id: "KT-002", buyer: "Koperasi Rempah Nusantara", commodityId: "kunyit", volumeKg: 1000, pricePerKg: 8200, grade: "A kering", deadline: "2026-12-15", escrow: true },
  { id: "KT-003", buyer: "PT Jamu Sehat Bersama", commodityId: "jahe-merah", volumeKg: 750, pricePerKg: 12800, grade: "A segar", deadline: "2026-12-28", escrow: false },
];

export function offersFor(commodityId: string): readonly ContractOffer[] {
  return CONTRACT_OFFERS.filter((o) => o.commodityId === commodityId);
}

/** Simple honest settlement estimate: volume × price − 0% platform fee. */
export function estimatePayout(offer: ContractOffer): {
  gross: number;
  fee: number;
  net: number;
} {
  const gross = offer.volumeKg * offer.pricePerKg;
  const fee = 0; // platform takes no fee for smallholders (policy)
  return { gross, fee, net: gross - fee };
}
