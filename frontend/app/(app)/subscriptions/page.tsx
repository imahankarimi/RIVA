"use client";
import { Topbar } from "@/components/layout/Topbar";
import { MembershipView } from "@/components/planning/MembershipView";
import { useI18n } from "@/lib/i18n";

export default function Page() {
  const { t } = useI18n();
  return <div className="min-h-screen"><Topbar title={t("nav.subscriptions")}/><MembershipView/></div>;
}
