#!/usr/bin/env node
/**
 * RIVA iOS — localization generator
 * ===========================================================================
 * Reads the web's typed dictionaries
 *   webapp/lib/i18n/dictionaries/en.ts
 *   webapp/lib/i18n/dictionaries/fa.ts
 * and emits
 *   ios/RIVA/Resources/Localizable.xcstrings
 *
 * WHY THIS EXISTS
 * ---------------
 * The task says: "Do not manually invent translations or silently omit existing
 * dictionary keys." The only way to honour both is to derive the iOS string
 * catalogue from the dictionaries the web already ships. Hand-transcribing ~560
 * keys would guarantee omissions and drift, and inventing Persian copy would be
 * worse.
 *
 * The dictionaries are TypeScript object literals, not JSON. Rather than adding
 * a TS parser dependency, this script extracts the literal with a small
 * brace-matching scan and evaluates it as JSON after normalising the few TS-isms
 * the files actually use (trailing commas, single quotes, unquoted keys,
 * `as const`). If a dictionary ever stops being a plain literal, this script
 * fails loudly instead of silently producing a partial catalogue.
 *
 * READ-ONLY with respect to webapp/. Writes only inside ios/.
 *
 * Usage:
 *   node ios/scripts/generate-strings.mjs
 *   node ios/scripts/generate-strings.mjs --check
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const IOS_ROOT = resolve(HERE, "..");
const REPO_ROOT = resolve(IOS_ROOT, "..");
const EN_PATH = join(REPO_ROOT, "webapp", "lib", "i18n", "dictionaries", "en.ts");
const FA_PATH = join(REPO_ROOT, "webapp", "lib", "i18n", "dictionaries", "fa.ts");
const OUT_FILE = join(IOS_ROOT, "RIVA", "Resources", "Localizable.xcstrings");

const CHECK = process.argv.includes("--check");

for (const p of [EN_PATH, FA_PATH]) {
  if (!existsSync(p)) {
    console.error(`[strings] cannot find ${p}`);
    process.exit(1);
  }
}

/**
 * Extract the object literal assigned in a dictionary file.
 *
 * The files look like:
 *   const en: Dictionary = {
 *     common: { ... },
 *     ...
 *   };
 *   export default en;
 *
 * We find the first `= {` and brace-match to its close.
 */
function extractObjectLiteral(source, label) {
  const startMatch = /=\s*\{/.exec(source);
  if (!startMatch) throw new Error(`${label}: could not find the object literal`);
  const start = source.indexOf("{", startMatch.index);

  let depth = 0;
  let inString = null;
  let escaped = false;

  for (let i = start; i < source.length; i++) {
    const ch = source[i];

    if (inString) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === inString) { inString = null; }
      continue;
    }

    if (ch === '"' || ch === "'" || ch === "`") { inString = ch; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`${label}: unbalanced braces`);
}

/**
 * Normalise a TS object literal into strict JSON.
 *
 * Handles exactly the constructs these files use:
 *   - single-quoted strings  -> double-quoted (with escaping)
 *   - unquoted keys          -> quoted
 *   - trailing commas        -> removed
 *   - `as const` suffixes    -> removed
 */
