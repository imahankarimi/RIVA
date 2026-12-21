#!/usr/bin/env node
/**
 * RIVA iOS — design token generator
 * ===========================================================================
 * Reads `design-system/tokens.css` (the single source of truth) and emits
 * `ios/RIVA/DesignSystem/Colors/GeneratedTokens.swift`.
 *
 * WHY THIS EXISTS
 * ---------------
 * `tokens.css` holds 157 tokens across `:root` (light) and `.dark`. Hand-copying
 * them into Swift would guarantee drift the first time a token changes. This
 * script makes the iOS layer a *projection* of the web source of truth rather
 * than a second copy of it.
 *
 * It is strictly READ-ONLY with respect to `design-system/`. It never writes
 * outside `ios/`.
 *
 * Usage:
 *   node ios/scripts/generate-tokens.mjs            # write the Swift file
 *   node ios/scripts/generate-tokens.mjs --check    # fail if out of date
 *
 * Run from anywhere; paths are resolved relative to this file.
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const IOS_ROOT = resolve(HERE, "..");
const REPO_ROOT = resolve(IOS_ROOT, "..");
const TOKENS_CSS = join(REPO_ROOT, "design-system", "tokens.css");
const OUT_FILE = join(IOS_ROOT, "RIVA", "DesignSystem", "Colors", "GeneratedTokens.swift");

const CHECK = process.argv.includes("--check");

if (!existsSync(TOKENS_CSS)) {
  console.error(`[tokens] cannot find ${TOKENS_CSS}`);
  process.exit(1);
}

const css = readFileSync(TOKENS_CSS, "utf8");

/**
 * Extract the declarations inside a top-level selector block.
 * We slice from the selector to the next top-level `}` — tokens.css has exactly
 * two such blocks (`:root` and `.dark`) and no nesting, so this is sufficient.
 */
function blockFor(selector) {
  const start = css.indexOf(selector);
  if (start === -1) throw new Error(`selector ${selector} not found`);
  const open = css.indexOf("{", start);
  const close = css.indexOf("\n}", open);
  if (open === -1 || close === -1) throw new Error(`unterminated block for ${selector}`);
  return css.slice(open + 1, close);
}

