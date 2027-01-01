import { useI18n } from "@/lib/i18n";
import s from "./Continuum.module.css";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { BrandMark } from "@/components/landing/BrandMark";

const COLUMNS = [
  {
    title: "landing.Platform",
    links: [
      { label: "landing.FinancialVisibility", href: "#visibility" },
      { label: "story.workflow", href: "#payment" },
      { label: "landing.AiInsights", href: "#connected" },
      { label: "landing.Capabilities", href: "#platform" },
    ],
  },
  {
    title: "landing.Access",
    links: [
      { label: "landing.SignIn", href: "/login" },
      { label: "landing.ResetPassword", href: "/reset-password" },
    ],
  },
  {
    title: "landing.Resources",
    links: [
      { label: "story.trust", href: "#technology" },
      { label: "landing.HelpSupport", href: "/help" },
      { label: "landing.BackToTop", href: "#top" },
    ],
  },
] as const;

export function LandingFooter() {
  const { t } = useI18n();
  return <footer className={s.footer}>
    <div className={s.directory}>
      <Link href="/" aria-label={t("landing.Home")}><BrandMark tone="light" width={220}/></Link>
      {COLUMNS.map(column=><div key={column.title}>
        <h2>{t(column.title)}</h2>
        {column.links.map(link=>link.href.startsWith("#") ?
          <a href={link.href} key={link.href}>{t(link.label)}<ArrowUpRight aria-hidden size={14}/></a> :
          <Link href={link.href} key={link.href}>{t(link.label)}<ArrowUpRight aria-hidden size={14}/></Link>)}
      </div>)}
    </div>
    <div className={s.imprint}>
      <span>© 2026 {t("landing.RivaAllRightsReserved")}</span>
      <span>{t("landing.AiPoweredFinancialIntelligenceOsDetail")}</span>
    </div>
  </footer>;
}
