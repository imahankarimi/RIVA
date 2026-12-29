import JSZip from "jszip";
import { report, type Row } from "../../../design-system/exports/report";
import { workbook } from "../../../design-system/exports/workbook";

/** Compatibility entry for the original mobile six-column writer. */
export async function spreadsheet(
  rows: (Omit<Row, "id"> & { id?: string })[],
  format: "xlsx" | "ods",
) {
  const data = report(
    rows.map((row) => ({ ...row, id: row.id ?? "" })),
    {
      business: "RIVA",
      scope: "Selected entries",
      generated: new Date().toISOString(),
    },
  );
  return (await workbook(new JSZip(), data, format)).arrayBuffer();
}
