import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { AdvisorMark } from "@/components/advisor/AdvisorMark";

export function AdvisorEntry() {
  const { t } = useI18n();
  return <Link href="/advisor" className="workspace-panel flex items-center gap-4 bg-surface p-5 hover:bg-surfaceMuted">
    <AdvisorMark size={32} />
    <div className="min-w-0 flex-1">
      <h2 className="font-display text-base font-semibold">{t("advisor.title")}</h2>
      <p className="mt-1 text-sm text-ink-soft">{t("advisor.tagline")}</p>
    </div>
    <ArrowUpRight size={20} aria-hidden />
  </Link>;
}
