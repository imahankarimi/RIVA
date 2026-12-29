import { SkeletonCard } from "@/components/ui/Skeleton";
import { useI18n } from "@/lib/i18n";

export function ChartPending() {
  const { t } = useI18n();
  return <div role="status" aria-label={t("common.loading")}><SkeletonCard className="min-h-72" /></div>;
}
