export const money = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
export const metrics = [
  "Revenue",
  "Expenses",
  "Net profit",
  "Cash flow",
  "Cash balance",
  "Profit margin",
];
export const fmt = (n: number, k: number) =>
  k === 5 ? n.toFixed(1) + "%" : money(n);
export const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
  " ",
);
let balance = 36000;
export const history = [
  [78000, 64000, 68000, 66000],
  [83500, 66000, 75000, 68000],
  [80500, 66500, 64000, 67500],
  [91000, 71000, 82000, 72000],
  [94200, 72400, 81000, 74800],
  [89900, 70000, 66000, 69000],
  [101000, 78500, 92000, 80500],
  [108000, 81000, 89000, 81000],
  [104000, 80800, 77500, 81500],
  [111500, 84200, 95000, 87200],
  [114000, 85500, 101000, 89000],
  [128400, 101436, 110000, 100600],
].map(([r = 0, e = 0, inflow = 0, outflow = 0], i) => {
  balance += inflow - outflow;
  return {
    name: months[i]!,
    values: [r, e, r - e, inflow - outflow, balance, (100 * (r - e)) / r],
    inflow,
    outflow,
    retainers: 42000 + i * 2400,
    software: 3000 + i * 200,
  };
});
export const findings = [
  [
    "Risk",
    "Revenue is up, but margins are slipping.",
    "December revenue grew 12.6%, yet expenses rose 18.6%. At 21%, your net margin is 4 points below November.",
    "Review contractor rates before renewing January commitments.",
    "Contractors accounted for $11,000 of the $15,936 cost increase. A return to 25% would require $5,136 less spend at current sales. A one-off launch may explain the spike.",
  ],
  [
    "Forecast",
    "A February cash shortfall is possible",
    "A delayed milestone payment could turn February net cash flow negative.",
    "Confirm the payment date with Atlas.",
    "The expected case includes a $24,000 receipt. Moving it to March takes February cash flow from $12,000 to −$12,000. Reserves still cover the gap.",
  ],
  [
    "Opportunity",
    "Retainers could unlock $8,000 a month",
    "Two project clients have requested ongoing support.",
    "Offer two $4,000 monthly pilots.",
    "December retainers totaled $68,400. Both pilots would lift that to $76,400. Neither client has signed. Reserve capacity only after confirmation.",
  ],
  [
    "Risk",
    "One client accounts for 28% of sales",
    "Atlas contributed $36,000 in December.",
    "Schedule a renewal review.",
    "The agreement expires in March. A cancellation would put more than a quarter of December-equivalent revenue at risk. Renewal intent is unknown.",
  ],
  [
    "Anomaly",
    "Unused licenses cost $900 a month",
    "18 seats show no activity in 60 days.",
    "Audit inactive seats before cancellation.",
    "18 × $50 represents 17.3% of December’s $5,200 software bill. Seasonal contractors may still need access.",
  ],
  [
    "Performance",
    "Delivery is behind target",
    "86% of milestones shipped on time against a 95% goal.",
    "Test a weekly capacity review.",
    "43 of 50 milestones were on time. Five late projects shared a reviewer. Client revisions could also explain delays.",
  ],
  [
    "Opportunity",
    "Retainers earn stronger margins",
    "Retainer work returned a 30% margin in December.",
    "Prioritize renewals over low-margin briefs.",
    "$20,520 of $26,964 profit came from retainers. Project work earned $6,444 on $60,000 sales. Shared cost allocations are estimates.",
  ],
  [
    "Risk",
    "Costs are rising faster than sales",
    "December spending reached $101,436.",
    "Review vendor terms and cap overtime.",
    "Expenses grew $15,936 while sales grew $14,400. Profit fell $1,536. Avoid cutting delivery capacity until the launch workload is clear.",
  ],
] as const;
export const metricFor = [5, 3, 0, 0, 1, 0, 5, 1];
export const goalFor = [0, 3, 1, 4, 2, 5, 0, 2];
export const goals = [
  "Improve net margin",
  "Grow recurring revenue",
  "Reduce monthly costs",
  "Stabilize cash flow",
  "Retain clients",
  "Deliver on time",
].map((name, i) => ({
  name,
  value: [21, 68400, 101436, 9400, 92, 86][i]!,
  target: [25, 90000, 95000, 15000, 96, 95][i]!,
  unit: ["%", "$", "$", "$", "%", "%"][i]!,
  due: [
    "2027-03-31",
    "2027-06-30",
    "2027-02-28",
    "2027-03-31",
    "2027-09-30",
    "2027-06-30",
  ][i]!,
  lower: i === 2,
  parent: -1,
}));
export type Goal = (typeof goals)[number];
export const progress = (g: Goal) =>
  Math.min(
    100,
    Math.round(
      100 * (g.lower ? g.target / Math.max(1, g.value) : g.value / g.target),
    ),
  );
