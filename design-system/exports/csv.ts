/** Keep numeric negatives numeric, and neutralize spreadsheet formulas in text. */
export function toCsv(rows: Record<string, string | number>[]) {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]!);
  const escape = (v: string | number) => {
    const s =
      typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" + v : String(v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return (
    "\ufeff" +
    [
      headers.join(","),
      ...rows.map((row) =>
        headers.map((key) => escape(row[key] ?? "")).join(","),
      ),
    ].join("\r\n") +
    "\r\n"
  );
}

/** Stop after the preview window, including embedded line breaks within quotes. */
export function parseCsvPreview(text: string, maxRows = 5) {
  const data: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false;
  for (
    let i = text.startsWith("\ufeff") ? 1 : 0;
    i <= text.length && data.length <= maxRows;
    i++
  ) {
    const c = text[i];
    if (c === '"' && (quoted || !field)) {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (
      c === undefined ||
      (!quoted && (c === "," || c === "\n" || c === "\r"))
    ) {
      row.push(field);
      field = "";
      if (c !== ",") {
        if (row.length > 1 || row[0]?.trim()) data.push(row);
        row = [];
        if (c === "\r" && text[i + 1] === "\n") i++;
      }
    } else field += c;
  }
  return { headers: data.shift() ?? [], rows: data };
}
