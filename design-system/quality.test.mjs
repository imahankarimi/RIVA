import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scanSource, auditTokens, counts, compare, parseTheme, auditWiring, parseBaseline, baselineIncreases } from "./quality.mjs";

const rules = findings => findings.map(f=>f.rule);
test("CSS literals, non-grid spacing and new timing are actionable",()=>{
  const css = `/* #fff fake */\n.a { color: #ff0000; padding: 7px; font-size: 19px; transition: opacity 310ms; }`;
  const result = scanSource("frontend/components/Foo.css",css);
  assert.deepEqual(rules(result),["literal-color","off-grid-spacing","off-scale-type","literal-motion"]);
  assert.ok(result.every(x=>x.fix&&x.line===2));
});
test("token colors, approved sizes and CSS variable timing pass",()=>{
  const css = `.a { color: rgb(var(--c-text)); padding: 12px 4px; font-size: 13px; transition: opacity var(--dur-base); }`;
  assert.deepEqual(scanSource("x.css",css,new Set(["--c-text","--dur-base"])),[]);
});
test("unknown semantic reference is recognized without guessing local variable intent",()=>{
  const css = `.a { color: rgb(var(--c-typo)); width: var(--local-width); }`;
  assert.deepEqual(rules(scanSource("x.css",css)),["unknown-semantic-var"]);
});
test("TSX checks explicit colors, unlabeled icon control, and nonsemantic click",()=>{
  const jsx = `<div onClick={go}>Open</div>\n<button><Search /></button>\n<span className="bg-[#123456] text-[19px] p-[7px]"/>`;
  const got = rules(scanSource("x.tsx",jsx));
  for(const name of ["literal-color","off-scale-type","off-grid-spacing","nonsemantic-click","unlabelled-icon-button"]) assert.ok(got.includes(name),name);
});
test("accessible controls and modal backdrops are not flagged",()=>{
  const jsx = `<button aria-label="Search"><Search /></button>\n<div role="button" tabIndex={0} onKeyDown={key} onClick={go}>Open</div>\n<div aria-hidden onClick={close}/>\n<span className="bg-primary text-[13px] p-[12px]"/>`;
  assert.deepEqual(scanSource("x.tsx",jsx),[]);
});
test("baseline counts occurrences, survives line relocation, catches added duplicate and new path",()=>{
  const file="frontend/components/X.tsx";
  const one=scanSource(file,'<div className="bg-[#123456]"/>');
  const baseline=counts(one);
  const two=scanSource(file,'\n<div className="bg-[#123456]"/>\n<div className="bg-[#123456]"/>');
  assert.equal(compare(two,baseline).newFindings.length,1);
  assert.equal(compare(scanSource("webapp/components/X.tsx",'<div className="bg-[#123456]"/>'),baseline).newFindings.length,1);
  assert.equal(compare([],baseline).resolvedOccurrences,1);
});
test("token audit checks both themes, duplicate declaration and missing aliases",()=>{
  const css=`/* :root { --x:0; } */\n:root { --c-a: var(--c-missing); --c-a: var(--c-missing); }\n.dark { --c-a: 1 2 3; }`;
  const result=auditTokens(css,"");
  assert.equal(parseTheme(css,":root").length,2);
  assert.ok(result.findings.some(f=>f.rule==="token-duplicate"));
  assert.ok(result.findings.some(f=>f.rule==="token-reference"));
});
test("motion parity includes actual CSS duration and easing",()=>{
  const css=readFileSync(new URL("./tokens.css",import.meta.url),"utf8");
  const motion=readFileSync(new URL("./motion.ts",import.meta.url),"utf8");
  const preset=readFileSync(new URL("./tailwind-preset.ts",import.meta.url),"utf8");
  assert.equal(auditTokens(css,motion,preset).findings.length,0);
  assert.ok(auditTokens(css,motion.replace("fast: 0.15","fast: 0.19"),preset).findings.some(x=>x.rule==="motion-parity"));
});

