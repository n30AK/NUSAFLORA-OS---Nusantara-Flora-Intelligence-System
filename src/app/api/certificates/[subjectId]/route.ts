import { fail, handle, ok } from "@/lib/api/respond";
import { FLORA_BY_ID, RECIPES } from "@/lib/codex";
import {
  certificatePayload,
  issueFloraCertificate,
  issueRecipeCertificate,
  verifyCertificate,
} from "@/lib/codex/certification";

/**
 * GET /api/certificates/:subjectId
 *
 * Returns the canonical certificate payload plus the hash, so a third party can
 * verify provenance without trusting any UI. `?verify=1` recomputes the hash
 * server-side and reports whether it matches.
 *
 * The certificate is deterministic (fixed issuance epoch), so a hash published
 * in a patent filing, an export declaration, or a paper stays valid.
 */

const EPOCH = new Date("2026-12-01T00:00:00.000Z");

export function GET(
  request: Request,
  { params }: { params: Promise<{ subjectId: string }> },
) {
  return handle(async () => {
    const { subjectId } = await params;
    const key = subjectId.replace(/^cert-/, "");
    const url = new URL(request.url);
    const withVerify = url.searchParams.get("verify") === "1";

    const cert = FLORA_BY_ID[key]
      ? issueFloraCertificate(key, EPOCH)
      : RECIPES.some((r) => r.id === key)
        ? issueRecipeCertificate(key, EPOCH)
        : null;

    if (!cert) {
      return fail("NOT_FOUND", `Sertifikat untuk subjek "${subjectId}" tidak ditemukan.`);
    }

    return ok({
      certificate: cert,
      payload: certificatePayload(cert),
      hash: cert.contentHash,
      verification: withVerify ? verifyCertificate(cert) : undefined,
      verifyUrl: `${url.origin}/api/certificates/${key}?verify=1`,
      humanReadable: `${url.origin}${cert.verifyPath}`,
      notice:
        "Sertifikat provenans digital NUSAFLORA; selaras IRCC Nagoya Art. 17(4) tetapi bukan izin resmi negara.",
    });
  });
}
