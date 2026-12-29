// Illustrative USD. All expenses are paid in the month incurred.
// Customers can pay for earlier invoices, including ones from prior months.
const records = [
  ["Jan", "January", "ژانویه", 30000, 27000, 29000],
  ["Feb", "February", "فوریه", 35000, 29000, 34000],
  ["Mar", "March", "مارس", 32000, 30000, 29000],
  ["Apr", "April", "آوریل", 41000, 33000, 42000],
  ["May", "May", "مه", 44000, 34000, 43000],
  ["Jun", "June", "ژوئن", 48000, 36000, 46000],
] as const;

export const months = records.map(([short, name, fa, sales, expenses, collected]) => ({
  short, name, fa, sales, expenses, collected,
  profit: sales - expenses,
  cash: collected - expenses,
  margin: (sales - expenses) / sales,
  gap: sales - collected,
}));

const usd = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});
export const money = (value: number) => usd.format(value).replace("-", "−");
