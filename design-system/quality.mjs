#!/usr/bin/env node
/** Incremental design lint. Uses only Node's standard library. The baseline
 * counts exact path/rule/value fingerprints; moving lines is fine, adding an
 * identical violation is still caught. Never regenerate it to hide drift. */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(HERE);
const BASELINE = join(HERE, "quality-baseline.json");
const SOURCE_ROOTS = ["frontend/app", "frontend/components", "webapp/app", "webapp/components", "design-system"];
const EXCLUDE_DIRS = new Set(["node_modules", ".next", ".git", "fonts", "exports", "__tests__"]);
const EXCLUDE_FILES = new Set(["quality.mjs", "quality.test.mjs", "quality-baseline.json", "validate.mjs", "tokens.css", "tailwind-preset.ts", "foundation.ts", "motion.ts", "visual-check.mjs"]);
const VALID_TYPES = new Set([9.5, 10, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 16, 17, 18, 20, 21, 24, 26, 28, 30, 32]);
const KNOWN_SEMANTIC = /^(?:--c-|--dur-|--ease-|--type-|--control-|--layer-|--space-|--r-)/;
const GUIDANCE = {
  "literal-color": "Use an existing semantic color or chart token; if a literal is necessary for a scoped brand asset, document the exception.",
  "off-scale-type": "Choose text-riva-* or a documented type size; a feature-specific editorial size needs a documented reason.",
  "off-grid-spacing": "Use the shared spacing scale; 2px fine adjustments and 1px hairlines can be intentional. Keep fluid sizes contextual.",
  "unknown-semantic-var": "Check tokens.css and the local token declaration; fix the name or add a documented semantic role.",
  "literal-motion": "Use DURATION/easing in motion.ts or CSS --dur-/--ease-; do not hardcode a new timing value.",
  "unbounded-motion": "Bound or stop unnecessary animation, preserve reduced motion and offscreen behavior; genuine loading may be intentional.",
  "nonsemantic-click": "Use a real button/link, or provide semantics, keyboard activation, and focus where justified.",
  "unlabelled-icon-button": "Provide aria-label, aria-labelledby, or accessible text for the icon-only control.",
  "token-duplicate": "Remove duplicate declaration in this selector; equal values on different semantic roles can be intentional aliases.",
  "token-reference": "Declare the referenced semantic variable in its intended theme; correct cycles or missing aliases.",
  "motion-parity": "Keep CSS duration/easing and shared TypeScript recipe values aligned.",
  "control-contrast": "Restore foreground contrast on opaque control faces or the focus ring on adjacent surfaces, in both themes.",
  "primitive-parity": "Both apps consume the shared contract; keep public variants and states aligned, not necessarily their compositions.",
  "foundation-wiring": "Restore the active shared token/control imports and Tailwind preset; keep the shared primitive source in the content scan.",
};

// A narrow exception is identified by file, rule and exact match. There are
// deliberately no blanket folder exclusions for premium UI. Add rationale and
// review date when a new intentional exception is actually required.
export const EXCEPTIONS = Object.freeze([]);

const slash = p => p.split(sep).join("/");
const compact = value => String(value).trim().replace(/\s+/g, " ");
const hash = value => createHash("sha256").update(value).digest("hex").slice(0, 24);
const maskComments = value => value.replace(/\/\*[\s\S]*?\*\//g, match => match.replace(/[^\n]/g, " ")).replace(/^\s*\/\/[^\n]*/gm, match => match.replace(/[^\n]/g, " "));
const literalColor = /#[\da-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(\s*[-.\d][^)]*\)/g;
const colorProperty = /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left|block|inline))?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|caret-color|accent-color|stop-color|filter)$/i;
const typographyAllowed = value => VALID_TYPES.has(Number(value));
// Two-pixel nudges are explicitly permitted by the design constitution;
// flag only values outside this family rather than assuming every gap is a defect.
const gridAllowed = value => [0, 1].includes(Math.abs(Number(value))) || Math.abs(Number(value)) % 2 === 0;

function finding(file, rule, value, offset, source) {
  const match = compact(value);
  return { file, rule, value: match, line: source.slice(0, offset).split("\n").length,
    fingerprint: hash(`${file}\u0000${rule}\u0000${match}`), fix: GUIDANCE[rule] };
}

