export type Row = {
  id: string;
  date: string;
  description: string;
  category: string;
  amount: number;
  currency: string;
  status: string;
};
export type Format =
  | "csv"
  | "json"
  | "xml"
  | "txt"
  | "xlsx"
  | "ods"
  | "pdf"
  | "zip";
export type Context = { business: string; scope: string; generated: string };
export type Balance = {
  label: string;
  count: number;
  income: number;
  expenses: number;
  net: number;
};

function balance(label: string): Balance {
  return { label, count: 0, income: 0, expenses: 0, net: 0 };
}

function add(b: Balance, amount: number) {
  b.count++;
  b.income += Math.max(0, amount);
  b.expenses += Math.max(0, -amount);
  b.net = b.income - b.expenses;
  if (!Number.isSafeInteger(b.income) || !Number.isSafeInteger(b.expenses))
    throw Error("Amount exceeds exact reporting precision");
}

function precision(n: number) {
  const [base = "", exponent = "0"] = String(n).split("e");
  return Math.max(0, (base.split(".")[1]?.length ?? 0) - Number(exponent));
}

function statement(currency: string, rows: Row[]) {
  // All aggregate math uses integer units. Preserve finer precision if present.
  const digits = rows.reduce(
    (d, r) => Math.max(d, precision(r.amount)),
    ["IRR", "TOMAN"].includes(currency) ? 0 : 2,
  );
  if (digits > 12) throw Error("Unsupported precision");
  const scale = 10 ** digits;
  const formatter = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  const money = (units: number) => formatter.format(units / scale);
  const total = balance("All transactions"),
    posted = balance("Posted"),
    pending = balance("Pending");
  const months = new Map<string, Balance>(),
    categories = new Map<string, Balance>();
  function group(map: Map<string, Balance>, key: string, amount: number) {
    const item = map.get(key) ?? balance(key);
    add(item, amount);
    map.set(key, item);
  }
  const lines = rows.map((row) => {
    const amount = Math.round(row.amount * scale);
    if (amount / scale !== row.amount)
      throw Error("Amount cannot be represented exactly");
    add(total, amount);
    add(row.status === "posted" ? posted : pending, amount);
    group(months, row.date.slice(0, 7), amount);
    group(categories, row.category, amount);
    return { row, amount, running: total.net };
  });
  const monthly = [...months.values()];
  const breakdown = [...categories.values()].sort(
    (a, b) => b.income + b.expenses - (a.income + a.expenses),
  );
  const top = breakdown
    .filter((b) => b.expenses > 0)
    .sort((a, b) => b.expenses - a.expenses)[0];
  const insight = top
    ? top.label +
      " accounts for " +
      ((top.expenses / total.expenses) * 100).toFixed(1) +
      "% of expenses."
    : total.income
      ? breakdown[0]!.label +
        " accounts for " +
        ((breakdown[0]!.income / total.income) * 100).toFixed(1) +
        "% of income."
      : "";
  const last = monthly[monthly.length - 1],
    prev = monthly[monthly.length - 2];
  const change = last && prev ? last.net - prev.net : 0;
  const trend =
    last && prev
      ? "Net movement in " +
        last.label +
        " was " +
        (change === 0
          ? "unchanged"
          : money(Math.abs(change)) +
            " " +
            currency +
            (change > 0 ? " higher" : " lower")) +
        " vs " +
        prev.label +
        " for the selected entries."
      : "";
  return {
    currency,
    digits,
    scale,
    money,
    lines,
    total,
    posted,
    pending,
    monthly,
    breakdown,
    insight,
    trend,
  };
}

export function report(input: Row[], context: Context) {
  if (!input.length) throw Error("No transactions");
  const rows = input
    .map(({ date, description, category, amount, currency, status, id }) => {
      const day = date.slice(0, 10);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        new Date(day).toISOString().slice(0, 10) !== day ||
        !Number.isFinite(amount) ||
        !["posted", "pending"].includes(status) ||
        !currency
      )
        throw Error("Invalid transaction");
      return { date, description, category, amount, currency, status, id };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const groups = [...new Set(rows.map((r) => r.currency))].map((code) =>
    statement(
      code,
      rows.filter((r) => r.currency === code),
    ),
  );
  return {
    ...context,
    rows,
    groups,
    period:
      rows[0]!.date.slice(0, 10) +
      " to " +
      rows[rows.length - 1]!.date.slice(0, 10),
  };
}
export type Report = ReturnType<typeof report>;
export type Statement = Report["groups"][number];

export function xml(value: string) {
  if (
    /[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u.test(
      value,
    )
  )
    throw Error("Invalid XML character");
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\r/g, "&#13;");
}

export function toXml(r: Report) {
  const totals = r.groups
    .map(
      (g) =>
        `    <summary currency="${xml(g.currency)}">${[
          g.total,
          g.posted,
          g.pending,
        ]
          .map(
            (b) =>
              `\n      <balance scope="${b.label}" count="${b.count}" income="${b.income / g.scale}" expenses="${b.expenses / g.scale}" net="${b.net / g.scale}"/>`,
          )
          .join("")}\n    </summary>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<transactions version="2" generated="${r.generated}" count="${r.rows.length}">
  <report business="${xml(r.business)}" scope="${xml(r.scope)}" period="${r.period}">
${totals}
  </report>
${r.rows
  .map(
    (row) =>
      "  <transaction>\n" +
      Object.entries(row)
        .map(([k, v]) => `    <${k}>${xml(String(v))}</${k}>`)
        .join("\n") +
      "\n  </transaction>",
  )
  .join("\n")}
</transactions>\n`;
}

export function toTxt(r: Report) {
  const rule = "─".repeat(90);
  const out = [
    "R I V A     /     TRANSACTION STATEMENT",
    rule,
    r.business,
    r.scope + "   |   " + r.period,
    "Generated " + r.generated,
    "Net movement includes pending entries. It is not an account balance.",
  ];
  for (const g of r.groups) {
    const table = (title: string, items: Balance[]) => {
      out.push("", title + "    /    " + g.currency, rule);
      const line = (name: string, values: string[]) =>
        out.push(
          name.padEnd(27) +
            (name.length > 27 ? "\n" + " ".repeat(27) : "") +
            values.map((v, i) => v.padStart(i ? 19 : 6)).join(""),
        );
      line("Group", ["Count", "Income", "Expenses", "Net"]);
      for (const b of items)
        line(b.label, [
          String(b.count),
          ...[b.income, b.expenses, b.net].map(g.money),
        ]);
    };
    table("STATUS", [g.posted, g.pending, g.total]);
    table("MONTHLY ACTIVITY", g.monthly);
    if (g.trend) out.push(g.trend);
    table("CATEGORY ANALYSIS", g.breakdown);
    out.push(g.insight, "", "TRANSACTION REGISTER    /    " + g.currency, rule);
    for (const { row, amount, running } of g.lines)
      out.push(
        row.date +
          "   " +
          row.status.padEnd(8) +
          g.money(amount).padStart(20) +
          "    Running net " +
          g.money(running),
        "  " + row.description + "   /   " + row.category,
        "  ID " + row.id,
        "",
      );
    out.push(
      rule,
      "Closing net movement    " + g.money(g.total.net) + " " + g.currency,
    );
  }
  return out.join("\n") + "\n";
}
