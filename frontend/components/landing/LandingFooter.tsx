import { useI18n } from "@/lib/i18n";
import s from "./Closing.module.css";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { BrandMark } from "@/components/landing/BrandMark";

const COLUMNS = [
  {
    title: "landing.Platform",
    links: [
      { label: "landing.FinancialVisibility", href: "#visibility" },
      { label: "story.workflow", href: "#payment" },
      { label: "landing.AiInsights", href: "#insights" },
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
  const { t, dir } = useI18n();
  return (
    <footer className={s.footer}>
      <div className="mx-auto w-full max-w-[1320px] px-6 py-14 lg:px-10 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Link href="/" aria-label={t("landing.Home")} className="inline-flex">
              <BrandMark width={136} />
            </Link>
            <p className="mt-6 max-w-[25ch] text-xl leading-snug text-ink-soft">
              {dir === "rtl" ? "هوش مالی برای کسب‌وکارهای آینده‌نگر." : "Financial intelligence for businesses that think ahead."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-7 sm:grid-cols-3 lg:col-span-7">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
                  {t(column.title)}
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.href.startsWith("#") ? (
                        <a
                          href={link.href}
                          className="group inline-flex items-center gap-1 text-[13px] text-ink-soft transition-colors hover:text-ink"
                        >
                          {t(link.label)}
                          <ArrowUpRight
                            size={11}
                            className="opacity-0 transition-opacity group-hover:opacity-60"
                            aria-hidden
                          />
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="group inline-flex items-center gap-1 text-[13px] text-ink-soft transition-colors hover:text-ink"
                        >
                          {t(link.label)}
                          <ArrowUpRight
                            size={11}
                            className="opacity-0 transition-opacity group-hover:opacity-60"
                            aria-hidden
                          />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="landing-hairline mt-12" />

        <div className="mt-6 flex flex-col gap-3 text-[11.5px] text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {2026} {t("landing.RivaAllRightsReserved")}</p>
          <p className="inline-flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-moss-500" />
            {t("landing.AiPoweredFinancialIntelligenceOsDetail")}.
          </p>
        </div>
      </div>
    </footer>
  );
}
