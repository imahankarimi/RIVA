"use client";
import { PiggyBank } from "lucide-react";
import { PlanningPage } from "@/components/planning/PlanningPage";
import { useI18n } from "@/lib/i18n";
import { usePreview } from "@/components/preview/PreviewProvider";
import { GuestLockedSectionView } from "@/components/preview/views/GuestLockedSectionView";

export default function Page() {
  const { t } = useI18n();
  const { isGuest } = usePreview();
  if (isGuest) return <GuestLockedSectionView title={t("nav.budgets")} description={t("planning.budgetsDesc")} icon={PiggyBank} reasonKey="preview.signInToContinue" body={t("preview.planningBody")}/>;
  return <PlanningPage kind="budgets"/>;
}
