"use client";
import Link from "next/link";
import { BadgeCheck, ShieldCheck, WalletCards } from "lucide-react";
import { useBusiness } from "@/app/providers";
import { useResource } from "./usePlanning";
import { usePlanLabels, Metric } from "./Primitives";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import type { Membership } from "./types";
import "../../../design-system/planning.css";

export function MembershipView() {
  const { business } = useBusiness();
  const l = usePlanLabels(business.currency);
  const { data, error, reload } = useResource<Membership>("/api/membership");
  return (
    <main className="plan-page">
      <div className="plan-title">
        <h1>{l.label("membership")}</h1>
        <p>{l.label("membershipDesc")}</p>
      </div>
      {error ? (
        <ErrorState
          title={l.label("error")}
          retryLabel={l.label("retry")}
          onRetry={() => void reload()}
        />
      ) : !data ? (
        <LoadingState label={l.label("loading")} />
      ) : (
        <>
          <section className="membership-hero">
            <div className="membership-top">
              <span className="membership-wordmark">RIVA</span>
              <span className="membership-status">
                <ShieldCheck size={16} />
                {l.label("accountActive")}
              </span>
            </div>
            <div className="membership-center">
              <span>{l.label("accountAccess")}</span>
              <h2>{l.label("membership")}</h2>
              <p>{data.email}</p>
            </div>
            <div className="membership-bottom">
              <div>
                <small>{l.label("memberSince")}</small>
                <strong>{l.date(data.member_since)}</strong>
              </div>
              <div>
                <small>{l.label("email")}</small>
                <strong>
                  <BadgeCheck size={17} />
                  {l.label(data.email_verified ? "verified" : "unverified")}
                </strong>
              </div>
            </div>
          </section>
          <section className="plan-panel membership-lifecycle">
            <div className="plan-section-head">
              <h2>{l.label("accountTimeline")}</h2>
              <span>{l.label("accountActive")}</span>
            </div>
            <div className="membership-line" aria-hidden>
              <i />
              <span />
              <i />
            </div>
            <div className="plan-record-top">
              <span>
                <b>{l.label("memberSince")}</b>
                <small>{l.date(data.member_since)}</small>
              </span>
              <span>
                <b>{l.label("today")}</b>
                <small>{l.label("accountActive")}</small>
              </span>
            </div>
          </section>
          <section className="plan-panel membership-billing">
            <div className="plan-section-head">
              <h2>{l.label("billingUnavailable")}</h2>
              <WalletCards size={22} />
            </div>
            <p>{l.label("billingBody")}</p>
            <div className="plan-metrics">
              {["plan", "renewal", "billingHistory", "paymentMethod"].map(
                (k) => (
                  <Metric
                    key={k}
                    label={l.label(k)}
                    value={l.label("unavailable")}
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