export function plan(name: string, id: number, done = 0) {
  return {
    name,
    id,
    status: "Active",
    tasks: [
      "Collect supporting records",
      findings[id]![3],
      "Review outcome against target",
    ].map((title, i) => ({
      title,
      owner: ["Maya", "Alex", "Sam"][i]!,
      due: "2027-01-" + [10, 17, 31][i],
      done: i < done,
    })),
  };
}
export const profile: Record<string, string> = {
  Business: "Northstar Studio",
  Industry: "Digital services",
  Model: "Projects and monthly retainers",
  Services: "Design, engineering and support",
  Team: "12 people",
  "Financial context": "USD · Monthly reporting · $50,000 reserve floor",
  Strategy: "Profitable growth and predictable cash flow",
  "Owner preference": "Weekly summaries with actionable next steps",
};
export const sources = [
  "Accounting ledger",
  "Bank statement",
  "Client pipeline",
  "Delivery tracker",
  "Software inventory",
];
export const sourceFor = [0, 1, 2, 0, 4, 3, 0, 0];
export const initial = {
  goals,
  profile,
  plans: [
    plan("Recover profit margin", 0, 1),
    plan("Trim software costs", 4, 2),
    plan("Convert support requests", 2, 1),
    plan("Secure client renewals", 3),
    plan("Protect cash reserves", 1),
  ],
  memory: [
    "Keep a $50,000 cash reserve",
    "Atlas renews in March",
    "Launch work may drive temporary overtime",
  ],
  states: findings.map(() => "Open"),
  read: [] as number[],
  log: ["December analysis completed", "Maya reviewed ledger access"],
  settings: {
    "Weekly digest": true,
    "Risk alerts": true,
    "Remember decisions": true,
    "Require plan approval": true,
    "Allow scenario saving": true,
  } as Record<string, boolean>,
  disabled: [] as number[],
  scenarios: [
    { name: "Expected", sales: 0, cost: 0, delay: false },
    { name: "Best", sales: 8, cost: -3, delay: false },
    { name: "Worst", sales: -8, cost: 5, delay: true },
  ],
  conversations: [] as {q:string;id:number}[][],
  chat: [] as { q: string; id: number }[],
};
export type Demo = typeof initial;
export type Update = (changes: Partial<Demo>, event?: string) => void;

export const decemberReview = [
  [29000, 22000, 7000, 1000],
  [31000, 23500, 7500, 2500],
  [35000, 26000, 9000, 3500],
  [30000, 24000, 6000, 4000],
];
export function scenarioRows(
  n: number,
  s: Demo["scenarios"][number],
  comparison: Demo["scenarios"][number],
) {
  // Illustrative monthly fixtures with local slider adjustments only.
  return Array.from({ length: n }, (_, i) =>
    [s, comparison].map((a) => {
      const r = Math.round(
        [
          130000, 132000, 129000, 138000, 140000, 144000, 139000, 145000,
          150000, 148000, 155000, 161000,
        ][i]! *
          (1 + a.sales / 100),
      );
      const e = Math.round((102000 + i * 1600) * (1 + a.cost / 100));
      return [
        r,
        e,
        r - e,
        [
          10000, 12000, 9000, 16000, 15000, 17000, 13000, 18000, 21000, 17000,
          20000, 23000,
        ][i]! +
          r -
          Math.round(r / (1 + a.sales / 100)) +
          102000 +
          i * 1600 -
          e +
          (a.delay ? (i === 1 ? -24000 : i === 2 ? 24000 : 0) : 0),
      ];
    }),
  );
}
export const weeklyActuals = [
  [30000, 25000, 5000, 800],
  [32000, 24000, 8000, 2000],
  [36000, 27000, 9000, 3600],
];