/** Parse `--name: value;` declarations, ignoring comments. */
function declarations(block) {
  const out = new Map();
  const withoutComments = block.replace(/\/\*[\s\S]*?\*\//g, "");
  const re = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m;
  while ((m = re.exec(withoutComments)) !== null) {
    out.set(m[1].trim(), m[2].trim());
  }
  return out;
}

const light = declarations(blockFor(":root"));
const dark = declarations(blockFor(".dark"));

/**
 * Theme-independent prefixes, mirrored from `design-system/validate.mjs`.
 * These are declared once in `:root` and must NOT have a `.dark` counterpart.
 */
const THEME_INDEPENDENT = [
  "--glass-",
  "--r-",
  "--space-",
  "--gutter",
  "--section-gap",
  "--touch-min",
  "--dur-",
  "--ease-",
  "--content-max",
  "--topbar-h",
  "--sidebar-w",
  "--mobile-nav-h",
  "--lens-",
  "--liquid-bg-",
];

const isThemeIndependent = (name) => THEME_INDEPENDENT.some((p) => name.startsWith(p));

/** `16 28 44` -> { r: 16, g: 28, b: 44 }. Throws on anything unexpected. */
function parseRGBTriplet(value, name) {
  const parts = value.trim().split(/\s+/);
  if (parts.length !== 3) {
    throw new Error(`token ${name} is not an RGB triplet: "${value}"`);
  }
  const [r, g, b] = parts.map((p) => {
    const n = Number(p);
    if (!Number.isInteger(n) || n < 0 || n > 255) {
      throw new Error(`token ${name} has a non-byte channel: "${value}"`);
    }
    return n;
  });
  return { r, g, b };
}

/** `12px` -> 12, `0.65` -> 0.65, `cubic-bezier(...)` -> kept as string. */
function parseScalar(value, name) {
  const v = value.trim();
  const px = /^(-?\d+(?:\.\d+)?)px$/.exec(v);
  if (px) return { kind: "number", value: Number(px[1]) };
  const num = /^-?\d+(?:\.\d+)?$/.exec(v);
  if (num) return { kind: "number", value: Number(v) };
  const ms = /^(-?\d+(?:\.\d+)?)ms$/.exec(v);
  if (ms) return { kind: "number", value: Number(ms[1]) };
  return { kind: "string", value: v };
}

/** `--c-signal-500` -> `signal500`; `--r-2xl` -> `r2xl`; `--space-1` -> `space1`. */
function swiftIdentifier(name) {
  const bare = name.replace(/^--/, "");
  const camel = bare.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
  let id = camel.replace(/[^A-Za-z0-9]/g, "");
  if (/^[0-9]/.test(id)) id = "_" + id;
  return id;
}

// --- Split tokens into colour vs scalar ------------------------------------

const colorTokens = [];     // { name, id, light:{r,g,b}, dark:{r,g,b} }
const scalarTokens = [];    // { name, id, kind, value }
const compositeTokens = []; // { name, id, light, dark } — shadows, gradients

/** A colour token is exactly three space-separated byte values. */
const isRGBTriplet = (value) => /^\d{1,3}\s+\d{1,3}\s+\d{1,3}$/.test(value.trim());

for (const [name, value] of light) {
  if (isThemeIndependent(name)) {
    const parsed = parseScalar(value, name);
    if (parsed.kind === "number") {
      scalarTokens.push({ name, id: swiftIdentifier(name), ...parsed });
    } else {
      // Theme-independent but not a plain number: gradients, easing curves.
      // These are still composite values — they cannot be a single CGFloat.
      compositeTokens.push({
        name,
        id: swiftIdentifier(name),
        light: value.trim(),
        dark: value.trim(),
      });
    }
    continue;
  }

  if (isRGBTriplet(value)) {
    const darkValue = dark.get(name);
    if (!darkValue) {
      throw new Error(
        `colour token ${name} exists in :root but has no .dark counterpart. ` +
          `design-system/validate.mjs would fail on this too.`
      );
    }
    colorTokens.push({
      name,
      id: swiftIdentifier(name),
      light: parseRGBTriplet(value, name),
      dark: parseRGBTriplet(darkValue, name),
    });
    continue;
  }

  // Composite values: shadows, lens gradients, liquid backgrounds. These are
  // CSS expressions that cannot be represented as a SwiftUI Color. They are
  // emitted verbatim so the native layer can decide how to express them
  // (shadows become .shadow(...), gradients become LinearGradient/RadialGradient).
  compositeTokens.push({
    name,
    id: swiftIdentifier(name),
    light: value.trim(),
    dark: (dark.get(name) ?? value).trim(),
  });
}

// --- Emit Swift -------------------------------------------------------------

const header = `// swiftlint:disable all
//
//  GeneratedTokens.swift
//  RIVA
//
//  GENERATED FILE — DO NOT EDIT BY HAND.
//  Source of truth: design-system/tokens.css
//  Regenerate:      node ios/scripts/generate-tokens.mjs
//  Verify:          node ios/scripts/generate-tokens.mjs --check
//
//  ${colorTokens.length} colour tokens (light + dark) and ${scalarTokens.length} theme-independent tokens.
//

import SwiftUI

/// Every colour token from \`design-system/tokens.css\`, with its light and dark
/// value preserved exactly as declared. Values are RGB triplets in the CSS; here
/// they are 0...1 \`Double\` components, which is what SwiftUI wants.
///
/// A token is a *meaning*, not a pigment. Views should reach for the semantic
/// names (\`text\`, \`surface1\`, \`finPositive\`) rather than the foundation ramp.
enum RIVAColorToken: String, CaseIterable, Sendable {
`;

const colorCases = colorTokens
  .map((t) => `    case ${t.id} = "${t.name}"`)
  .join("\n");

const colorValues = colorTokens
  .map((t) => {
    const l = t.light;
    const d = t.dark;
    return (
      `        case .${t.id}:\n` +
      `            return RIVAColor(light: .init(${l.r}, ${l.g}, ${l.b}), dark: .init(${d.r}, ${d.g}, ${d.b}))`
    );
  })
  .join("\n");

const swift = `${header}${colorCases}

    /// The light/dark pair for this token.
    var pair: RIVAColor {
        switch self {
${colorValues}
        }
    }
}

/// An sRGB colour pair. Both components are always present: \`tokens.css\`
/// guarantees every colour token has a \`.dark\` counterpart, and the generator
/// fails the build if one is missing.
struct RIVAColor: Sendable, Equatable {
    let light: RGBComponents
    let dark: RGBComponents

    func components(for scheme: ColorScheme) -> RGBComponents {
        scheme == .dark ? dark : light
    }

    /// Resolves to a SwiftUI \`Color\` that follows the environment colour scheme.
    ///
    /// Built from a dynamic \`UIColor\` on iOS so the value is resolved by the
    /// system at draw time (correct in both themes, and correct inside
    /// snapshots). On macOS, where the package also compiles for the test host,
    /// \`UIColor\` does not exist, so the light value is used directly.
    var color: Color {
        #if canImport(UIKit)
        Color(UIColor { traits in
            let c = components(for: traits.userInterfaceStyle == .dark ? .dark : .light)
            return UIColor(red: c.red, green: c.green, blue: c.blue, alpha: 1)
        })
        #else
        Color(.sRGB, red: light.red, green: light.green, blue: light.blue, opacity: 1)
        #endif
    }
}

/// 0...1 sRGB components. Kept separate from \`Color\` so tests can assert exact
/// values without round-tripping through UIColor's colour space conversions.
struct RGBComponents: Sendable, Equatable {
    let red: Double
    let green: Double
    let blue: Double

    init(_ r: Int, _ g: Int, _ b: Int) {
        self.red = Double(r) / 255.0
        self.green = Double(g) / 255.0
        self.blue = Double(b) / 255.0
    }

    /// 0...255 integer channels, for assertions against tokens.css.
    var bytes: (r: Int, g: Int, b: Int) {
        (
            Int((red * 255).rounded()),
            Int((green * 255).rounded()),
            Int((blue * 255).rounded())
        )
    }
}

// MARK: - Theme-independent tokens

/// Radius, spacing, motion and layout values. Declared once in \`:root\` and
/// deliberately identical in both themes — \`validate.mjs\` forbids re-declaring
/// these under \`.dark\`, and so does this generator.
enum RIVAScalarToken: String, CaseIterable, Sendable {
${scalarTokens.map((t) => `    case ${t.id} = "${t.name}"`).join("\n")}

    /// Numeric value in points (px and ms are both unitless numbers in SwiftUI
    /// once you use them as \`CGFloat\` / \`TimeInterval\`).
    var number: Double? {
        switch self {
${scalarTokens
  .filter((t) => t.kind === "number")
  .map((t) => `        case .${t.id}: return ${t.value}`)
  .join("\n")}
        default: return nil
        }
    }

    /// Raw string for values that are not plain numbers (easing curves).
    var rawValue_: String? {
        switch self {
${scalarTokens
  .filter((t) => t.kind === "string")
  .map((t) => `        case .${t.id}: return "${t.value}"`)
  .join("\n")}
        default: return nil
        }
    }
}

// MARK: - Composite tokens (shadows, gradients)

/// Values that are CSS expressions rather than single colours. Emitted verbatim
/// so the native layer can translate them deliberately (a box-shadow becomes a
/// SwiftUI \`.shadow\`, a radial-gradient becomes a \`RadialGradient\`) instead of
/// silently dropping them.
enum RIVACompositeToken: String, CaseIterable, Sendable {
${compositeTokens.map((t) => `    case ${t.id} = "${t.name}"`).join("\n")}

    var lightValue: String {
        switch self {
${compositeTokens.map((t) => `        case .${t.id}: return ${JSON.stringify(t.light)}`).join("\n")}
        }
    }

    var darkValue: String {
        switch self {
${compositeTokens.map((t) => `        case .${t.id}: return ${JSON.stringify(t.dark)}`).join("\n")}
        }
    }
}
`;

if (CHECK) {
  const existing = existsSync(OUT_FILE) ? readFileSync(OUT_FILE, "utf8") : "";
  if (existing !== swift) {
    console.error("[tokens] GeneratedTokens.swift is out of date. Run: node ios/scripts/generate-tokens.mjs");
    process.exit(1);
  }
  console.log("[tokens] up to date");
  process.exit(0);
}

writeFileSync(OUT_FILE, swift, "utf8");
console.log(
  `[tokens] wrote ${OUT_FILE}\n` +
    `         ${colorTokens.length} colour tokens, ${scalarTokens.length} scalar tokens`
);
