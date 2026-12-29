"use client";
import { Topbar } from "@/components/layout/Topbar";
import { PlanningPage } from "@/components/planning/PlanningPage";
import { useI18n } from "@/lib/i18n";

export default function Page() {
  const { t } = useI18n();
  return <div className="min-h-screen"><Topbar title={t("nav.budgets")}/><PlanningPage kind="budgets"/></div>;
}
