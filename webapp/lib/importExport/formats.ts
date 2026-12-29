import { generate } from "../../../design-system/exports/generate";
import {
  report,
  type Format,
  type Row,
  type Context,
} from "../../../design-system/exports/report";
import { downloadBlob } from "./csv";

export type Archive = import("jszip");
export type Pdf = import("jspdf").jsPDF;

export async function downloadReport(
  rows: Row[],
  context: Context,
  format: Format,
) {
  const data = report(rows, context);
  const base = "riva-transactions-" + data.period.replace(" to ", "_");
  const file = await generate(data, format, base, {
    archive: async () => new (await import("jszip")).default(),
    pdf: async () =>
      new (await import("jspdf")).jsPDF({
        unit: "pt",
        format: "a4",
        compress: true,
      }),
  });
  const filename = base + "." + format;
  downloadBlob(filename, file);
  return filename;
}
