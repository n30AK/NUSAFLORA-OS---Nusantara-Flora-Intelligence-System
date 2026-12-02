import type { NextRequest } from "next/server";
import { ok, handle } from "@/lib/api/respond";
import { SESSION_COOKIE, sessionAccount } from "@/lib/services/account-service";

export const dynamic = "force-dynamic";

/** GET /api/akun/saya — siapa yang sedang masuk, atau `null`. */
export async function GET(req: NextRequest) {
  return handle(async () => {
    const token = req.cookies.get(SESSION_COOKIE)?.value ?? "";
    const account = token ? await sessionAccount(token) : null;
    return ok({ akun: account });
  });
}
