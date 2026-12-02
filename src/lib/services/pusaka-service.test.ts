import { beforeEach, describe, expect, it } from "vitest";
import {
  ABS_POLICY,
  addRecord,
  createRecord,
  getRecord,
  listRecords,
  resetRecordsForTests,
  validateRecordInput,
  verifyProofChain,
  verifyRecord,
  type CreateRecordInput,
} from "./pusaka-service";

const VALID: CreateRecordInput = {
  title: "Ramuan Kunyit Asam untuk Pegal",
  community: "KWT Sari Tani",
  region: "Kediri, Jawa Timur",
  lat: -7.8167,
  lng: 112.0167,
  knowledgeKeeper: "Mbah Sri",
  fpicDoc: "FPIC-2026-KEDIRI-014",
  communityPercent: 40,
  researchPercent: 35,
  statePercent: 25,
  sensitivity: "customary",
};

beforeEach(() => resetRecordsForTests());

describe("validateRecordInput", () => {
  it("accepts a valid submission", () => {
    expect(validateRecordInput(VALID).ok).toBe(true);
  });

  it("rejects a benefit-sharing total that is not 100%", () => {
    const res = validateRecordInput({ ...VALID, statePercent: 10 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join(" ")).toMatch(/100%/);
  });

  it("enforces the 30% minimum community share", () => {
    const res = validateRecordInput({
      ...VALID,
      communityPercent: 20,
      researchPercent: 50,
      statePercent: 30,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join(" ")).toMatch(/minimal 30%/);
  });

  it("rejects missing FPIC documents", () => {
    const res = validateRecordInput({ ...VALID, fpicDoc: "x" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join(" ")).toMatch(/FPIC/);
  });

  it("rejects out-of-range GPS", () => {
    const res = validateRecordInput({ ...VALID, lat: 200 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join(" ")).toMatch(/Koordinat/);
  });

  it("rejects negative or >100 percentages", () => {
    const res = validateRecordInput({
      ...VALID,
      communityPercent: -5,
      researchPercent: 80,
      statePercent: 25,
    });
    expect(res.ok).toBe(false);
  });
});

describe("createRecord", () => {
  it("creates a submitted record with a verifiable proof chain", () => {
    const rec = createRecord(VALID, new Date("2026-03-01T00:00:00.000Z"));
    expect(rec.id).toMatch(/^PUSAKA-2026-/);
    expect(rec.registry).toBe("submitted");
    expect(rec.fpic).toBe("pending");
    expect(rec.proofChain).toHaveLength(3);
    expect(verifyProofChain(rec)).toBe(true);
    expect(rec.evidenceHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("hashes but never stores the raw FPIC document", () => {
    const rec = createRecord(VALID);
    expect(rec.fpicDocHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(rec)).not.toContain(VALID.fpicDoc);
  });

  it("throws on invalid input", () => {
    expect(() => createRecord({ ...VALID, communityPercent: 5 })).toThrow(/Validasi/);
  });

  it("is deterministic except for identity fields", () => {
    const a = createRecord(VALID, new Date("2026-03-01T00:00:00.000Z"));
    const b = createRecord(VALID, new Date("2026-03-01T00:00:00.000Z"));
    expect(a.evidenceHash).toBe(b.evidenceHash);
    expect(a.proofChain).toEqual(b.proofChain);
  });
});

describe("verifyRecord", () => {
  it("moves submitted → verified and grants FPIC", () => {
    const rec = createRecord(VALID);
    const verified = verifyRecord(rec, "BRIN Curator", "verified");
    expect(verified.registry).toBe("verified");
    expect(verified.fpic).toBe("granted");
    expect(verified.verifiedBy).toBe("BRIN Curator");
  });

  it("rejects only from the submitted state", () => {
    const rec = verifyRecord(createRecord(VALID), "BRIN Curator", "verified");
    expect(() => verifyRecord(rec, "BRIN Curator", "verified")).toThrow(/tidak sah/);
  });

  it("requires a verifier name", () => {
    expect(() => verifyRecord(createRecord(VALID), "ab", "verified")).toThrow(/verifikator/);
  });
});

describe("record store", () => {
  it("ships seeded records covering published, verified and submitted", () => {
    const states = new Set(listRecords().map((r) => r.registry));
    expect(states.has("published")).toBe(true);
    expect(states.has("verified")).toBe(true);
    expect(states.has("submitted")).toBe(true);
  });

  it("all seeded proof chains verify", () => {
    for (const r of listRecords()) expect(verifyProofChain(r), r.id).toBe(true);
  });

  it("adds and retrieves records", () => {
    const rec = createRecord(VALID);
    addRecord(rec);
    expect(getRecord(rec.id)?.id).toBe(rec.id);
  });

  it("exposes an explicit ABS policy", () => {
    expect(ABS_POLICY.minimumCommunityShare).toBe(30);
    expect(ABS_POLICY.legalBasis).toContain("UU 11/2013 (Nagoya)");
  });
});
