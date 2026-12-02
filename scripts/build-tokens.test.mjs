import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  flattenTokens,
  toCssVariables,
  toTsModule,
  toDartModule,
  buildArtifacts,
} from "./build-tokens.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const SAMPLE = {
  color: {
    primary: { $value: "#0B3D2E", $type: "color" },
    accent: { $value: "#C9A86A", $type: "color" },
  },
  spacing: { $type: "dimension", sm: { $value: "8px" }, md: { $value: "16px" } },
};

test("flattenTokens inherits group-level $type", () => {
  const flat = flattenTokens(SAMPLE);
  const sm = flat.find((t) => t.path.join(".") === "spacing.sm");
  assert.ok(sm);
  assert.equal(sm.type, "dimension");
  assert.equal(sm.value, "8px");
});

test("flattenTokens ignores metadata keys", () => {
  const flat = flattenTokens({ ...SAMPLE, $schema: "x", $description: "y" });
  assert.equal(flat.length, 4);
});

test("flattenTokens skips composite values rather than emitting [object Object]", () => {
  const flat = flattenTokens({ color: { c: { $value: { r: 1 }, $type: "color" } } });
  assert.deepEqual(flat, []);
});

test("toCssVariables emits prefixed custom properties", () => {
  const css = toCssVariables(flattenTokens(SAMPLE));
  assert.match(css, /--nf-color-primary: #0B3D2E;/);
  assert.match(css, /--nf-spacing-md: 16px;/);
  assert.match(css, /AUTO-GENERATED/);
});

test("toTsModule produces valid, resolvable source", () => {
  const ts = toTsModule(flattenTokens(SAMPLE), { count: 4, version: "1.0.0" });
  assert.match(ts, /"color\.primary": \{"value":"#0B3D2E","type":"color"\}/);
  assert.match(ts, /export function token\(/);
});

test("toDartModule converts hex colours to ARGB", () => {
  const dart = toDartModule(flattenTokens(SAMPLE));
  assert.match(dart, /static const Color colorPrimary = Color\(0xFF0B3D2E\);/);
  assert.match(dart, /static const double spacingMd = 16;/);
});

test("real tokens.json compiles deterministically", () => {
  const a = buildArtifacts();
  const b = buildArtifacts();
  assert.deepEqual(a.files, b.files);
  assert.ok(a.meta.count >= 20, `expected >=20 tokens, got ${a.meta.count}`);
});

test("committed token artefacts are in sync with tokens.json", () => {
  const { files } = buildArtifacts();
  const targets = {
    css: join(ROOT, "src/app/tokens.css"),
    ts: join(ROOT, "src/theme/tokens.ts"),
    dart: join(ROOT, "flutter_app/lib/theme/tokens.g.dart"),
  };
  for (const [kind, path] of Object.entries(targets)) {
    assert.ok(existsSync(path), `missing generated file ${path}`);
    assert.equal(
      readFileSync(path, "utf8"),
      files[kind],
      `${path} is stale — run npm run tokens:build`,
    );
  }
});

test("tokens.json is valid W3C DTCG (no primitive group values)", () => {
  const raw = JSON.parse(
    readFileSync(join(ROOT, "design-tokens/tokens.json"), "utf8"),
  );
  for (const t of flattenTokens(raw)) {
    assert.ok(!String(t.value).includes("[object"), `bad token ${t.path.join(".")}`);
    assert.ok(["color", "dimension", "fontFamily", "shadow", "string", null].includes(t.type));
  }
});
