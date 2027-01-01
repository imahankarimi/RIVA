/** Response presentation, never a financial inference layer. Only explicit,
 * well-formed Markdown tables become structured tables. Values stay strings. */
export type ResponseBlock = { kind: "text"; text: string } | { kind: "table"; headers: string[]; rows: string[][] };
function cells(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.includes("|") || trimmed.includes("\\|")) return null;
  const row = trimmed.replace(/^\|/, "").replace(/\|$/, "").split("|").map(value => value.trim());
  return row.length > 1 ? row : null;
}
export function responseBlocks(content: string): ResponseBlock[] {
  const lines = content.split("\n");
  const blocks: ResponseBlock[] = [];
  let prose: string[] = [];
  let fenced = false;
  const flush = () => { if (prose.length) blocks.push({ kind: "text", text: prose.join("\n") }); prose = []; };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (/^\s*```/.test(line)) fenced = !fenced;
    const headers = !fenced ? cells(line) : null;
    const separator = headers ? cells(lines[i + 1] ?? "") : null;
    if (!headers || !separator || headers.length !== separator.length || !headers.every(Boolean) || !separator.every(cell => /^:?-{3,}:?$/.test(cell))) { prose.push(line); continue; }
    const rows: string[][] = [];
    let next = i + 2;
    for (; next < lines.length; next++) {
      const row = cells(lines[next]!);
      if (!row || row.length !== headers.length) break;
      rows.push(row);
    }
    if (!rows.length) { prose.push(line); continue; }
    flush(); blocks.push({ kind: "table", headers, rows }); i = next - 1;
  }
  flush(); return blocks;
}
/** An explicit numeric-looking cell is formatted typographically only; no
 * parsing, rounding, coercion or chart inference from response prose. */
export function numericCell(value: string) {
  return /^[\s+−\-()$€£]*[0-9۰-۹٠-٩][0-9۰-۹٠-٩.,٬٫\s]*(?:[%٪]|\s*(?:USD|EUR|GBP|IRR|TOMAN|تومان|ریال))?\s*\)?$/i.test(value);
}
export function safeResponseLink(value: string): string | null {
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:" ? url.href : null; }
  catch { return null; }
}