export function scanSource(file, source, knownVars = new Set()) {
  const text = maskComments(source);
  const found = [];
  const add = (rule, value, i) => found.push(finding(file, rule, value, i, source));
  const css = file.endsWith(".css");
  const markup = /\.[jt]sx?$/.test(file);
  // CSS declarations / CSS modules. Ignore custom property values here: shared
  // token definitions have their own integrity check; component-local semantic
  // declarations are still checked when consumed.
  if (css) {
    for (const m of text.matchAll(/(?:^|[;{}\n])\s*([a-z-]+)\s*:\s*([^;{}\n]+?)(?=;|\}|\n|$)/gi)) {
      const [whole, prop, value] = m;
      if (colorProperty.test(prop)) for (const c of value.matchAll(literalColor)) add("literal-color", `${prop}: ${c[0]}`, m.index + whole.indexOf(value) + c.index);
      if (prop === "font-size") {
        const v = value.match(/^([\d.]+)px(?:\s*!important)?$/);
        if (v && !typographyAllowed(v[1])) add("off-scale-type", `${prop}: ${value}`, m.index);
      }
      if (/^(?:margin|padding|gap|row-gap|column-gap)(?:-(?:top|bottom|left|right|inline|block|inline-start|inline-end|block-start|block-end))?$/.test(prop) && /^[-\d.px\s]+$/.test(value)) {
        for (const v of value.matchAll(/(-?[\d.]+)px\b/g)) if (!gridAllowed(v[1])) add("off-grid-spacing", `${prop}: ${v[0]}`, m.index);
      }
      if (/^(?:animation|transition)(?:-duration|-delay)?$/.test(prop)) {
        for (const v of value.matchAll(/(?<![\w.-])(?:\d*\.)?\d+(?:ms|s)\b/g)) if (!/^0(?:ms|s)$/.test(v[0])) add("literal-motion", `${prop}: ${v[0]}`, m.index);
        if (/\binfinite\b/.test(value)) add("unbounded-motion", `${prop}: ${value}`, m.index);
      }
    }
  }
  if (markup) {
    // Explicit arbitrary Tailwind colors and SVG attributes. We intentionally
    // do not scan arbitrary strings/financial values or classify every SVG as a UI literal.
    for (const m of text.matchAll(/\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline)-\[([^\]\n]+)\]/g)) {
      if ([...m[1].matchAll(literalColor)].length) add("literal-color", m[0], m.index);
    }
    for (const m of text.matchAll(/\b(?:fill|stroke|stopColor|color|backgroundColor)\s*=\s*["'](#[\da-fA-F]{3,8}|(?:rgba?|hsla?)\([^\n"']+\))["']/g)) add("literal-color", m[0], m.index);
    for (const m of text.matchAll(/\btext-\[([\d.]+)px\]/g)) if (!typographyAllowed(m[1])) add("off-scale-type", m[0], m.index);
    for (const m of text.matchAll(/\b(?:p[xytrbles]?|m[xytrbles]?|gap(?:-[xy])?|space-[xy])-\[(-?[\d.]+)px\]/g)) if (!gridAllowed(m[1])) add("off-grid-spacing", m[0], m.index);
    // Restrict motion object checks to literal duration declarations. Existing
    // standalone chart duration APIs in milliseconds remain reviewable debt.
    for (const m of text.matchAll(/\b(?:duration|delay)\s*:\s*(\d*\.\d+|[1-9]\d*)\s*(?=[,}])/g)) add("literal-motion", m[0], m.index);
    for (const m of text.matchAll(/\brepeat\s*:\s*Infinity\b/g)) add("unbounded-motion", m[0], m.index);
    for (const m of text.matchAll(/<(?:div|span)\b([^<>]*?\bonClick\s*=\s*[^<>]*?)>/gs)) {
      const attrs = m[1];
      // Backdrops are intentionally non-focusable; keyboard escape/close is
      // handled by the modal, so aria-hidden backdrops are not interactive controls.
      if (!/\baria-hidden\b/.test(attrs) && !(/\brole\s*=/.test(attrs) && /\btabIndex\s*=/.test(attrs) && /\bonKey(?:Down|Up)\s*=/.test(attrs))) add("nonsemantic-click", compact(m[0]).slice(0, 180), m.index);
    }
    for (const m of text.matchAll(/<button\b([^<>]*?)>\s*<([A-Z][\w.]*)\b[^<>]*?\/>\s*<\/button>/gs)) {
      if (!/\b(?:aria-label|aria-labelledby|title)\s*=/.test(m[1])) add("unlabelled-icon-button", `<button> <${m[2]} /> </button>`, m.index);
    }
  }
  for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) if (KNOWN_SEMANTIC.test(m[1]) && !knownVars.has(m[1])) add("unknown-semantic-var", m[1], m.index);
  return found;
}

