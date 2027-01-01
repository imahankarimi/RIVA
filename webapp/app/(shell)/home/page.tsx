"use client";

import { FinancialLoading, RefreshLine } from "../../../../design-system/FinancialLoading";
import { AdvisorEntry } from "@/components/webapp/AdvisorEntry";
import { RivaAiIcon } from "@/components/ui/RivaAiIcon";

import { DURATION, EASE_REVEAL, STAGGER_SECONDS } from "@/lib/motion/tokens";

import { AnimatePresence, motion } from "framer-motion";
import { Wallet, TrendingUp, TrendingDown, ArrowLeftRight, ChevronRight, RefreshCw, Plus } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { useBusiness, useAuth } from "@/app/providers";
import { usePreview } from "@/components/preview/PreviewProvider";
import { GuestDashboardView } from "@/components/preview/views/GuestDashboardView";
import { useOverview } from "@/lib/hooks/useOverview";
import { useMemo } from "react";
import { deriveReports, momTrend } from "@/lib/hooks/useReports";
import { formatCurrency } from "@/lib/currency";
import { Spending, Latest } from "@/components/dashboard/FinancePanels";
import { deriveAnalytics } from "@/lib/analytics";
import { DashboardMetric, MetricPeriod } from "@/components/dashboard/DashboardMetric";
import { HealthScoreCard } from "@/components/dashboard/HealthScore";
import { AccountCards } from "@/components/dashboard/AccountCards";
import { ErrorState, EmptyState } from "@/components/ui/StateViews";
import { Card, CardHeader, CardTitle, CardAction } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { WebappHeader } from "@/components/webapp/WebappHeader";
import { WebappNotice } from "@/components/webapp/WebappNotice";
import { usePullToRefresh } from "@/lib/mobile-ux";
import { useAddIncome } from "@/components/transactions/AddIncomeContext";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";
import { ChartPending } from "@/components/webapp/ChartPending";

const FinancialOverview = dynamic(() => import("@/components/dashboard/FinancialOverview").then(m => m.FinancialOverview), { loading: ChartPending });
const MoneyMovement = dynamic(() => import("@/components/dashboard/MoneyMovement").then(m => m.MoneyMovement), { loading: ChartPending });
function CardContentEmpty({ title, body }: { title: string; body?: string }) {
  return (
    <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-[13.5px] font-medium text-ink">{title}</p>
      {body && <p className="max-w-xs text-[12.5px] text-ink-faint">{body}</p>}
    </div>
  );
}