test("control contrast checks aliases, pressed states and the dark interaction color",()=>{
  const css = readFileSync(new URL("./tokens.css",import.meta.url),"utf8");
  const check = value => auditTokens(value,"").findings.filter(x => x.rule === "control-contrast");
  assert.deepEqual(check(css),[]);
  assert.ok(check(css.replace(/--c-primary-active:[^;]+;/,"--c-primary-active: var(--c-primary-fg);")).length);
  assert.equal(check(css.replace(/#80afff/i, "#101c2c")).length,2);
  assert.ok(check(css.replace(/--c-danger-fg:[^;]+;/,"--c-danger-fg: var(--c-missing);")).length);
});


test("shared wiring checks active imports, preset registration, content scanning and motion re-export", () => {
  const root = new URL("../", import.meta.url);
  for (const app of ["frontend", "webapp"]) {
    const read = file => readFileSync(new URL(file, root), "utf8");
    assert.deepEqual(auditWiring(app, read), []);
    const file = `${app}/tailwind.config.ts`;
    const disconnected = auditWiring(app, path => path === file
      ? read(path).replace("presets: [rivaPreset]", "presets: [] /* presets: [rivaPreset] */")
        .replace('"../design-system/primitives.ts"', '"./local.ts"')
      : read(path));
    assert.equal(disconnected.length, 2);
    assert.ok(disconnected.every(item => item.rule === "foundation-wiring"));
    const sheet = `${app}/app/globals.css`;
    const commented = auditWiring(app, path => path === sheet
      ? read(path).replace('@import "../../design-system/tokens.css";', '/* @import "../../design-system/tokens.css"; */')
      : read(path));
    assert.equal(commented.length, 1);
    assert.equal(commented[0].rule, "foundation-wiring");
    const missing = auditWiring(app, path => path.endsWith("/motion/tokens.ts") ? "" : read(path));
    assert.equal(missing.length, 1);
    assert.match(missing[0].value, /motion re-export/);
  }
});

test("a reviewed baseline may only shrink and must have valid counted fingerprints", () => {
  const first = "a".repeat(24), second = "b".repeat(24);
  const previous = { [first]: 2, [second]: 1 };
  assert.deepEqual(baselineIncreases({ [first]: 1 }, previous), []);
  assert.deepEqual(baselineIncreases({ [first]: 3 }, previous), [{fingerprint: first, previous: 2, current: 3}]);
  assert.equal(baselineIncreases({ [second]: 1 }, { [first]: 2 }).length, 1);
  assert.deepEqual(parseBaseline(JSON.stringify({version: 1, findings: previous})).findings, previous);
  for (const findings of [null, [], {bad: 1}, {[first]: 0}, {[first]: 1.5}]) {
    assert.throws(() => parseBaseline(JSON.stringify({version: 1, findings})), /Invalid quality baseline/);
  }
});


test("executable token reference matches every root declaration and dark override", () => {
  const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
  const design = readFileSync(new URL("../docs/DESIGN_SYSTEM.md", import.meta.url), "utf8");
  const section = design.split(/^## \d+\. Executable token reference\s*$/m)[1]?.split(/^## /m)[0];
  assert.ok(section, "The canonical executable token reference is required");
  const rows = [...section.matchAll(/^\| `(--[\w-]+)` \| `([^`]+)` \| (?:`([^`]+)`|—) \|/gm)];
  const actual = new Map(rows.map(row => [row[1], [row[2], row[3]]]));
  const root = parseTheme(css, ":root");
  const dark = new Map(parseTheme(css, ".dark").map(token => [token.name, token.value]));
  const expected = new Map(root.map(token => [token.name, [token.value, dark.get(token.name)]]));
  assert.equal(rows.length, actual.size, "Duplicate documented token");
  assert.deepEqual(actual, expected, "Update the reference alongside executable tokens");
});
