import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { parseTheme } from "./quality.mjs";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
const light = parseTheme(css, ":root");
const dark = parseTheme(css, ".dark");
const expected = {
  "--c-fin-revenue-fill": "57 185 138",
  "--c-fin-revenue-depth": "25 120 92",
  "--c-fin-expense-fill": "217 97 112",
  "--c-fin-expense-depth": "135 56 73",
  "--c-fin-positive-fill": "57 185 138",
  "--c-fin-negative-fill": "217 97 112",
  "--c-chart-1": "57 185 138",
  "--c-chart-5": "217 97 112",
};

function resolve(tokens, name) {
  const value = tokens.get(name);
  assert.ok(value, name);
  const alias = /^var\((--[\w-]+)\)$/.exec(value);
  return alias ? resolve(tokens, alias[1]) : value;
}

function luminance(value) {
  const channels = value.split(" ").map(channel => Number(channel) / 255);
  return channels.reduce((sum, channel, i) => {
    const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126, 0.7152, 0.0722][i];
  }, 0);
}

for (const [theme, entries] of [["light", light], ["dark", [...light, ...dark]]]) {
  test(`${theme}: exact financial marks and readable financial labels`, () => {
    const tokens = new Map(entries.map(({ name, value }) => [name, value]));
    for (const [name, value] of Object.entries(expected)) assert.equal(resolve(tokens, name), value, name);
    for (const role of ["revenue", "expense", "positive", "negative"]) {
      const text = luminance(resolve(tokens, `--c-fin-${role}`));
      for (const surface of ["--c-surface", `--c-fin-${role}-surface`]) {
        const bg = luminance(resolve(tokens, surface));
        assert.ok((Math.max(text, bg) + 0.05) / (Math.min(text, bg) + 0.05) >= 4.5, `${role} on ${surface}`);
      }
    }
  });
}

test("Advisor inherits exact series values in both apps", () => {
  const scoped = css.split("/* Advisor workspace compatibility.")[1];
  assert.ok(scoped);
  for (const name of Object.keys(expected)) assert.doesNotMatch(scoped, new RegExp(`${name}\\s*:`));
});
