"use client";

import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

import { motion } from "framer-motion";
import { Target } from "lucide-react";
import { WebappHeader } from "@/components/webapp/WebappHeader";
import { Alert } from "@/components/ui/Alert";
import { GoalCard } from "@/components/demo/DemoScreen";
import { useI18n } from "@/lib/i18n";
import { useBusiness } from "@/app/providers";
import { usePreview } from "@/components/preview/PreviewProvider";
import { GuestLockedSectionView } from "@/components/preview/views/GuestLockedSectionView";

const goalProjects = [
  { name: "Emergency Fund", icon: "🛡️", current: 8400, target: 12000, monthly: 800, deadline: "2026-12" },
  { name: "New Equipment", icon: "🏢", current: 3200, target: 6000, monthly: 500, deadline: "2026-11" },
  { name: "Expansion Reserve", icon: "🚀", current: 1500, target: 5000, monthly: 350, deadline: "2027-03" },
];

export default function GoalsPage() {
  const { t } = useI18n();
  const { business } = useBusiness();
  const { isGuest } = usePreview();

  if (isGuest) {
    return (
      <GuestLockedSectionView
        eyebrow={t("nav.goals")}
        title={t("nav.goals")}
        description={t("comingSoon.goalsDesc")}
        icon={Target}
        reasonKey="preview.signInToContinue"
        body={t("preview.planningBody")}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-content px-4 pb-8 pt-4 sm:px-6 sm:pt-5">
      <WebappHeader eyebrow={t("nav.goals")} title={t("nav.goals")} icon={Target} />

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION.entrance, ease: EASE_REVEAL }}
        className="space-y-4"
      >
        <Alert variant="warning">{t("demo.goalsNotice")}</Alert>

        <div className="grid gap-4 lg:grid-cols-2">
          {goalProjects.map((g) => (
            <GoalCard key={g.name} {...g} currency={business.currency} />
          ))}
        </div>
      </motion.div>
    </div>
  );
}