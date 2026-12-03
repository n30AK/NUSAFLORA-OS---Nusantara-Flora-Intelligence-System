import { describe, expect, it } from "vitest";
import {
  CERTIFICATE_DISCLAIMER,
  STANDARDS,
  certificatePayload,
  hashPayload,
  issueFloraCertificate,
  issueRecipeCertificate,
  listIssuableSubjects,
  verifyCertificate,
} from "./certification";
import { FLORA } from "./flora";
import { RECIPES } from "./recipes";

const FIXED = new Date("2026-12-01T00:00:00.000Z");

describe("digital provenance certificate", () => {
  it("carries all nine Nagoya Art. 17(4) IRCC fields", () => {
    const cert = issueFloraCertificate("sp-sambiloto", FIXED);
    // The nine minimum fields, by name.
    expect(cert.ircc.issuingAuthority).toBeTruthy();
    expect(cert.ircc.dateOfIssuance).toBe("2026-12-01T00:00:00.000Z");
    expect(cert.ircc.provider).toBeTruthy();
    expect(cert.ircc.uniqueIdentifier).toBe(cert.certificateNo);
    expect(cert.ircc.picHolder).toBeTruthy();
    expect(cert.ircc.subjectMatter).toContain("Andrographis paniculata");
    expect(typeof cert.ircc.matConfirmed).toBe("boolean");
    expect(typeof cert.ircc.picConfirmed).toBe("boolean");
    expect(["commercial", "non_commercial", "both"]).toContain(
      cert.ircc.useType,
    );
  });

  it("never claims to be a national authority", () => {
    const cert = issueFloraCertificate("sp-kunyit", FIXED);
    expect(cert.ircc.issuingAuthority).toContain("bukan otoritas nasional");
    expect(cert.disclaimer).toContain("bukan izin resmi negara");
  });

  it("is honest about MAT and PIC not being in place", () => {
    const cert = issueFloraCertificate("sp-kelor", FIXED);
    expect(cert.ircc.matConfirmed).toBe(false);
    expect(cert.ircc.picConfirmed).toBe(false);
  });

  it("lists only standards that actually exist", () => {
    const cert = issueFloraCertificate("sp-sambiloto", FIXED);
    expect(cert.standards).toEqual([...STANDARDS]);
    expect(cert.standards.join(" ")).toContain("Nagoya Protocol Art. 17(4)");
    expect(cert.standards.join(" ")).toContain("WIPO GRATK");
  });

  it("is deterministic for a fixed date", () => {
    const a = issueFloraCertificate("sp-pala", FIXED);
    const b = issueFloraCertificate("sp-pala", FIXED);
    expect(a.contentHash).toBe(b.contentHash);
    expect(a.certificateNo).toBe(b.certificateNo);
  });

  it("produces a 64-character hex content hash", () => {
    const cert = issueFloraCertificate("sp-temulawak", FIXED);
    expect(cert.contentHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("verifies clean and detects tampering", () => {
    const cert = issueFloraCertificate("sp-sirih", FIXED);
    expect(verifyCertificate(cert).valid).toBe(true);

    const tampered = {
      ...cert,
      subject: { ...cert.subject, label: "Dipalsukan" },
    };
    const result = verifyCertificate(tampered);
    expect(result.valid).toBe(false);
    expect(result.actual).toBe(cert.contentHash);
  });

  it("detects tampering with the Nagoya fields specifically", () => {
    const cert = issueFloraCertificate("sp-cendana", FIXED);
    const tampered = {
      ...cert,
      ircc: { ...cert.ircc, provider: "Perusahaan Asing" },
    };
    expect(verifyCertificate(tampered).valid).toBe(false);
  });

  it("hashPayload is stable regardless of key order", () => {
    expect(hashPayload({ a: 1, b: 2 })).toBe(hashPayload({ b: 2, a: 1 }));
    expect(hashPayload({ a: [1, 2] })).not.toBe(hashPayload({ a: [2, 1] }));
  });

  it("warns on toxic species without refusing to certify provenance", () => {
    const cert = issueFloraCertificate("sp-kecubung", FIXED);
    expect(cert.warnings.join(" ")).toContain("beracun");
    expect(cert.status).toBe("active");
  });

  it("warns on protected species", () => {
    const cert = issueFloraCertificate("sp-anggrek-bulan", FIXED);
    expect(cert.warnings.join(" ")).toContain("dilindungi");
  });

  it("records evidence with an evidence tier summary", () => {
    const cert = issueFloraCertificate("sp-sambiloto", FIXED);
    expect(cert.evidence.length).toBeGreaterThan(0);
    expect(cert.evidenceSummary.total).toBe(cert.evidence.length);
    expect(cert.evidenceSummary.highestTier).toBeGreaterThanOrEqual(1);
    expect(Object.keys(cert.evidenceSummary.tiers).length).toBeGreaterThan(0);
  });

  it("states the country of origin for GRATK disclosure", () => {
    const cert = issueFloraCertificate("sp-pandanwangi", FIXED);
    expect(cert.gratkDisclosure).toContain("Negara asal: Indonesia");
    expect(cert.gratkDisclosure).toContain("WIPO GRATK");
  });

  it("issues one certificate per flora taxon and per recipe", () => {
    for (const f of FLORA) {
      const cert = issueFloraCertificate(f.id, FIXED);
      expect(cert.subject.id).toBe(f.id);
      expect(cert.verifyPath).toBe(`/sertifikat/cert-${f.id}`);
    }
    for (const r of RECIPES) {
      const cert = issueRecipeCertificate(r.id, FIXED);
      expect(cert.subject.kind).toBe("recipe");
      expect(verifyCertificate(cert).valid).toBe(true);
    }
  });

  it("blocks a recipe claim by surfacing its traditional status", () => {
    const cert = issueRecipeCertificate("res-jampi-watuk", FIXED);
    expect(cert.warnings.join(" ")).toMatch(/tradisional/i);
    expect(cert.subject.provider).toContain("Surakarta");
  });

  it("exposes a subject list for the UI", () => {
    const subjects = listIssuableSubjects();
    expect(subjects.length).toBe(FLORA.length + RECIPES.length);
    expect(subjects.some((s) => s.kind === "flora")).toBe(true);
    expect(subjects.some((s) => s.kind === "recipe")).toBe(true);
  });

  it("keeps the payload free of the hash itself (no circularity)", () => {
    const cert = issueFloraCertificate("sp-kopi-arabika", FIXED);
    const payload = certificatePayload(cert);
    expect(JSON.stringify(payload)).not.toContain(cert.contentHash);
  });

  it("documents the disclaimer text used on the UI", () => {
    expect(CERTIFICATE_DISCLAIMER).toContain("Nagoya Protocol");
    expect(CERTIFICATE_DISCLAIMER).toContain("SHA-256");
  });
});
