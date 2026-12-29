import type { Archive } from "@/lib/importExport/formats";
import { xml, type Report, type Balance } from "./report";

type Cell =
  | string
  | number
  | { date: string }
  | { value: number; formula: string };
type Sheet = {
  name: string;
  widths: number[];
  rows: Cell[][];
  digits: number;
  filter: boolean;
};
const col = (i: number) => String.fromCharCode(65 + i);
const declaration = '<?xml version="1.0" encoding="UTF-8"?>';
const odsMime = "application/vnd.oasis.opendocument.spreadsheet";

function sheets(r: Report): Sheet[] {
  return r.groups.flatMap((g) => {
    const suffix = r.groups.length === 1 ? "" : " " + g.currency;
    const base = (
      name: string,
      widths: number[],
      labels: string[],
      rows: Cell[][],
      filter = true,
    ): Sheet => ({
      name: name + suffix,
      widths,
      digits: g.digits,
      filter,
      rows: [
        [
          "R I V A     /     " +
            name.toUpperCase() +
            "     /     " +
            g.currency,
        ],
        [r.business + "    |    " + r.scope + "    |    " + r.period],
        [
          "Generated " +
            r.generated +
            "    |    Includes posted and pending activity",
        ],
        labels,
        ...rows,
      ],
    });
    const analysis = (
      name: string,
      first: string,
      items: Balance[],
      filter = true,
    ) =>
      base(
        name,
        [36, 13, 23, 23, 23],
        [first, "Entries", "Income", "Expenses", "Net movement"],
        items.map((b, i) => [
          b.label,
          b.count,
          b.income / g.scale,
          b.expenses / g.scale,
          { value: b.net / g.scale, formula: `C${i + 5}-D${i + 5}` },
        ]),
        filter,
      );
    const summary = analysis(
      "Overview",
      "Status",
      [g.posted, g.pending, g.total],
      false,
    );
    // Keep an explicit basis and reconciliation context on the first tab.
    summary.rows.push(
      ["Reporting notes"],
      [
        "Running net starts at zero and includes pending activity. It is not an account balance.",
      ],
    );
    if (g.trend) summary.rows.push([g.trend]);
    if (g.insight) summary.rows.push([g.insight]);
    const ledger = base(
      "Transactions",
      [16, 46, 28, 23, 14, 15, 42, 23],
      [
        "Date",
        "Description",
        "Category",
        "Amount",
        "Currency",
        "Status",
        "Transaction ID",
        "Running net",
      ],
      g.lines.map(({ row, running }) => [
        { date: row.date.slice(0, 10) },
        row.description,
        row.category,
        row.amount,
        row.currency,
        row.status,
        row.id,
        running / g.scale,
      ]),
      false,
    );
    // Keep the register in chronological order. Filterable analysis tabs are
    // independent of its running net, which is a snapshot of the selection.
    return [
      summary,
      ledger,
      analysis("Monthly", "Month", g.monthly),
      analysis("Categories", "Category", g.breakdown),
    ];
  });
}

function height(row: Cell[], s: Sheet, i: number) {
  if (row.length === 1 && i !== 0)
    return Math.max(26, 18 * Math.ceil(String(row[0]).length / 78) + 8);
  if (i < 4) return [33, 26, 22, 26][i]!;
  const lines = row.reduce<number>(
    (max, c, j) =>
      typeof c !== "string"
        ? max
        : Math.max(
            max,
            c
              .split(/\r\n?|\n/)
              .reduce(
                (n, line) =>
                  n +
                  Math.max(1, Math.ceil(line.length / (s.widths[j]! * 0.77))),
                0,
              ),
          ),
    1,
  );
  return Math.min(409, lines * 16 + 10);
}

const styles = [
  ["0B2137", "FFFFFF", 14, true],
  ["E4F3F1", "0B514E", 11, true],
  ["F0F5F8", "466077", 10, false],
  ["106B68", "FFFFFF", 10, true],
  ["FFFFFF", "18344A", 10, false],
  ["F0F5F8", "18344A", 10, false],
  ["E4F3F1", "0B514E", 10, true],
] as const;
function style(s: Sheet, i: number) {
  return s.rows[i]?.length === 1 && i >= 7
    ? i === 7
      ? 3
      : 2
    : i < 4
      ? i
      : s.name.startsWith("Overview") && i === 6
        ? 6
        : 4 + (i % 2);
}
function numberPattern(digits: number) {
  return "#,##0" + (digits ? "." + "0".repeat(digits) : "");
}

