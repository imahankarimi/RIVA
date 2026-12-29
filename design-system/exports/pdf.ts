import type { Pdf } from "@/lib/importExport/formats";
import type { Report, Balance } from "./report";

const navy = "#0B2137",
  teal = "#00766F",
  mint = "#64E4C3",
  red = "#AE3C45",
  muted = "#516579",
  paper = "#F1F6F8",
  white = "#FFFFFF";

export async function renderPdf(doc: Pdf, r: Report) {
  doc.setProperties({
    title: r.business + " | Transaction statement",
    author: "RIVA",
    subject: r.period,
  });
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const unicode = (s: string) => /[^\x20-\x7e]/.test(s);
  // Browser shaping preserves joined Persian and mixed-direction text. Western
  // numbers and ordinary Latin text stay searchable native PDF text.
  if (
    r.rows.some((row) => unicode(row.description + row.category)) ||
    unicode(r.business + r.scope)
  )
    await document.fonts.load("14px Vazirmatn").catch(() => []);
  function font(size: number, bold: boolean) {
    doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);
    ctx.font =
      (bold ? "600 " : "400 ") + size * 4 + "px Vazirmatn, Arial, sans-serif";
  }
  function measure(s: string) {
    return unicode(s) ? ctx.measureText(s).width / 4 : doc.getTextWidth(s);
  }
  function text(
    s: string,
    x: number,
    y: number,
    size = 9,
    color = navy,
    bold = false,
    right = false,
    width = 515,
  ) {
    if (!s) return;
    font(size, bold);
    const w = measure(s);
    if (w > width) {
      size *= width / w;
      font(size, bold);
    }
    if (!unicode(s)) {
      doc
        .setTextColor(color)
        .text(s, x, y, { align: right ? "right" : "left" });
      return;
    }
    canvas.width = Math.ceil(measure(s) * 4) + 10;
    canvas.height = Math.ceil(size * 8);
    font(size, bold);
    ctx.fillStyle = color;
    ctx.textAlign = "left";
    ctx.direction = /^[\u0600-\u06ff]/.test(s) ? "rtl" : "ltr";
    ctx.fillText(s, 4, size * 5);
    doc.addImage(
      canvas.toDataURL("image/png"),
      "PNG",
      x - (right ? canvas.width / 4 : 0),
      y - size * 1.25,
      canvas.width / 4,
      canvas.height / 4,
    );
  }
  function wrap(s: string, width: number, size = 9) {
    font(size, false);
    const lines: string[] = [];
    for (const part of s.replace(/\t/g, "    ").split(/\r\n?|\n/)) {
      let line = "";
      for (const token of part.split(/(\s+)/)) {
        if (line && measure(line + token) > width) {
          lines.push(line);
          line = "";
        }
        if (measure(token) > width) {
          for (const ch of token) {
            if (measure(line + ch) > width) {
              lines.push(line);
              line = "";
            }
            line += ch;
          }
        } else line += token;
      }
      lines.push(line);
    }
    return lines;
  }
  const rect = (x: number, y: number, w: number, h: number, c: string) =>
    doc.setFillColor(c).rect(x, y, w, h, "F");
  let y = 0,
    page = 0;
  for (const g of r.groups) {
    const money = g.money;
    function header() {
      if (page++) doc.addPage();
      rect(0, 0, 596, 5, teal);
      text("R I V A", 36, 37, 15, teal, true);
      text("TRANSACTION STATEMENT", 115, 36, 8, muted, true);
      text(r.business, 559, 37, 11, navy, true, true, 292);
      text(r.scope + "   /   " + r.period, 36, 59, 9, muted, false, false, 365);
      text(
        g.currency + "   /   " + g.total.count + " entries",
        559,
        59,
        9,
        teal,
        true,
        true,
        146,
      );
      y = 76;
    }
    header();
    doc.setFillColor(navy).roundedRect(36, y, 523, 106, 9, 9, "F");
    const b = g.total;
    text("NET MOVEMENT   /   " + g.currency, 53, y + 24, 9, mint, true);
    text(money(b.net), 53, y + 60, 29, white, true, false, 242);
    text("Includes posted and pending entries", 53, y + 86, 9, white);
    for (const [i, label] of ["Income", "Expenses"].entries()) {
      text(label, 320, y + 30 + i * 39, 10, white);
      text(
        money(i ? b.expenses : b.income),
        540,
        y + 30 + i * 39,
        14,
        i ? "#FFB6AE" : mint,
        true,
        true,
        155,
      );
    }
    const volume = b.income + b.expenses;
    if (volume) {
      rect(320, y + 84, 220, 4, "#FFB6AE");
      if (b.income) rect(320, y + 84, (220 * b.income) / volume, 4, mint);
    }
    y += 125;
    const columns = [44, 247, 343, 443, 551];
    function heading(title: string, labels: string[]) {
      text(title, 36, y + 11, 12, navy, true);
      y += 21;
      rect(36, y, 523, 21, navy);
      labels.forEach((s, i) =>
        text(s, columns[i]!, y + 14, 8, white, true, i > 0),
      );
      y += 21;
    }
    function table(title: string, items: Balance[]) {
      const labels = [
        items === g.monthly
          ? "Month"
          : items === g.breakdown
            ? "Category"
            : "Status",
        "Count",
        "Income",
        "Expenses",
        "Net",
      ];
      const peak = items.reduce(
        (max, b) => Math.max(max, b.income, b.expenses),
        1,
      );
      const start = (continued = false) =>
        heading(title + (continued ? "   /   continued" : ""), labels);
      if (y > 709) header();
      start();
      for (const [i, item] of items.entries()) {
        const lines = wrap(item.label, 153);
        let first = true;
        while (lines.length) {
          if (y + Math.min(lines.length, 50) * 12 + 10 > 780) {
            header();
            start(true);
          }
          const chunk = lines.splice(0, Math.floor((780 - y - 10) / 12));
          const h = 10 + 12 * chunk.length;
          if (i % 2 === 0) rect(36, y, 523, h, paper);
          chunk.forEach((s, k) => text(s, 44, y + 14 + 12 * k));
          if (first) {
            if (items === g.monthly) {
              if (item.income)
                rect(102, y + 7, (83 * item.income) / peak, 3, teal);
              if (item.expenses)
                rect(102, y + 12, (83 * item.expenses) / peak, 3, red);
            }
            [
              String(item.count),
              money(item.income),
              money(item.expenses),
              money(item.net),
            ].forEach((v, j) =>
              text(
                v,
                columns[j + 1]!,
                y + 14,
                9,
                j === 3 ? (item.net < 0 ? red : teal) : navy,
                j === 3,
                true,
                [43, 90, 94, 101][j]!,
              ),
            );
          }
          first = false;
          y += h;
        }
      }
      y += 12;
    }
    table("01    Entry status", [g.posted, g.pending, g.total]);
    table("02    Monthly activity", g.monthly);
    if (g.trend) {
      if (y > 765) header();
      text(g.trend, 40, y + 9, 9, teal);
      y += 22;
    }
    table("03    Category breakdown", g.breakdown);
    if (g.insight)
      for (const line of wrap(g.insight, 505)) {
        if (y > 765) header();
        text(line, 40, y + 10, 9, teal);
        y += 13;
      }
    y += 7;
    const register = (continued = false) => {
      heading(
        "04    Transaction register" + (continued ? "   /   continued" : ""),
        ["Date  /  Description", "", "Status", "Amount", "Running net"],
      );
    };
    if (y > 668) header();
    register();
    for (const [i, { row, amount, running }] of g.lines.entries()) {
      const detail = [
        ...wrap(row.description, 168).map((s) => ({ s, sub: false })),
        ...wrap(row.category + "   /   ID " + row.id, 168, 8).map((s) => ({
          s,
          sub: true,
        })),
      ];
      let first = true;
      while (detail.length) {
        const bottom = i === g.lines.length - 1 ? 755 : 780;
        if (y + 12 * Math.min(detail.length, 50) + 11 > bottom && y > 118) {
          header();
          register(true);
        }
        const chunk = detail.splice(0, Math.floor((bottom - y - 11) / 12));
        const h = 11 + chunk.length * 12;
        if (i % 2 === 0) rect(36, y, 523, h, paper);
        text(
          first ? row.date.slice(0, 10) : "continued",
          44,
          y + 15,
          8.5,
          muted,
        );
        chunk.forEach(({ s, sub }, k) =>
          text(s, 104, y + 15 + k * 12, sub ? 8 : 9, sub ? muted : navy),
        );
        if (first) {
          text(
            row.status,
            343,
            y + 15,
            8.5,
            row.status === "posted" ? teal : "#925315",
            false,
            true,
          );
          text(
            money(amount),
            443,
            y + 15,
            9,
            amount < 0 ? red : teal,
            true,
            true,
            93,
          );
          text(money(running), 551, y + 15, 9, navy, false, true, 101);
        }
        first = false;
        y += h;
      }
    }
    if (y > 755) header();
    rect(36, y, 523, 25, teal);
    text("Net movement   /   " + g.currency, 44, y + 16, 9, white, true);
    text(money(g.total.net), 551, y + 16, 10, white, true, true, 245);
  }
  for (let n = 1; n <= page; n++) {
    doc.setPage(n);
    rect(36, 793, 523, 0.6, "#CFDCE3");
    text(
      "Running net starts at zero for this selection. It is not an account balance.",
      36,
      807,
      8,
      muted,
    );
    text(
      "RIVA    /    Generated " +
        r.generated.slice(0, 16).replace("T", " ") +
        " UTC",
      36,
      823,
      8,
      muted,
    );
    text(n + "   /   " + page, 559, 823, 9, navy, true, true);
  }
  return doc.output("blob");
}
