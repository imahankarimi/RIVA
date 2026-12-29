"use client";

import { DURATION, EASE_REVEAL } from "@/lib/motion/tokens";

import { motion } from "framer-motion";
import { WebappHeader } from "@/components/webapp/WebappHeader";
import { CalendarDemo } from "@/components/calendar/CalendarDemo";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Calendar as CalendarIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { usePreview } from "@/components/preview/PreviewProvider";
import { GuestLockedSectionView } from "@/components/preview/views/GuestLockedSectionView";

export default function CalendarPage() {
  const { t, locale } = useI18n();
  const { isGuest } = usePreview();

  if (isGuest) {
    return (
      <GuestLockedSectionView
        eyebrow={t("nav.calendar")}
        title={t("nav.calendar")}
        description={t("comingSoon.calendarDesc")}
        icon={CalendarIcon}
        reasonKey="preview.signInToContinue"
        body={t("preview.planningBody")}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-content px-4 pb-8 pt-4 sm:px-6 sm:pt-5">
      <WebappHeader eyebrow={t("nav.calendar")} title={t("nav.calendar")} icon={CalendarIcon} />

      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION.entrance, ease: EASE_REVEAL }}
        className="space-y-4"
      >
        <Alert variant="warning">{t("calendar.demoNotice")}</Alert>
        <Link className="inline-flex py-3 text-sm font-semibold text-signal-700 underline" href="/advisor#actions">{locale === "fa" ? "مدیریت مهلت اقدامات در مشاور" : "Manage action deadlines in Advisor"} ↗</Link>
        <CalendarDemo />
      </motion.div>
    </div>
  );
}