export function parseTheme(css, selector) {
  const source = maskComments(css);
  const match = new RegExp(`(?:^|\\n)\\s*${selector === ":root" ? ":root" : "\\.dark"}\\s*\\{`).exec(source);
  if (!match) return [];
  let depth = 1, end = match.index + match[0].length;
  for (; end < source.length && depth; end++) { if (source[end] === "{") depth++; else if (source[end] === "}") depth--; }
  const start = match.index + match[0].length;
  return [...source.slice(start, end - 1).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(m => ({ name: m[1], value: compact(m[2]), offset: start + m.index }));
}

// Only opaque adjacent colors can be verified statically. Blur, opacity and
// actual paint order still require browser checks.
function controlContrast(tokens, theme, source, css) {
  function luminance(name, seen = new Set()) {
    if (seen.has(name)) return NaN;
    seen.add(name);
    const value = tokens.get(name) || "";
    const alias = /^var\((--[\w-]+)\)$/.exec(value);
    if (alias) return luminance(alias[1], seen);
    const channels = /^#[a-f0-9]{6}$/i.test(value)
      ? value.slice(1).match(/../g).map(pair => parseInt(pair, 16))
      : value.split(/\s+/).map(Number);
    if (channels.length !== 3 || channels.some(x => !Number.isFinite(x) || x < 0 || x > 255)) return NaN;
    return channels.reduce((total, channel, i) => {
      const c = channel / 255;
      return total + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    }, 0);
  }
  const pairs = [
    ["--c-primary-fg", "--c-primary"], ["--c-primary-fg", "--c-primary-hover"],
    ["--c-primary-fg", "--c-primary-active"], ["--c-primary-soft-fg", "--c-primary-soft"],
    ["--c-danger-fg", "--c-danger-fill"], ["--c-danger", "--c-danger-surface"],
    ["--riva-interaction", "--c-surface"], ["--riva-interaction", "--c-surface-muted"],
    ["--c-ink-soft", "--c-surface-muted"],
  ];
  return pairs.flatMap(([fg, bg]) => {
    const a = luminance(fg), b = luminance(bg);
    const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    return ratio >= 4.5 ? [] : [finding(source, "control-contrast",
      `${theme} ${fg} on ${bg} = ${Number.isFinite(ratio) ? ratio.toFixed(3) : "unresolved"} (minimum 4.5)`,
      Math.max(0, css.indexOf(fg)), css)];
  });
}

export function auditTokens(css, motion, preset = "") {
  const result = [];
  const roots = parseTheme(css, ":root"), dark = parseTheme(css, ".dark");
  const source = "design-system/tokens.css";
  if (!roots.length || !dark.length) result.push(finding(source, "token-reference", "Missing root or dark token declaration block", 0, css));
  for (const [label, entries] of [[":root", roots], [".dark", dark]]) {
    const seen = new Set();
    for (const t of entries) { if (seen.has(t.name)) result.push(finding(source, "token-duplicate", `${label} ${t.name}`, t.offset, css)); seen.add(t.name); }
    const map = new Map((label === ".dark" ? [...roots, ...entries] : entries).map(t => [t.name, t.value]));
    result.push(...controlContrast(map, label, source, css));
    for (const t of entries) {
      const visit = (name, chain = []) => {
        if (chain.includes(name)) { result.push(finding(source, "token-reference", `${label} alias cycle ${[...chain, name].join(" -> ")}`, t.offset, css)); return; }
        const val = map.get(name); if (!val) return;
        for (const r of val.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)) {
          if (!map.has(r[1]) && !r[2] && KNOWN_SEMANTIC.test(r[1])) result.push(finding(source, "token-reference", `${label} ${name} references ${r[1]}`, t.offset, css));
          else if (map.has(r[1])) visit(r[1], [...chain, name]);
        }
      };
      visit(t.name);
    }
  }
  const rootMap = new Map(roots.map(t => [t.name, t.value]));
  const durationBlock = /export const DURATION\s*=\s*\{([\s\S]*?)\}/.exec(motion)?.[1] || "";
  for (const m of durationBlock.matchAll(/(\w+)\s*:\s*([\d.]+)/g)) {
    const name = "--dur-" + m[1].replace(/[A-Z]/g, c => "-" + c.toLowerCase());
    const cssValue = rootMap.get(name);
    if (!cssValue || Math.abs(Number(cssValue.replace(/ms$/, "")) - Number(m[2]) * 1000) > 0.001) result.push(finding("design-system/motion.ts", "motion-parity", `${m[1]}=${m[2]}s vs ${name}=${cssValue ?? "missing"}`, motion.indexOf(m[0]), motion));
  }
  const stagger = /export const STAGGER_SECONDS\s*=\s*([\d.]+)/.exec(motion);
  if (!stagger || Number(rootMap.get("--dur-stagger")?.replace(/ms$/, "")) !== Number(stagger[1]) * 1000) result.push(finding("design-system/motion.ts", "motion-parity", "STAGGER_SECONDS / --dur-stagger", 0, motion));
  for (const [name, token] of [["EASE_OUT", "--ease-riva"], ["EASE_REVEAL", "--ease-reveal"], ["EASE_STANDARD", "--ease-standard"]]) {
    const ts = new RegExp(`export const ${name}\\s*=\\s*\\[([^\\]]+)\\]`).exec(motion)?.[1]?.replace(/\s/g, "");
    const cs = rootMap.get(token)?.replace(/^cubic-bezier\(|\)$/g, "").replace(/\s/g, "");
    if (!ts || ts !== cs) result.push(finding("design-system/motion.ts", "motion-parity", `${name} / ${token}`, 0, motion));
  }
  for (const m of preset.matchAll(/var\(\s*(--[\w-]+)/g)) if (KNOWN_SEMANTIC.test(m[1]) && !rootMap.has(m[1])) result.push(finding("design-system/tailwind-preset.ts", "token-reference", `${m[1]} missing from root`, m.index, preset));
  const groups = new Map();
  for (const t of roots) { if (!groups.has(t.value)) groups.set(t.value, []); groups.get(t.value).push(t.name); }
  // Identical values can be different meanings; informational audit, not a gate.
  const aliases = [...groups].filter(([, names]) => names.length > 1).map(([value, tokens]) => ({ value, tokens }));
  return { findings: result, rootCount: roots.length, darkCount: dark.length, duplicateValueGroups: aliases };
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  const all = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name))) {
    if (entry.isSymbolicLink() || entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) { if (!EXCLUDE_DIRS.has(entry.name)) all.push(...walk(full)); }
    else if (/\.(css|tsx?|jsx?)$/.test(entry.name) && !EXCLUDE_FILES.has(entry.name) && !/\.(test|spec)\./.test(entry.name)) all.push(full);
  }
  return all;
}

