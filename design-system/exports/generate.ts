import type { Archive, Pdf } from "@/lib/importExport/formats";
import { toCsv } from "./csv";
import { toTxt, toXml, type Format, type Report } from "./report";
import { renderPdf } from "./pdf";
import { workbook } from "./workbook";

type Writers = { archive: () => Promise<Archive>; pdf: () => Promise<Pdf> };
export async function generate(
  r: Report,
  format: Format,
  base: string,
  writers: Writers,
): Promise<Blob> {
  switch (format) {
    case "csv":
      return new Blob([toCsv(r.rows)], { type: "text/csv;charset=utf-8" });
    case "json":
      return new Blob([JSON.stringify(r.rows, null, 2) + "\n"], {
        type: "application/json",
      });
    case "xml":
      return new Blob([toXml(r)], { type: "application/xml;charset=utf-8" });
    case "txt":
      return new Blob([toTxt(r)], { type: "text/plain;charset=utf-8" });
    case "pdf":
      return renderPdf(await writers.pdf(), r);
    case "xlsx":
    case "ods":
      return workbook(await writers.archive(), r, format);
    case "zip": {
      const zip = await writers.archive();
      const files = [
        "pdf",
        "xlsx",
        "ods",
        "txt",
        "csv",
        "json",
        "xml",
      ] as const;
      for (const ext of files)
        zip.file(base + "." + ext, await generate(r, ext, base, writers));
      zip.file(
        "manifest.json",
        JSON.stringify(
          {
            producer: "RIVA",
            business: r.business,
            generated: r.generated,
            scope: r.scope,
            period: r.period,
            transactions: r.rows.length,
            files: files.map((ext) => base + "." + ext),
            conventions:
              "Signed amounts. Running net includes pending entries and starts at zero. CSV prefixes formula-like text with an apostrophe. JSON retains original text.",
            totals: r.groups.map((g) => ({
              currency: g.currency,
              income: g.total.income / g.scale,
              expenses: g.total.expenses / g.scale,
              net: g.total.net / g.scale,
              postedNet: g.posted.net / g.scale,
              pendingNet: g.pending.net / g.scale,
            })),
          },
          null,
          2,
        ),
      );
      return zip.generateAsync({ type: "blob", compression: "DEFLATE" });
    }
  }
}
