/** Normalize common Persian/Arabic keyboard variants and whitespace without changing article text. */
export function normalizeGuideSearch(value: string) {
  return value.normalize("NFKC").toLowerCase()
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک")
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/‌/g, " ").replace(/\s+/g, " ").trim();
}

export function matchGuide(query: string, ...fields: string[]) {
  const tokens = normalizeGuideSearch(query).split(" ").filter(Boolean);
  const searchable = normalizeGuideSearch(fields.join(" "));
  return tokens.every((token) => searchable.includes(token));
}