function xlsx(zip: Archive, tabs: Sheet[]) {
  const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const office =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const rel = (entries: string[][]) =>
    declaration +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    entries
      .map(
        ([kind, path], i) =>
          `<Relationship Id="rId${i + 1}" Type="${office}/${kind}" Target="${path}"/>`,
      )
      .join("") +
    "</Relationships>";
  const entries = tabs.map((_, i) => [
    "worksheet",
    `worksheets/sheet${i + 1}.xml`,
  ]);
  zip.file("_rels/.rels", rel([["officeDocument", "xl/workbook.xml"]]));
  zip.file(
    "xl/_rels/workbook.xml.rels",
    rel([...entries, ["styles", "styles.xml"]]),
  );
  zip.file(
    "[Content_Types].xml",
    declaration +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[["sheet", "workbook.xml"], ["styles", "styles.xml"], ...entries].map(([k, p]) => `<Override PartName="/xl/${p}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${k === "sheet" ? "sheet.main" : k}+xml"/>`).join("")}</Types>`,
  );
  zip.file(
    "xl/workbook.xml",
    declaration +
      `<workbook xmlns="${ns}" xmlns:r="${office}"><sheets>${tabs.map((s, i) => `<sheet name="${xml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
  );
  const formats = [
    ...new Set(tabs.map((t) => numberPattern(t.digits))),
    "yyyy-mm-dd",
  ];
  const xfs = new Map<string, number>();
  for (const [index, s] of tabs.entries()) {
    if (s.rows.length > 1048576) throw Error("Excel row limit");
    const end = col(s.widths.length - 1);
    const merged = s.rows.flatMap((row, i) =>
      row.length === 1 ? [i + 1] : [],
    );
    const body = s.rows
      .map((row, i) => {
        const cells = row
          .map((c, j) => {
            const date = typeof c === "object" && "date" in c;
            const fmt = date
              ? "yyyy-mm-dd"
              : typeof c === "string" || j === 1
                ? ""
                : numberPattern(s.digits);
            const st = style(s, i);
            const xf = `<xf fontId="${st}" fillId="${st + 2}" borderId="0" xfId="0" numFmtId="${fmt ? 164 + formats.indexOf(fmt) : 0}" applyNumberFormat="1" applyFill="1" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1" indent="1" horizontal="${typeof c === "string" ? "left" : "right"}"/></xf>`;
            if (!xfs.has(xf)) xfs.set(xf, xfs.size + 1);
            const tag = `<c r="${col(j)}${i + 1}" s="${xfs.get(xf)}"`;
            if (typeof c === "string") {
              if (c.length > 32767) throw Error("Excel cell limit");
              return (
                tag +
                ` t="inlineStr"><is><t xml:space="preserve">${xml(c.replace(/_x[\da-f]{4}_/gi, (m) => "_x005F_" + m.slice(1)))}</t></is></c>`
              );
            }
            const value =
              typeof c === "number"
                ? c
                : "date" in c
                  ? Date.parse(c.date) / 86400000 + 25569
                  : c.value;
            return (
              tag +
              ">" +
              (typeof c === "object" && "formula" in c
                ? `<f>${c.formula}</f>`
                : "") +
              `<v>${value}</v></c>`
            );
          })
          .join("");
        return `<row r="${i + 1}" ht="${height(row, s, i)}" customHeight="1">${cells}</row>`;
      })
      .join("");
    zip.file(
      "xl/worksheets/sheet" + (index + 1) + ".xml",
      declaration +
        `<worksheet xmlns="${ns}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${body}</sheetData>${s.filter ? `<autoFilter ref="A4:${end}${s.rows.length}"/>` : ""}<mergeCells count="${merged.length}">${merged.map((n) => `<mergeCell ref="A${n}:${end}${n}"/>`).join("")}</mergeCells><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;LRIVA&amp;R&amp;P / &amp;N</oddFooter></headerFooter></worksheet>`,
    );
  }
  zip.file(
    "xl/styles.xml",
    declaration +
      `<styleSheet xmlns="${ns}"><numFmts count="${formats.length}">${formats.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${f}"/>`).join("")}</numFmts><fonts count="7">${styles.map(([, fg, size, b]) => `<font>${b ? "<b/>" : ""}<sz val="${size}"/><color rgb="FF${fg}"/><name val="Calibri"/></font>`).join("")}</fonts><fills count="9"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${styles.map(([bg]) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${bg}"/></patternFill></fill>`).join("")}</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="4" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.size + 1}"><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0"/>${[...xfs.keys()].join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  );
}
function ods(zip: Archive, tabs: Sheet[]) {
  zip.file("mimetype", odsMime, { compression: "STORE" });
  zip.file(
    "META-INF/manifest.xml",
    declaration +
      `<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:media-type="${odsMime}" manifest:full-path="/"/><manifest:file-entry manifest:media-type="text/xml" manifest:full-path="content.xml"/></manifest:manifest>`,
  );
  const ns = ["office", "table", "text", "style", "number", "fo", "of"]
    .map(
      (n) =>
        `xmlns:${n}="urn:oasis:names:tc:opendocument:xmlns:${n === "fo" ? "xsl-fo-compatible" : n === "of" ? "of" : n === "number" ? "datastyle" : n}:${n === "of" ? "1.2" : "1.0"}"`,
    )
    .join(" ");
  const auto = new Set<string>();
  auto.add(
    '<number:date-style style:name="Date"><number:year number:style="long"/><number:text>-</number:text><number:month number:style="long"/><number:text>-</number:text><number:day number:style="long"/></number:date-style>',
  );
  const body = tabs
    .map((s) => {
      auto.add(
        `<number:number-style style:name="N${s.digits}"><number:number number:decimal-places="${s.digits}" number:min-integer-digits="1" number:grouping="true"/></number:number-style>`,
      );
      const widths = s.widths
        .map((w) => {
          auto.add(
            `<style:style style:name="W${w}" style:family="table-column"><style:table-column-properties style:column-width="${w * 0.22}cm"/></style:style>`,
          );
          return `<table:table-column table:style-name="W${w}"/>`;
        })
        .join("");
      const rows = s.rows.map((row, i) => {
        const h = height(row, s, i);
        auto.add(
          `<style:style style:name="H${h}" style:family="table-row"><style:table-row-properties style:min-row-height="${h}pt" style:use-optimal-row-height="true"/></style:style>`,
        );
        const cells = row
          .map((c, j) => {
            const st = style(s, i),
              [bg, fg, size, bold] = styles[st]!;
            const fmt =
              typeof c === "string" || j === 1
                ? ""
                : typeof c === "object" && "date" in c
                  ? "Date"
                  : "N" + s.digits;
            const id = "C" + st + fmt;
            auto.add(
              `<style:style style:name="${id}" style:family="table-cell" ${fmt ? 'style:data-style-name="' + fmt + '"' : ""}><style:table-cell-properties fo:background-color="#${bg}" fo:padding="0.11cm" fo:wrap-option="wrap" style:vertical-align="middle"/><style:text-properties fo:font-size="${size}pt" fo:font-weight="${bold ? "bold" : "normal"}" fo:color="#${fg}"/></style:style>`,
            );
            const tag = `<table:table-cell table:style-name="${id}" `;
            if (typeof c === "string") {
              const content = xml(c)
                .replace(/\n/g, "<text:line-break/>")
                .replace(/\t/g, "<text:tab/>")
                .replace(/^ +| +$| {2,}/gm, (m) => `<text:s text:c="${m.length}"/>`);
              return (
                tag +
                (row.length === 1
                  ? `table:number-columns-spanned="${s.widths.length}" `
                  : "") +
                `office:value-type="string"><text:p>${content}</text:p></table:table-cell>` +
                (row.length === 1
                  ? "<table:covered-table-cell/>".repeat(s.widths.length - 1)
                  : "")
              );
            }
            if (typeof c === "object" && "date" in c)
              return (
                tag +
                `office:value-type="date" office:date-value="${c.date}"><text:p>${c.date}</text:p></table:table-cell>`
              );
            const v = typeof c === "number" ? c : c.value;
            const formula =
              typeof c === "number"
                ? ""
                : `table:formula="of:=[.C${i + 1}]-[.D${i + 1}]" `;
            return (
              tag +
              formula +
              `office:value-type="float" office:value="${v}"><text:p>${v}</text:p></table:table-cell>`
            );
          })
          .join("");
        return `<table:table-row table:style-name="H${h}">${cells}</table:table-row>`;
      });
      return `<table:table table:name="${xml(s.name)}">${widths}<table:table-header-rows>${rows.slice(0, 4).join("")}</table:table-header-rows>${rows.slice(4).join("")}</table:table>`;
    })
    .join("");
  zip.file(
    "content.xml",
    declaration +
      `<office:document-content office:version="1.2" ${ns}><office:automatic-styles>${[...auto].join("")}</office:automatic-styles><office:body><office:spreadsheet>${body}</office:spreadsheet></office:body></office:document-content>`,
  );
}

export function workbook(zip: Archive, r: Report, format: "xlsx" | "ods") {
  const tabs = sheets(r);
  if (format === "xlsx") xlsx(zip, tabs);
  else ods(zip, tabs);
  return zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    mimeType:
      format === "xlsx"
        ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        : odsMime,
  });
}
