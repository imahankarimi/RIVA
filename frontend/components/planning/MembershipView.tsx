"use client";
import Link from "next/link";
import { BadgeCheck, CalendarDays, RefreshCw, ShieldCheck, WalletCards, MailWarning } from "lucide-react";
import { useAuth, useBusiness } from "@/app/providers";
import { useI18n } from "@/lib/i18n";
import { useResource } from "./usePlanning";
import { usePlanLabels, Metric } from "./Primitives";
import { Button } from "@/components/ui/Button";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import type { Membership } from "./types";
import "../../../design-system/planning.css";

export function MembershipView() {
  const { user } = useAuth();
  return <MemberAccount key={user?.id} />;
}
function MemberAccount() {
  const { business } = useBusiness();
  const l = usePlanLabels(business.currency);
  const { data, error, refreshing, reload } = useResource<Membership>("/api/membership");
  // Local visual fixture: not a billing record, entitlement or subscription provider.
  // Both exact identities and loopback development are required; other accounts are unchanged.
  const { user } = useAuth();
  const { locale } = useI18n();
  const fa = locale === "fa";
  const local = process.env.NODE_ENV === "development" && typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "::1", "[::1]"].includes(window.location.hostname);
  const demoSubscription = local && user?.id === "a94443c2-71b6-4ce5-aa75-6048cf323682" &&
    business.id === "949a7011-8115-4d55-8e08-4842e41d5d16" && !!data && data.email === user.email;
  const now = new Date();
  const renewal = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
  const start = new Date(data?.member_since ?? now);
  const months = Math.max(1, (now.getUTCFullYear() - start.getUTCFullYear()) * 12 + now.getUTCMonth() - start.getUTCMonth() + 1);
  const sampleValues: Record<string, string> = {
    plan: "RIVA Pro",
    subscriptionStatus: fa ? "فعال (آزمایشی)" : "Active (demo)",
    planPrice: fa ? "$49 / ماه" : "$49 / month",
    billingInterval: fa ? "ماهانه" : "Monthly",
    trial: fa ? "پایان یافته" : "Ended",
    renewal: l.date(renewal),
    billingHistory: fa ? `${months} دوره نمایشی` : `${months} sample billing periods`,
    paymentMethod: fa ? "کارت آزمایشی •••• 4242" : "Demo card •••• 4242",
  };
  return (
    <main className="plan-page membership-page">
      <div className="plan-title">
        <h1>{l.label("membership")}</h1>
        <Button variant="outline" size="sm" aria-busy={refreshing} disabled={refreshing} onClick={() => void reload()}>
          <RefreshCw aria-hidden size={16} className={refreshing ? "motion-safe:animate-spin" : undefined} />
          {l.label("retry")}
        </Button>
      </div>
      {error && !data ? (
        <ErrorState
          title={l.label("error")}
          retryLabel={l.label("retry")}
          onRetry={() => void reload()}
        />
      ) : !data ? (
        <LoadingState label={l.label("loading")} />
      ) : (
        <>
          {error && <p className="plan-alert" role="alert">{l.label("staleSnapshot")}</p>}
          {refreshing && <p className="sr-only" role="status">{l.label("refreshing")}</p>}
          <div className="membership-overview">
            <section className="membership-hero" aria-label={l.label("accountAccess")}>
              <svg className="membership-engraving" aria-hidden viewBox="0 0 320 320">
                {Array.from({ length: 36 }, (_, index) => (
                  <ellipse key={index} cx="160" cy="160" rx="148" ry="74"
                    transform={`rotate(${index * 5} 160 160)`} />
                ))}
              </svg>
              <div className="membership-top">
                <span className="membership-wordmark" dir="ltr">RIVA</span>
                <span className="membership-status">
                  <ShieldCheck size={16} aria-hidden />
                  {l.label("accountActive")}
                </span>
              </div>
              <div>
                <span className="membership-label">{l.label("email")}</span>
                <h2><bdi dir="ltr">{data.email}</bdi></h2>
              </div>
              <p className="membership-verification" key={String(data.email_verified)}>
                {data.email_verified ? <BadgeCheck size={18} aria-hidden /> : <MailWarning size={18} aria-hidden />}
                {l.label(data.email_verified ? "verified" : "unverified")}
              </p>
            </section>
            <section className="plan-panel membership-lifecycle">
              <h2>{l.label("accountTimeline")}</h2>
              <ol>
                <li>
                  <CalendarDays size={18} aria-hidden />
                  <div>
                    <small>{l.label("memberSince")}</small>
                    <b><time dateTime={data.member_since}>{l.date(data.member_since)}</time></b>
                  </div>
                </li>
                <li>
                  <ShieldCheck size={18} aria-hidden />
                  <div>
                    <small>{l.label("today")}</small>
                    <b>{l.label("accountActive")}</b>
                  </div>
                </li>
              </ol>
            </section>
          </div>
          <section className="plan-panel membership-billing">
            <div className="plan-section-head">
              <h2>{demoSubscription ? (fa ? "اشتراک آزمایشی RIVA Pro" : "RIVA Pro · Demo subscription") : l.label(data.billing_configured ? "billingUnknown" : "billingUnavailable")}</h2>
              <WalletCards size={22} />
            </div>
            <p>{demoSubscription ? (fa ? "پیش‌نمایش نمایشی اشتراک ماهانه؛ هیچ پرداخت، صورتحساب یا تمدید واقعی وجود ندارد." : "Illustrative monthly membership for this local demo account. No real charge, invoice, renewal or payment method.") : l.label(data.billing_configured ? "billingUnknownBody" : "billingBody")}</p>
            <div className="plan-metrics">
              {["plan", "subscriptionStatus", "planPrice", "billingInterval", "trial", "renewal", "billingHistory", "paymentMethod"].map(
                (k) => (
                  <Metric
                    key={k}
                    label={l.label(k)}
                    value={demoSubscription ? (sampleValues[k] ?? l.label("unavailable")) : l.label("unavailable")}
                  />
                ),
              )}
            </div>
            <Link href="/settings" className="plan-link">
              {l.label("manageAccount")} ↗
            </Link>
          </section>
        </>
      )}
    </main>
  );
}
