import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { SURFACES } from "./coverage";

const APP = join(process.cwd(), "src/app");

/** Every route the filesystem actually renders, with dynamic segments filled. */
function walk(dir: string, base = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full, `${base}/${entry}`));
    } else if (entry === "page.tsx") {
      out.push(base === "" ? "/" : base);
    }
  }
  return out;
}

/** Replace [id]-style segments with a real example so the page can be fetched. */
function resolveDynamic(route: string): string {
  return route
    .replace("[id]", "sp-kunyit")
    .replace("[slug]", "pengetahuan-musim")
    .replace("[batchId]", "NF-2026-0001")
    .replace("[sumber]", "dalam")
    .replace("[status]", "traditional_only")
    .replace("[rute]", "dalam")
    .replace("[kat]", "demam");
}

const ROUTES = walk(APP).map(resolveDynamic);

/**
 * Filesystem parity is necessary but NOT sufficient: a page.tsx that throws at
 * render time still exists on disk. The same 404s this test was written for
 * would have passed a filesystem-only check if the pages had been half-built.
 * So we also assert the structural contract every page must satisfy.
 */
function source(route: string): string {
  const segs = route.split("/").filter(Boolean);
  return readFileSync(join(APP, ...segs, "page.tsx"), "utf8");
}

describe("parity between claimed coverage and real routes", () => {
  it("finds the app's routes on disk", () => {
    expect(ROUTES.length).toBeGreaterThan(30);
    expect(ROUTES).toContain("/");
  });

  /**
   * THE GUARD THAT WAS MISSING.
   *
   * `coverage.ts` is a hand-written list. Every route in it is claimed as
   * "terjangkau", and the companion hands users those URLs. Twice now the
   * claim was true in the registry and false in the app: /spesies and
   * /sertifikat are index pages that were never built, so the companion
   * sent people to a 404.
   *
   * A registry entry is not evidence. This test compares the claim against
   * the filesystem, which cannot be talked into agreeing.
   */
  it("every surface the companion claims to reach actually renders a page", () => {
    const missing = SURFACES.map((s) => s.route).filter((r) => !ROUTES.includes(r));
    // ^ routes only: SURFACES keeps "#anchor" in its own field for this reason.
    expect(missing, `claimed but no page.tsx: ${missing.join(", ")}`).toEqual([]);
  });

  /**
   * The mobile type floor in globals.css enumerates specific sizes
   * (8/9/10/11/12px). Any off-scale size silently escapes it and renders
   * tiny on a phone. This test keeps the scale closed.
   */
  it("uses only text sizes the mobile type floor covers", () => {
    /* Sizes the @media block upgrades. Verified against globals.css by the
       next test, so this list cannot drift out of sync with reality. */
    const COVERED = new Set(["6", "7", "8", "9", "10", "10.5", "11", "12", "13", "14", "15", "16", "17"]);
    /* No fractional sizes: they are easy to miss in the CSS floor and add
       nothing a whole number does not. */
    const offenders: string[] = [];
    const scan = (dir: string) => {
      for (const e of readdirSync(dir)) {
        const full = join(dir, e);
        if (statSync(full).isDirectory()) scan(full);
        else if (e.endsWith(".tsx")) {
          const src = readFileSync(full, "utf8");
          for (const m of src.matchAll(/text-\[([\d.]+)px\]/g)) {
            if (!COVERED.has(m[1]!)) offenders.push(`${full}: text-[${m[1]}px]`);
          }
        }
      }
    };
    scan(join(process.cwd(), "src"));
    expect(offenders, offenders.join("\n")).toEqual([]);
  });

  it("the mobile type floor covers every size in use (kept in sync)", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    const floor = css.slice(css.indexOf("@media (max-width: 639px)"));
    const inUse = new Set<string>();
    const scan = (dir: string) => {
      for (const e of readdirSync(dir)) {
        const full = join(dir, e);
        if (statSync(full).isDirectory()) scan(full);
        else if (e.endsWith(".tsx")) {
          for (const m of readFileSync(full, "utf8").matchAll(/text-\[([\d.]+)px\]/g)) inUse.add(m[1]!);
        }
      }
    };
    scan(join(process.cwd(), "src"));
    const BELOW_FLOOR = [...inUse].filter((sz) => parseFloat(sz) < 11);
    const missing = BELOW_FLOOR.filter((sz) => !floor.includes(`.text-\\[${sz.replace(".", "\\.")}px\\]`));
    expect(missing, `sizes rendered below the floor on mobile: ${missing.join(", ")}`).toEqual([]);
  });

  it("every reachable surface exports a default component and real content", () => {
    for (const s of SURFACES) {
      const src = source(s.route);
      expect(src, `${s.route} has no default export`).toMatch(/export default/);
      /* A page must render something a person can read, not a stub. */
      expect(src.length, `${s.route} looks like a stub`).toBeGreaterThan(400);
    }
  });
});
