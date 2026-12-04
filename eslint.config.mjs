import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-console": ["warn", { allow: ["warn", "error", "info"] }],
      eqeqeq: ["error", "smart"],
      "prefer-const": "error",
      "no-var": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    /*
     * Keluaran OpenNext/Cloudflare (5+ MB bundel Worker). Tanpa ini eslint
     * memeriksa bundel hasil build dan kehabisan memori (OOM) — bukan
     * masalah kode, tetapi tetap membuat `npm run lint` gagal tanpa pesan
     * yang berguna.
     */
    ".open-next/**",
    ".wrangler/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    "node_modules/**",
    "flutter_app/**",
    "prototype/**",
  ]),
]);

export default eslintConfig;
