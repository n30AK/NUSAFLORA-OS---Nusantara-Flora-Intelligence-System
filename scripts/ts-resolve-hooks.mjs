/**
 * Hook resolusi untuk `scripts/ts-resolve.mjs`. Lihat berkas itu untuk alasannya.
 */
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve as resolvePath } from "node:path";

const SRC = resolvePath(dirname(fileURLToPath(import.meta.url)), "..", "src");

/** Berkas tujuan untuk sebuah spesifier yang belum punya ekstensi. */
function withExtension(basePath) {
  for (const ext of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const candidate = basePath + ext;
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function toUrl(filePath) {
  return pathToFileURL(filePath).href;
}

export async function resolve(specifier, context, nextResolve) {
  // 1. Alias `@/…` → `src/…`.
  if (specifier.startsWith("@/")) {
    const base = resolvePath(SRC, specifier.slice(2));
    const found = existsSync(base) ? base : withExtension(base);
    if (found) return { url: toUrl(found), shortCircuit: true };
  }

  // 2. Impor relatif tanpa ekstensi, dari dalam `src/`.
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const parentDir = dirname(fileURLToPath(context.parentURL));
    const base = resolvePath(parentDir, specifier);
    if (!existsSync(base)) {
      const found = withExtension(base);
      if (found) return { url: toUrl(found), shortCircuit: true };
    }
  }

  return nextResolve(specifier, context);
}
