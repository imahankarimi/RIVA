import { AccountsGrid } from "@/components/accounts/AccountsGrid";
import { CategoryDonut } from "@/components/analytics/CategoryDonut";
import { MonthComparison } from "@/components/analytics/MonthComparison";
import { AccountCards } from "@/components/dashboard/AccountCards";
import { RecentTransactionsTable } from "@/components/dashboard/RecentTransactionsTable";
import { ExpenseCategoryChart } from "@/components/reports/ExpenseCategoryChart";
import { TransactionFilters } from "@/components/transactions/TransactionFilters";
import { TransactionRow } from "@/components/transactions/TransactionRow";
import { Card, CardTitle } from "@/components/ui/Card";
import { deriveAnalytics } from "@/lib/analytics";
import { useI18n } from "@/lib/i18n";
import { demoAccounts, demoTransactions as entries } from "@/lib/mock/demoData";

const start = new Date();
start.setMonth(start.getMonth() - 6);
const data = deriveAnalytics(entries, start);
const categories = data.categories.map(({name, amount}) => ({category:name, amount}));
const noop = () => {};

export default function ConnectedScreens({index}: {index:number}) {
  const { t } = useI18n();
  switch(index) {
    case 0: return <>
      <TransactionFilters search="" activeCategory={null} onSearch={noop} onCategoryChange={noop}
        categories={Array.from(new Set(entries.map(tx => tx.category)))} />
      <Card className="mt-3 divide-y divide-line-soft overflow-hidden p-0">
        {entries.map(tx => <TransactionRow key={tx.id} tx={tx} />)}
      </Card>
    </>;
    case 1: return <AccountsGrid accounts={demoAccounts} currency="IRR"/>;
    case 2: return <>
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <AccountCards accounts={demoAccounts} currency="IRR"/>
        <Card className="p-5">
          <CardTitle className="mb-5 text-[14.5px] font-bold">{t("overview.expenseBreakdown")}</CardTitle>
          <ExpenseCategoryChart categories={categories} currency="IRR"/>
        </Card>
      </div>
      <RecentTransactionsTable transactions={entries}/>
    </>;
    default: return <div className="grid gap-4 sm:grid-cols-2">
      <CategoryDonut data={data} currency="IRR"/>
      <MonthComparison data={data} currency="IRR"/>
    </div>;
  }
}
