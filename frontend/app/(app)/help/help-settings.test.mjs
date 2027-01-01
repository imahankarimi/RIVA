import { test } from "node:test";
import assert from "node:assert/strict";
import { matchGuide, normalizeGuideSearch } from "./help-search.ts";
import { settingsTabFromHash } from "../settings/settings-navigation.ts";

test("search is case-insensitive, token-aware and matches across guide fields", () => {
  assert.equal(matchGuide("  CHANGE  password ", "How do I change", "my password?"), true);
  assert.equal(matchGuide("account missing", "Account and transaction search"), false);
  assert.equal(matchGuide(" ", "Any guide"), true);
});

test("Persian keyboard variants and half-space normalize consistently", () => {
  assert.equal(normalizeGuideSearch("كسب‌وكار يک"), "کسب وکار یک");
  assert.equal(matchGuide("كسب وكار", "كسب‌وكار"), true);
  assert.equal(matchGuide("رمز عبور", "چگونه رمز عبورم را تغییر دهم؟"), true);
});

test("settings navigation preserves all valid deep links and fails safe on unknown hashes", () => {
  for (const id of ["profile", "security", "business", "ai", "appearance", "language", "data"]) {
    assert.equal(settingsTabFromHash("#" + id), id);
    assert.equal(settingsTabFromHash(id), id);
  }
  assert.equal(settingsTabFromHash("#unsupported"), "profile");
  assert.equal(settingsTabFromHash(""), "profile");
});
