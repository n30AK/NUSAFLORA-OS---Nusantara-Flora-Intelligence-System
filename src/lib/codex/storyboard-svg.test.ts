import { describe, expect, it } from "vitest";
import { SVG_BIDIKAN } from "./storyboard-svg";
import { BIDIKAN } from "./storyboard";

describe("diagram papan cerita", () => {
  it("has one diagram for every shot, keyed to real shot ids", () => {
    for (const b of BIDIKAN) {
      expect(SVG_BIDIKAN[b.id], `no diagram for ${b.id}`).toBeTruthy();
    }
    expect(Object.keys(SVG_BIDIKAN)).toHaveLength(BIDIKAN.length);
  });

  it("is well-formed enough to render: one <svg>, closed tags, a viewBox", () => {
    for (const svg of Object.values(SVG_BIDIKAN)) {
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg.trimEnd().endsWith("</svg>")).toBe(true);
      expect(svg).toContain('viewBox="0 0 400 300"');
      expect((svg.match(/<svg/g) ?? []).length).toBe(1);
      expect(svg).not.toContain("${");
    }
  });

  it("carries the shot number and its duration in the frame", () => {
    expect(SVG_BIDIKAN["siapkan-lahan"]).toContain("BIDIKAN 1");
    expect(SVG_BIDIKAN["siapkan-lahan"]).toContain("00:45");
    expect(SVG_BIDIKAN["panen-rimpang"]).toContain("BIDIKAN 2");
    expect(SVG_BIDIKAN["panen-rimpang"]).toContain("00:40");
    expect(SVG_BIDIKAN["racik-jamu"]).toContain("BIDIKAN 3");
    expect(SVG_BIDIKAN["racik-jamu"]).toContain("01:00");
  });

  it("contains no scripts, links, or remote references", () => {
    for (const svg of Object.values(SVG_BIDIKAN)) {
      expect(svg).not.toMatch(/<script/i);
      expect(svg).not.toMatch(/<a\s/i);
      expect(svg).not.toMatch(/href\s*=/i);
      /* xmlns is a namespace identifier, not a fetch. It is required. */
      const tanpaNamespace = svg.replace(
        'xmlns="http://www.w3.org/2000/svg"',
        "",
      );
      expect(tanpaNamespace).not.toMatch(/https?:\/\//i);
      expect(svg).not.toMatch(/<image/i);
      expect(svg).not.toMatch(/on\w+\s*=/i);
    }
  });

  it("spells out the dosing note on the recipe shot, so it is read not guessed", () => {
    expect(SVG_BIDIKAN["racik-jamu"]).toContain("2 gelas");
    expect(SVG_BIDIKAN["racik-jamu"]).toContain("10 menit");
    expect(SVG_BIDIKAN["racik-jamu"]).toMatch(/bukan pengganti obat dokter/);
  });

  it("states the number of seedlings on the planting shot", () => {
    expect(SVG_BIDIKAN["siapkan-lahan"]).toContain("5 rimpang bibit");
  });
});
