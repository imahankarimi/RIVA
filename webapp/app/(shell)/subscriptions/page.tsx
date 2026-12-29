"use client";
import { RefreshCw } from "lucide-react";
import { MembershipView } from "@/components/planning/MembershipView";
import { useI18n } from "@/lib/i18n";
import { usePreview } from "@/components/preview/PreviewProvider";
import { GuestLockedSectionView } from "@/components/preview/views/GuestLockedSectionView";

export default function Page() {
  const { t } = useI18n();
  const { isGuest } = usePreview();
  if (isGuest) return <GuestLockedSectionView title={t("nav.subscriptions")} description={t("planning.membershipDesc")} icon={RefreshCw} reasonKey="preview.signInToContinue" body={t("preview.planningBody")}/>;
  return <MembershipView/>;
}
