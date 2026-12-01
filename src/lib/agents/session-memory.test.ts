import { describe, expect, it } from "vitest";
import {
  EMPTY_MEMORY,
  MAX_TURNS,
  clearMemory,
  isAnaphoric,
  loadMemory,
  remember,
  resolveReference,
  saveMemory,
  type SessionMemory,
} from "./session-memory";
import { askCompanion, askWithMemory } from "./companion";

describe("ingatan sesi — rujukan tanpa model bahasa", () => {
  it("resolves 'nya' to the last entity", () => {
    const m = remember(EMPTY_MEMORY, "apa itu kunyit", {
      kind: "spesies",
      entityId: "sp-kunyit",
      entityLabel: "Kunyit",
    });
    expect(resolveReference("bagaimana menanamnya?", m)).toMatch(/kunyit/i);
  });

  it("leaves a self-contained question untouched", () => {
    const m: SessionMemory = {
      turns: [],
      lastEntityId: "sp-kunyit",
      lastEntityLabel: "Kunyit",
    };
    const q = "apa itu sambiloto";
    expect(resolveReference(q, m)).toBe(q);
  });

  it("does nothing when there is no memory yet", () => {
    expect(resolveReference("bagaimana menanamnya?", EMPTY_MEMORY)).toBe(
      "bagaimana menanamnya?",
    );
  });

  it("answers a follow-up that would otherwise fail", () => {
    const m: SessionMemory = {
      turns: [],
      lastEntityId: "sp-cendana",
      lastEntityLabel: "Cendana",
    };
    // "bibitnya" alone is meaningless without knowing what "nya" refers to.
    const bare = askCompanion("di mana membeli bibitnya?");
    const withMem = askWithMemory("di mana membeli bibitnya?", m);
    expect(bare.kind).toBe("tidak-diketahui");
    expect(withMem.kind).toBe("spesies");
    expect(withMem.text).toMatch(/Cendana/);
  });

  it("does not degrade a follow-up that already makes sense", () => {
    const m: SessionMemory = {
      turns: [],
      lastEntityId: "sp-cendana",
      lastEntityLabel: "Cendana",
    };
    // Resolves to "bagaimana menanam Cendana" → the species monograph,
    // which is more specific than the generic cultivation page.
    const a = askCompanion("bagaimana menanamnya?");
    expect(a.kind).toBe("navigasi"); // bare question still works alone
    expect(askWithMemory("bagaimana menanamnya?", m).text).toMatch(/Cendana/);
  });

  it("caps stored turns so memory cannot grow unbounded", () => {
    let m = EMPTY_MEMORY;
    for (let i = 0; i < 20; i++) {
      m = remember(m, `q${i}`, { kind: "spesies", entityId: `sp-${i}`, entityLabel: `S${i}` });
    }
    expect(m.turns.length).toBe(MAX_TURNS);
    expect(m.lastEntityLabel).toBe("S19");
  });

  it("keeps the last entity when a later turn matched nothing", () => {
    let m = remember(EMPTY_MEMORY, "apa itu kunyit", {
      kind: "spesies",
      entityId: "sp-kunyit",
      entityLabel: "Kunyit",
    });
    m = remember(m, "selamat pagi", { kind: "sapaan" });
    expect(m.lastEntityLabel).toBe("Kunyit");
  });

  it("stores only what can be restated without interpretation", () => {
    const m = remember(EMPTY_MEMORY, "saya demam", { kind: "gejala" });
    const turn = m.turns[0]!;
    // No diagnosis field exists; only an entity id and a label.
    expect(Object.keys(turn).sort()).toEqual(["entityId", "entityLabel", "kind", "q"]);
    expect(turn.entityLabel).toBeNull();
  });

  it("recognises anaphora but not ordinary sentences", () => {
    expect(isAnaphoric("bagaimana menanamnya?")).toBe(true);
    expect(isAnaphoric("apa itu tumbuhan itu")).toBe(true);
    expect(isAnaphoric("apa itu sambiloto")).toBe(false);
  });

  it("survives storage being unavailable", () => {
    // jsdom-free environment: these must be no-ops, never throws.
    expect(() => saveMemory(EMPTY_MEMORY)).not.toThrow();
    expect(() => clearMemory()).not.toThrow();
    expect(loadMemory()).toEqual(EMPTY_MEMORY);
  });

  it("never sends memory to a server — it is sessionStorage only", () => {
    // Guard against a future refactor silently introducing persistence.
    const src = readSrc();
    expect(src).toMatch(/sessionStorage/);
    expect(src).not.toMatch(/localStorage|fetch\(|supabase/i);
  });
});

function readSrc(): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require("node:fs") as typeof import("node:fs");
  return fs.readFileSync("src/lib/agents/session-memory.ts", "utf8");
}
