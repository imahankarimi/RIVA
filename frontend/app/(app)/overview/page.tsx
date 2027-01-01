"use client";

import { FinancialLoading, RefreshLine } from "../../../../design-system/FinancialLoading";
import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

import { ArrowLeftRight, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { motion } from "framer-motion";

import { Topbar } from "@/components/layout/Topbar";
import { DashboardMetric, MetricPeriod } from "@/components/dashboard/DashboardMetric";
import { StaggerContainer, StaggerItem } from "@/components/motion/Stagger";
import { InteractiveHoverButton } from "@/components/ui/interactive-hover-button";
import { Card } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Alert";
import { ErrorState } from "@/components/ui/StateViews";
import {
  AccountsPanel,
  Latest,
  Spending,
} from "@/components/dashboard/FinancePanels";
import { useMemo } from "react";
import { deriveAnalytics } from "@/lib/analytics";
import { FinancialOverview } from "@/components/dashboard/FinancialOverview";
import { MoneyMovement } from "@/components/dashboard/MoneyMovement";
import { HealthScoreCard } from "@/components/dashboard/HealthScore";
import { useAddIncome } from "@/components/transactions/AddIncomeContext";
import { useI18n } from "@/lib/i18n";
import { useBusiness, useAuth } from "@/app/providers";
import { useOverview } from "@/lib/hooks/useOverview";
import { deriveReports, momTrend } from "@/lib/hooks/useReports";
import { formatCurrency } from "@/lib/currency";

export default function OverviewPage() {
  const { t, locale } = useI18n();
  const { business } = useBusiness();
  const { user } = useAuth();
  const { openAddIncome } = useAddIncome();

  const {
    refreshing,
    stats,
    transactions,
    accounts,
    accountsUsingDemoData,
    status,
    error,
    usingDemoData,
    refetch,
  } = useOverview(business?.id ?? null);

  const reports = useMemo(
    () => ({ transactions, data: deriveReports(transactions, 6) }),
    [transactions],
  );
  const spending = useMemo(() => {
    const now = new Date();
    return deriveAnalytics(
      reports.transactions,
      new Date(now.getFullYear(), now.getMonth() - 5, 1),
    );
  }, [reports.transactions]);

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title={t("nav.overview")} />

      <main className="relative mx-auto w-full max-w-content flex-1 px-4 pb-10 pt-6 sm:px-6">
        <div className="relative space-y-6">
          {/* Page heading with refined hierarchy */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.entrance, ease: EASE_REVEAL }}
            className="flex flex-wrap items-end justify-between gap-4"
          >
            <div className="min-w-0">
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.3 }}
                className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint"
              >
                {(() => {
                  const h = new Date().getHours();
                  if (h < 12) return t("overview.greetingMorning");
                  if (h < 18) return t("overview.greetingAfternoon");
                  return t("overview.greetingEvening");
                })()}
                , {user?.firstName || business.name}
              </motion.p>
              <h2 className="mt-1 font-display text-[24px] font-bold tracking-tight text-ink sm:text-[28px]">
                {t("nav.overview")}
              </h2>
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <InteractiveHoverButton
                className="overview-log-transaction"
                text={t("overview.logTransaction")}
                type="button"
                onClick={openAddIncome}
              />
            </motion.div>
          </motion.div>

          {refreshing && <RefreshLine label={t("common.loading")} />}
          {usingDemoData && status !== "loading" && (
            <Alert variant="warning">{t("common.demoDataNotice")}</Alert>
          )}

          {status === "error" ? (
            <ErrorState
              title={t("overview.loadErrorTitle")}
              body={error ?? t("overview.loadErrorBody")}
              onRetry={refetch}
              retryLabel={t("common.retry")}
            />
          ) : status === "loading" ? (
            <FinancialLoading view="dashboard" t={t} />
          ) : (
            <div className="riva-data-ready flex flex-1 flex-col gap-5">
              {/* KPI row with enhanced visual hierarchy */}
              <MetricPeriod key={business?.id}>
                <StaggerContainer className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  <StaggerItem>
                    <DashboardMetric
                      label={t("overview.balance")}
                      value={stats.balance}
                      format={(v) => formatCurrency(v, business.currency, locale)}
                      icon={Wallet}
                      metric="balance"
                      accountCount={accountsUsingDemoData ? undefined : accounts.length}
                    />
                  </StaggerItem>

                  <StaggerItem>
                    <DashboardMetric
                      label={t("overview.revenue")}
                      value={stats.revenue}
                      format={(v) => formatCurrency(v, business.currency, locale)}
                      icon={TrendingUp}
                      metric="revenue"
                      months={reports.data.months}
                      trendPct={momTrend(reports.data.months, "revenue")}
                      trendLabel={
                        locale === "fa"
                          ? "تراکنش‌های این ماه نسبت به ماه قبل"
                          : "This month’s entries vs last month"
                      }
                    />
                  </StaggerItem>

                  <StaggerItem>
                    <DashboardMetric
                      label={t("overview.expenses")}
                      value={stats.expenses}
                      format={(v) => formatCurrency(v, business.currency, locale)}
                      icon={TrendingDown}
                      metric="expenses"
                      months={reports.data.months}
                      trendPct={momTrend(reports.data.months, "expenses")}
                      trendLabel={
                        locale === "fa"
                          ? "تراکنش‌های این ماه نسبت به ماه قبل"
                          : "This month’s entries vs last month"
                      }
                      invertTrendColor
                    />
                  </StaggerItem>

                  <StaggerItem>
                    <DashboardMetric
                      label={t("overview.cashFlow")}
                      value={stats.cashFlow}
                      format={(v) => formatCurrency(v, business.currency, locale)}
                      icon={ArrowLeftRight}
                      metric="cashFlow"
                      months={reports.data.months}
                      trendPct={momTrend(reports.data.months, "cashFlow")}
                      trendLabel={
                        locale === "fa"
                          ? "تراکنش‌های این ماه نسبت به ماه قبل"
                          : "This month’s entries vs last month"
                      }
                    />
                  </StaggerItem>
                </StaggerContainer>
              </MetricPeriod>

              {/* Enhanced widget grid with refined spacing and visual rhythm */}
              <div className="overview-grid grid grid-cols-12 gap-4">
                {/* Row 1 — two tall cards, equal split */}
                <div className="col-span-12 lg:col-span-6">
                  {!reports.transactions.length ? (
                    <Card className="min-h-[260px]">
                      <CardContentEmpty
                        title={t("overview.noChartData")}
                        body={t("overview.noChartDataBody")}
                      />
                    </Card>
                  ) : (
                    <FinancialOverview
                      transactions={reports.transactions}
                      months={reports.data.months}
                      currency={business.currency}
                    />
                  )}
                </div>

                <div className="col-span-12 lg:col-span-6">
                  <HealthScoreCard stats={stats} />
                </div>

                {/* Row 2 — three equal columns */}
                <div className="col-span-12 lg:col-span-4">
                  <AccountsPanel
                    accounts={accounts}
                    currency={business.currency}
                    unavailable={accountsUsingDemoData}
                    onRetry={refetch}
                  />
                </div>

                <div className="col-span-12 lg:col-span-4">
                  {!reports.transactions.length ? (
                    <Card className="min-h-[260px]">
                      <CardContentEmpty title={t("overview.noChartData")} />
                    </Card>
                  ) : (
                    <MoneyMovement
                      transactions={reports.transactions}
                      currency={business.currency}
                    />
                  )}
                </div>

                <div className="col-span-12 lg:col-span-4">
                  <Spending
                    groups={spending.categories}
                    currency={business.currency}
                    period={t("reports.last6Months")}
                  />
                </div>

                {/* Row 3 — full-width detail table */}
                <div className="col-span-12">
                  <Latest
                    rows={[...reports.transactions]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .slice(0, 5)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function CardContentEmpty({ title, body }: { title: string; body?: string }) {
  return (
    <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-[13.5px] font-medium text-ink">{title}</p>
      {body && <p className="max-w-xs text-[12.5px] text-ink-faint">{body}</p>}
    </div>
  );
}