export function auditWiring(app, read) {
  const findings = [];
  const check = (file, rule, pattern, description) => {
    const source = read(file);
    if (!pattern.test(maskComments(source))) findings.push(finding(file, rule, description, 0, source));
  };
  const sheet = `${app}/app/globals.css`;
  const config = `${app}/tailwind.config.ts`;
  check(sheet, "foundation-wiring", /@import\s+["']\.\.\/\.\.\/design-system\/tokens\.css["']\s*;/, "Missing active shared token import");
  check(sheet, "foundation-wiring", /@import\s+["']\.\.\/\.\.\/design-system\/controls\.css["']\s*;/, "Missing active shared control import");
  check(config, "foundation-wiring", /import\s*\{\s*rivaPreset\s*\}\s*from\s*["']\.\.\/design-system\/tailwind-preset["']/, "Missing shared preset import");
  check(config, "foundation-wiring", /\bpresets\s*:\s*\[\s*rivaPreset\s*(?:,|\])/, "Shared preset is not registered");
  check(config, "foundation-wiring", /["']\.\.\/design-system\/primitives\.ts["']/, "Shared primitive classes are absent from the Tailwind content scan");
  check(`${app}/lib/motion/tokens.ts`, "foundation-wiring", /export\s*\*\s*from\s*["']\.\.\/\.\.\/\.\.\/design-system\/motion["']/, "Missing shared motion re-export");
  for (const feature of ["Label", "Badge", "Separator", "Button", "Input"]) {
    check(`${app}/components/ui/${feature}.tsx`, "primitive-parity", /import\s*\{[^}]+\}\s*from\s*["']\.\.\/\.\.\/\.\.\/design-system\/primitives["']/, `${feature} no longer imports shared contract`);
  }
  return findings;
}

export function collect(root = ROOT) {
  const paths = SOURCE_ROOTS.flatMap(p => walk(join(root, p)));
  const css = readFileSync(join(root, "design-system/tokens.css"), "utf8");
  const motion = readFileSync(join(root, "design-system/motion.ts"), "utf8");
  const preset = readFileSync(join(root, "design-system/tailwind-preset.ts"), "utf8");
  const known = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
  const files = paths.map(p => ({ file: slash(relative(root,p)), value: readFileSync(p,"utf8") }));
  for (const f of files) for (const m of f.value.matchAll(/(--[\w-]+)\s*:/g)) known.add(m[1]);
  const tokenAudit = auditTokens(css,motion,preset);
  const findings = [...tokenAudit.findings, ...files.flatMap(f => scanSource(f.file,f.value,known))];
  for (const app of ["frontend", "webapp"]) {
    findings.push(...auditWiring(app, file => {
      const path = join(root, file);
      return existsSync(path) ? readFileSync(path, "utf8") : "";
    }));
  }
  // Same-name UI component pairs are a review inventory, never blind merge instructions.
  const uiPairs = [];
  for (const f of files.filter(x => x.file.startsWith("frontend/components/ui/"))) {
    const other = files.find(x => x.file === f.file.replace(/^frontend/,"webapp"));
    if (other) uiPairs.push({ component: f.file.split("/").at(-1), identical: f.value === other.value });
  }
  const filtered = findings.filter(f => invariantRule(f) || !EXCEPTIONS.some(e => e.file === f.file && e.rule === f.rule && e.value === f.value && e.reason && e.review));
  return { filesScanned: files.length, rootCount: tokenAudit.rootCount, darkCount: tokenAudit.darkCount, duplicateValueGroups: tokenAudit.duplicateValueGroups, uiPairs, findings: filtered };
}

export function counts(findings) {
  const map = {};
  for (const f of findings) map[f.fingerprint] = (map[f.fingerprint] || 0) + 1;
  return Object.fromEntries(Object.entries(map).sort(([a],[b]) => a.localeCompare(b)));
}
export function compare(findings, baseline) {
  const remaining = { ...baseline };
  const newFindings = [];
  for (const f of findings) { if ((remaining[f.fingerprint] || 0) > 0) remaining[f.fingerprint]--; else newFindings.push(f); }
  return { newFindings, resolvedOccurrences: Object.values(remaining).reduce((a,b)=>a+b,0) };
}

export function parseBaseline(source) {
  const parsed = JSON.parse(source);
  if (parsed?.version !== 1 || !parsed.findings || Array.isArray(parsed.findings) ||
      typeof parsed.findings !== "object" || Object.entries(parsed.findings).some(([key, n]) =>
        !/^[a-f0-9]{24}$/.test(key) || !Number.isSafeInteger(n) || n < 1)) {
    throw new Error("Invalid quality baseline");
  }
  return parsed;
}

export function baselineIncreases(current, previous) {
  return Object.entries(current).filter(([key, count]) => count > (previous[key] ?? 0))
    .map(([fingerprint, count]) => ({ fingerprint, previous: previous[fingerprint] ?? 0, current: count }));
}

function reviewBaseline(current, ref) {
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(ref)) throw new Error("RIVA_DESIGN_BASE_REF must be a full Git commit SHA");
  const git = args => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" });
  const path = "design-system/quality-baseline.json";
  if (!git(["ls-tree", ref, "--", path]).trim()) {
    console.error("Design debt baseline: no baseline at the comparison commit; review this initial snapshot in the PR.");
    return [];
  }
  const previous = parseBaseline(git(["show", `${ref}:${path}`])).findings;
  return baselineIncreases(current, previous);
}

const invariantRule = f => ["token-duplicate", "token-reference", "motion-parity", "primitive-parity", "foundation-wiring", "control-contrast"].includes(f.rule);

function main() {
  const args = new Set(process.argv.slice(2));
  const report = collect();
  if (args.has("--write-baseline")) {
    if (existsSync(BASELINE)) { console.error("Baseline already exists. Use --prune-baseline to remove verified debt; new violations require correction or documented narrow exceptions."); process.exitCode = 1; return; }
    // Never call from CI or routine check. Security/integrity contracts cannot
    // be baselined, even when the legacy implementation contains debt.
    const hard = report.findings.filter(f => invariantRule(f));
    if (hard.length) { console.error("Cannot baseline invariant failures:", hard); process.exitCode = 1; return; }
    writeFileSync(BASELINE, JSON.stringify({ version: 1, policy: "Existing source debt only. Never regenerate to hide a new violation; review reductions explicitly.", findings: counts(report.findings) },null,2)+"\n");
    console.log(`Recorded ${report.findings.length} existing occurrences across ${report.filesScanned} files.`); return;
  }
  if (!existsSync(BASELINE)) { console.error("Missing quality-baseline.json; establish and review an initial baseline."); process.exitCode=1;return; }
  const parsed = parseBaseline(readFileSync(BASELINE,"utf8"));
  const { newFindings, resolvedOccurrences } = compare(report.findings,parsed.findings);
  const hard = report.findings.filter(f => invariantRule(f));
  const ref = process.env.RIVA_DESIGN_BASE_REF;
  const increases = ref ? reviewBaseline(parsed.findings, ref) : [];
  // A stale allowance could hide a later reintroduction of that exact finding.
  const stale = Boolean(ref && resolvedOccurrences && !args.has("--prune-baseline"));
  const failure = newFindings.length || hard.length || increases.length || stale;
  if (increases.length) console.error("Design debt baseline expanded relative to the reviewed commit:", increases);
  if (stale) console.error(`Prune ${resolvedOccurrences} resolved occurrences with node design-system/quality.mjs --prune-baseline before review.`);
  if (args.has("--prune-baseline")) {
    if (failure) { console.error("Cannot prune while new or invariant failures exist."); process.exitCode = 1; return; }
    writeFileSync(BASELINE, JSON.stringify({ ...parsed, findings: counts(report.findings) }, null, 2) + "\n");
    console.log(`Pruned ${resolvedOccurrences} resolved occurrences; no new violations accepted.`);
    return;
  }
  const byRule = {};
  for (const f of report.findings) byRule[f.rule] = (byRule[f.rule] || 0) + 1;
  const summary = { scanned: report.filesScanned, root: report.rootCount, dark: report.darkCount, total: report.findings.length, new: newFindings.length, resolvedOccurrences, byRule, exactDuplicateUiPairs: report.uiPairs.filter(x=>x.identical).length, differentUiPairs: report.uiPairs.filter(x=>!x.identical).length, informationalDuplicateTokenGroups: report.duplicateValueGroups.length };
  if (args.has("--json")) console.log(JSON.stringify({summary,newFindings,hard,baselineIncreases:increases,staleBaseline:stale,allFindings:report.findings,uiPairs:report.uiPairs,duplicateValueGroups:report.duplicateValueGroups},null,2));
  else {
    console.log(`RIVA design quality — ${failure ? "FAILED" : "PASS"} | ${summary.scanned} files | ${summary.root}/${summary.dark} tokens | ${summary.new} new | ${summary.total} existing/current findings | ${resolvedOccurrences} resolved occurrences`);
    for (const [rule,n] of Object.entries(byRule)) console.log(`  ${rule}: ${n}`);
    const list = args.has("--report") ? report.findings : [...new Set([...newFindings,...hard])];
    for (const f of list) console.log(`${f.file}:${f.line} [${f.rule}] ${f.value}\n  ${f.fix}`);
    console.log("Informational: same-name UI pairs identical/different:",summary.exactDuplicateUiPairs,summary.differentUiPairs,"; equal-value token groups:",summary.informationalDuplicateTokenGroups);
    console.log("Manual gates remain required for visual quality, accessibility, responsive and runtime interactions.");
  }
  if (failure) process.exitCode=1;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