function toJSON(literal, label) {
  let s = literal;

  // Remove `as const` / `satisfies X` at the end of values.
  s = s.replace(/\s+as\s+const\b/g, "");
  s = s.replace(/\s+satisfies\s+[A-Za-z0-9_.<>[\]]+/g, "");

  // Remove comments (line and block) — these appear in the dictionaries.
  s = s.replace(/\/\*[\s\S]*?\*\//g, "");
  s = s.replace(/(^|[^:])\/\/[^\n]*/g, "$1");

  // Convert single-quoted strings to double-quoted, escaping as needed.
  //
  // The scanner tracks which quote character opened the current string. A
  // double-quoted value may legitimately contain an apostrophe — "Here's how
  // {business} is doing today." — and treating that as a string opener is what
  // corrupted the output on the first attempt.
  let out = "";
  let i = 0;
  let openQuote = null;
  while (i < s.length) {
    const ch = s[i];

    if (openQuote === '"') {
      if (ch === "\\") { out += ch + (s[i + 1] ?? ""); i += 2; continue; }
      if (ch === '"') { openQuote = null; out += ch; i++; continue; }
      out += ch;
      i++;
      continue;
    }

    if (ch === '"') { openQuote = '"'; out += ch; i++; continue; }

    if (ch === "'") {
      let j = i + 1;
      let buf = "";
      while (j < s.length) {
        if (s[j] === "\\") { buf += s[j] + s[j + 1]; j += 2; continue; }
        if (s[j] === "'") break;
        buf += s[j];
        j++;
      }
      // Escape any unescaped double quotes inside, then wrap in double quotes.
      const escaped = buf.replace(/\\'/g, "'").replace(/"/g, '\\"');
      out += `"${escaped}"`;
      i = j + 1;
      continue;
    }
    out += ch;
    i++;
  }
  s = out;

  // Quote unquoted keys: `  key: ` -> `  "key": `
  //
  // Anchored to the start of a line (with optional indentation) rather than to
  // a preceding `{` or `,`, because an apostrophe inside a value — "Here's how
  // {business} is doing today." — otherwise looks like a key boundary and gets
  // mangled. Dictionary keys in these files always begin a line.
  s = s.replace(/^(\s*)([A-Za-z_$][A-Za-z0-9_$]*)(\s*:)/gm, '$1"$2"$3');

  // Remove trailing commas before } or ]
  s = s.replace(/,(\s*[}\]])/g, "$1");

  try {
    return JSON.parse(s);
  } catch (e) {
    throw new Error(`${label}: could not parse dictionary literal as JSON — ${e.message}`);
  }
}

/** Flatten `{ a: { b: "c" } }` into `{ "a.b": "c" }`. */
function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      flatten(v, key, out);
    } else if (typeof v === "string") {
      out[key] = v;
    }
  }
  return out;
}

const en = flatten(toJSON(extractObjectLiteral(readFileSync(EN_PATH, "utf8"), "en.ts"), "en.ts"));
const fa = flatten(toJSON(extractObjectLiteral(readFileSync(FA_PATH, "utf8"), "fa.ts"), "fa.ts"));

// --- Build the String Catalog ----------------------------------------------

const enKeys = Object.keys(en).sort();
const faKeys = Object.keys(fa).sort();

const onlyInEn = enKeys.filter((k) => !(k in fa));
const onlyInFa = faKeys.filter((k) => !(k in en));

if (onlyInEn.length || onlyInFa.length) {
  console.warn(
    `[strings] dictionary drift detected — ` +
      `${onlyInEn.length} key(s) only in en, ${onlyInFa.length} only in fa. ` +
      `Missing keys are emitted with the English value as a placeholder and flagged.`
  );
  if (onlyInEn.length) console.warn(`  en-only: ${onlyInEn.slice(0, 10).join(", ")}${onlyInEn.length > 10 ? ", …" : ""}`);
  if (onlyInFa.length) console.warn(`  fa-only: ${onlyInFa.slice(0, 10).join(", ")}${onlyInFa.length > 10 ? ", …" : ""}`);
}

const strings = {};
for (const key of enKeys) {
  const enValue = en[key];
  const faValue = fa[key] ?? enValue;
  strings[key] = {
    extractionState: "manual",
    localizations: {
      en: { stringUnit: { state: fa[key] ? "translated" : "needs-review-translation", value: enValue } },
      fa: { stringUnit: { state: fa[key] ? "translated" : "needs-review-translation", value: faValue } },
    },
  };
}

const catalog = {
  sourceLanguage: "en",
  strings,
  version: "1.0",
};

const serialized = JSON.stringify(catalog, null, 2) + "\n";

if (CHECK) {
  const existing = existsSync(OUT_FILE) ? readFileSync(OUT_FILE, "utf8") : "";
  if (existing !== serialized) {
    console.error("[strings] Localizable.xcstrings is out of date. Run: node ios/scripts/generate-strings.mjs");
    process.exit(1);
  }
  console.log("[strings] up to date");
  process.exit(0);
}

writeFileSync(OUT_FILE, serialized, "utf8");
console.log(
  `[strings] wrote ${OUT_FILE}\n` +
    `          ${enKeys.length} keys (en), ${faKeys.length} keys (fa)`
);
