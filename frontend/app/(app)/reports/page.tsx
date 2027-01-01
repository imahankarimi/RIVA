"use client";

import { FinancialLoading, RefreshLine } from "../../../../design-system/FinancialLoading";
import { useMemo, useState } from "react";
import { DURATION, EASE_OUT } from "@/lib/motion/tokens";
import { motion } from "framer-motion";
import { Topbar } from "@/components/layout/Topbar";
import { FinancialActivityHeatmap } from "@/components/analytics/FinancialActivityHeatmap";
import { SpendingReport } from "@/components/analytics/SpendingReport";

import { RecurringDetector } from "@/components/analytics/RecurringDetector";
import { AiInsights } from "@/components/analytics/AiInsights";
import { Alert } from "@/components/ui/Alert";
import {
  EmptyState,
  ErrorState,
} from "@/components/ui/StateViews";
import { useI18n } from "@/lib/i18n";
import { useBusiness } from "@/app/providers";
import {
  useReports,
  PERIOD_OPTIONS,
  type PeriodMonths,
} from "@/lib/hooks/useReports";
import { deriveAnalytics, detectRecurring } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const PERIOD_LABEL_KEY: Record<PeriodMonths, string> = {
  3: "reports.last3Months",
  6: "reports.last6Months",
  12: "reports.last12Months",
};

export default function AnalyticsPage() {
  const { t } = useI18n();
  const { business } = useBusiness();
  const [period, setPeriod] = useState<PeriodMonths>(6);

  const { transactions, refreshing, status, error, usingDemoData, refetch, isEmpty } =
    useReports(business?.id ?? null, period);

  const windowStart = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() - period + 1, 1);
  }, [period]);

  const analytics = useMemo(
    () => deriveAnalytics(transactions, windowStart),
    [transactions, windowStart],
  );

  const recurring = useMemo(
    () => detectRecurring(transactions),
    [transactions],
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title={t("analytics.title")} subtitle={t("analytics.subtitle")} />
      <div className="relative w-full flex-1 px-4 py-6 sm:px-6">
        <div className="relative">
          {refreshing && <RefreshLine label={t("common.loading")} />}
          {usingDemoData && status !== "loading" && (
            <Alert variant="warning" className="mb-4">
              {t("common.demoDataNotice")}
            </Alert>
          )}
          {status === "loading" && <FinancialLoading view="reports" t={t} />}
          {status === "error" && (
            <ErrorState
              title={t("reports.loadErrorTitle")}
              body={error ?? t("reports.loadErrorBody")}
              onRetry={refetch}
              retryLabel={t("common.retry")}
            />
          )}

          {status !== "loading" &&
            status !== "error" &&
            isEmpty &&
            !transactions.length && (
              <EmptyState
                title={t("reports.noData")}
                body={t("reports.noDataBody")}
              />
            )}

          {status !== "loading" &&
            status !== "error" &&
            !!transactions.length && (
              <div className="flex flex-col gap-4">
                {/* Period selector */}
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <span className="text-[12px] font-medium text-ink-faint">
                    {t("analytics.period")}:
                  </span>
                  <div className="flex flex-wrap gap-1 rounded-lg bg-surfaceMuted p-1 shadow-sm">
                    {PERIOD_OPTIONS.map((p) => (
                      <button
                        key={p}
                        aria-pressed={p === period}
                        onClick={() => setPeriod(p)}
                        className={cn(
                          "relative isolate rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-all duration-180",
                          p === period
                            ? "text-ink"
                            : "text-ink-soft hover:bg-surface/50 hover:text-ink",
                        )}
                      >
                        {p === period && (
                          <motion.span
                            aria-hidden
                            layoutId="report-period"
                            className="absolute inset-0 -z-10 rounded-md bg-surface shadow-subtle"
                            transition={{
                              duration: DURATION.base,
                              ease: EASE_OUT,
                            }}
                          />
                        )}
                        {t(PERIOD_LABEL_KEY[p])}
                      </button>
                    ))}
                  </div>
                </motion.div>

                {/* Row 1 — Financial Activity Heatmap */}
                <FinancialActivityHeatmap
                  data={analytics}
                  currency={business.currency}
                />

                <SpendingReport
                  key={period}
                  data={analytics}
                  currency={business.currency}
                />

                {/* Row 3 — Recurring + AI Insights */}
                <div className="grid gap-4 lg:grid-cols-2">
                  <RecurringDetector
                    recurring={recurring}
                    currency={business.currency}
                    demo={usingDemoData}
                  />
                  <AiInsights facts={analytics.insights} demo={usingDemoData} />
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