export default function HomePage() {
  const { t, locale } = useI18n();
  const { business } = useBusiness();
  const { user } = useAuth();
  const { isGuest } = usePreview();
  const { openAddIncome } = useAddIncome();
  const {
    refreshing,
    stats,
    transactions,
    recentTransactions,
    accounts,
    accountsUsingDemoData,
    status,
    error,
    usingDemoData,
    refetch,
  } = useOverview(business?.id ?? null);
  const reports = useMemo(() => {
    const data = deriveReports(transactions, 6);
    return { data, transactions, isEmpty: data.transactionCount === 0 };
  }, [transactions]);
  const spending = useMemo(() => {
    const now = new Date();
    return deriveAnalytics(transactions, new Date(now.getFullYear(), now.getMonth() - 5, 1));
  }, [transactions]);
  // Pull-to-refresh functionality
  const { isRefreshing, pullDistance, pullState, refreshProgress } = usePullToRefresh(
    async () => {
      await refetch();
    },
    status !== "loading"
  );

  // Guests explore the real dashboard structure; no account data is requested.
  if (isGuest) return <GuestDashboardView />;

  function formatMoney(value: number, opts: { signed?: boolean } = {}) {
    return formatCurrency(value, business.currency, locale, opts);
  }

  return (
    <div className="mx-auto w-full max-w-content px-4 pb-8 pt-4 sm:px-6 sm:pt-5">
      {/* Pull-to-refresh indicator — positioned above topbar, never clipped */}
      <div
        className="pointer-events-none fixed left-1/2 top-12 z-[100] -translate-x-1/2"
        style={{
          opacity: pullState === 'idle' && !isRefreshing ? 0 : 1,
          transform: `translateX(-50%) translateY(${Math.min(pullDistance * 0.5, 40)}px)`,
          transition: pullState === 'idle' ? 'opacity 0.3s ease-out, transform 0.3s ease-out' : 'none',
        }}
      >
        <div
          className={cn(
            "flex items-center justify-center rounded-full bg-surface shadow-lg ring-1 transition-all duration-200",
            pullState === 'ready' && !isRefreshing && "scale-110 ring-signal-500/40",
            pullState === 'pulling' && "ring-line/60",
            (pullState === 'refreshing' || isRefreshing) && "ring-signal-500/40",
          )}
          style={{
            width: 48,
            height: 48,
          }}
        >
          <RefreshCw
            size={20}
            className={cn(
              "transition-all duration-200",
              pullState === 'ready' && !isRefreshing && "text-signal-500",
              pullState === 'pulling' && "text-ink-soft",
              (pullState === 'refreshing' || isRefreshing) && "animate-spin text-signal-500",
            )}
            style={{
              transform: pullState === 'pulling' ? `rotate(${refreshProgress * 180}deg)` : undefined,
            }}
          />
        </div>
      </div>

      <WebappHeader
        title={t("webapp.nav.overview")}
        action={
          <button
            onClick={openAddIncome}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-signal-500 text-onSignal shadow-md transition-all hover:scale-105 hover:shadow-lg active:scale-95 sm:h-[52px] sm:w-[52px]"
            aria-label={t("addIncome.title")}
          >
            <Plus size={24} strokeWidth={2.5} className="sm:h-7 sm:w-7" />
          </button>
        }
      />

      {refreshing && <RefreshLine label={t("common.loading")} />}
      <WebappNotice variant={usingDemoData && status !== "loading" ? "demo" : undefined} />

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
        <div className="space-y-6 sm:space-y-7">
          {/* KPI row with enhanced visual hierarchy */}
          <MetricPeriod key={business?.id}>
            <div className="workspace-metrics">
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.entrance, ease: EASE_REVEAL }}
              >
                <DashboardMetric
                  label={t("overview.balance")}
                  value={stats.balance}
                  format={(v) => formatMoney(v)}
                  icon={Wallet}
                  metric="balance"
                  accountCount={accountsUsingDemoData ? undefined : accounts.length}
                />
              </motion.div>

              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.entrance, delay: 0.04, ease: EASE_REVEAL }}
              >
                <DashboardMetric
                  label={t("overview.revenue")}
                  value={stats.revenue}
                  format={(v) => formatMoney(v)}
                  icon={TrendingUp}
                  metric="revenue"
                  months={reports.data.months}
                  trendPct={momTrend(reports.data.months, "revenue")}
                  trendLabel={t("overview.vsLastMonth")}
                />
              </motion.div>

              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.entrance, delay: 0.08, ease: EASE_REVEAL }}
              >
                <DashboardMetric
                  label={t("overview.expenses")}
                  value={stats.expenses}
                  format={(v) => formatMoney(v)}
                  icon={TrendingDown}
                  metric="expenses"
                  months={reports.data.months}
                  trendPct={momTrend(reports.data.months, "expenses")}
                  trendLabel={t("overview.vsLastMonth")}
                  invertTrendColor
                />
              </motion.div>

              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.entrance, delay: 0.12, ease: EASE_REVEAL }}
              >
                <DashboardMetric
                  label={t("overview.cashFlow")}
                  value={stats.cashFlow}
                  format={(v) => formatMoney(v)}
                  icon={ArrowLeftRight}
                  metric="cashFlow"
                  months={reports.data.months}
                  trendPct={momTrend(reports.data.months, "cashFlow")}
                  trendLabel={t("overview.vsLastMonth")}
                />
              </motion.div>
            </div>
          </MetricPeriod>

          {/* Enhanced widget grid with refined spacing */}
          <AdvisorEntry />
          <div className="workspace-charts">
            {/* Row 1 — Financial Overview and Health Score */}
            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.entrance, delay: 0.16, ease: EASE_REVEAL }}
              className="col-span-12 sm:col-span-6"
            >
              {reports.isEmpty ? (
                <Card className="min-h-[260px]">
                  <CardContentEmpty title={t("overview.noChartData")} body={t("overview.noChartDataBody")} />
                </Card>
              ) : (
                <FinancialOverview transactions={reports.transactions} months={reports.data.months} currency={business.currency} />
              )}
            </motion.div>

            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.entrance, delay: 0.2, ease: EASE_REVEAL }}
              className="col-span-12 sm:col-span-6"
            >
              <HealthScoreCard stats={stats} />
            </motion.div>

            {/* Row 2 — Account Cards, Money Movement, Expense Breakdown */}
            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.entrance, delay: 0.24, ease: EASE_REVEAL }}
              className="col-span-12 sm:col-span-4"
            >
              <AccountCards accounts={accounts} currency={business.currency} unavailable={accountsUsingDemoData} onRetry={refetch} />
            </motion.div>

            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.entrance, delay: 0.28, ease: EASE_REVEAL }}
              className="col-span-12 sm:col-span-4"
            >
              {reports.isEmpty ? (
                <Card className="min-h-[260px]">
                  <CardContentEmpty title={t("overview.noChartData")} />
                </Card>
              ) : (
                <MoneyMovement transactions={reports.transactions} currency={business.currency} />
              )}
            </motion.div>

            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.entrance, delay: 0.32, ease: EASE_REVEAL }}
              className="col-span-12 sm:col-span-4"
            >
              <Spending groups={spending.categories} currency={business.currency} period={t("reports.last6Months")} />
            </motion.div>
            <Latest rows={transactions.slice(0, 5)} />

            {/* RIVA AI Card — unique to webapp */}
            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.entrance, delay: 0.4, ease: EASE_REVEAL }}
              className="col-span-12"
            >
              <Link
                href="/assistant"
                className="group relative flex min-h-[160px] flex-col items-start gap-4 overflow-hidden rounded-[24px] bg-gradient-to-br from-deep-navy to-deep-navy/95 p-6 shadow-[0_8px_32px_-8px_rgba(16,28,44,0.5),0_1px_2px_rgba(16,28,44,0.1)] transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_12px_48px_-12px_rgba(16,28,44,0.6),0_2px_4px_rgba(16,28,44,0.15)] active:scale-[0.99] sm:min-h-[180px] sm:p-7"
              >
                {/* Refined gradient overlay */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_85%_-15%,rgba(113,135,155,0.5),transparent_65%)] opacity-80 transition-opacity duration-500 group-hover:opacity-100"
                />

                {/* Content */}
                <div className="relative z-10 flex w-full flex-col gap-3.5 sm:gap-4">
                  {/* Eyebrow with enhanced spacing */}
                  <div className="flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.11em] text-warm-white/75">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-warm-white/15 backdrop-blur-sm">
                      <RivaAiIcon size={14} strokeWidth={2.5} className="text-bright-cyan" />
                    </div>
                    <span>RIVA AI</span>
                  </div>

                  {/* Title with improved typography */}
                  <p className="max-w-lg font-display text-[20px] font-bold leading-[1.3] text-warm-white sm:text-[22px] sm:leading-[1.28]">
                    {t("webapp.home.aiTitle")}
                  </p>

                  {/* Body with enhanced readability */}
                  <p className="max-w-md text-[13px] leading-[1.6] text-warm-white/75 sm:text-[13.5px]">
                    {t("webapp.home.aiBody")}
                  </p>

                  {/* CTA button with better visual weight */}
                  <span className="mt-1 inline-flex w-fit items-center gap-2 rounded-xl bg-warm-white/20 px-4 py-2.5 text-[12.5px] font-semibold text-warm-white shadow-[0_2px_8px_rgba(0,0,0,0.1)] ring-1 ring-inset ring-warm-white/20 backdrop-blur-sm transition-all duration-200 group-hover:bg-warm-white/25 group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.15)] sm:text-[13px]">
                    {t("webapp.nav.assistant")}
                    <ChevronRight size={14} strokeWidth={2.5} className="rtl:rotate-180" />
                  </span>
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      )}
    </div>
  );
}
