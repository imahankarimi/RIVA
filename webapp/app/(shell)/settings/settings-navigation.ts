const TAB_IDS = ["profile", "security", "business", "ai", "appearance", "language", "data"] as const;
export type TabId = typeof TAB_IDS[number];

/** Accept deep links, including the legacy #business anchor, and safe defaults. */
export function settingsTabFromHash(hash: string): TabId {
  const candidate = hash.replace(/^#/, "");
  return TAB_IDS.find((id) => id === candidate) ?? "profile";
}
