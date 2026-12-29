"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight,
  Layers3, ListFilter, LockKeyhole, Search,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/lib/i18n";
import { getAccountDisplayName } from "@/lib/i18n/labels";
import { formatCurrency, formatNumber, type BackendCurrency } from "@/lib/currency";
import type { Account } from "@/lib/types";
import { accountColors, balanceSectors, createBalanceDial } from "../../../design-system/balance-dial";
import "../../../design-system/account-cards.css";

type Props = {
  accounts: Account[];
  currency: BackendCurrency;
  unavailable?: boolean;
  onRetry?: () => void;
} | { onSignIn: () => void };

function BalanceDial({ sectors, index, select, value, share }: {
  sectors: ReturnType<typeof balanceSectors>;
  index: number;
  select: (id: string) => void;
  value: string;
  share: string;
}) {
  const { dir, t } = useI18n();
  const canvas = useRef<HTMLCanvasElement>(null);
  const dial = useRef<ReturnType<typeof createBalanceDial>>();
  const interactive = sectors.length > 1;

  useEffect(() => {
    dial.current = createBalanceDial(canvas.current!, select);
    return () => dial.current?.dispose();
  }, [select]);

  useEffect(() => {
    dial.current?.update(sectors, index, dir === "rtl");
  }, [sectors, index, dir]);

  return (
    <div className="account-dial">
      <canvas
        ref={canvas}
        role={interactive ? "slider" : "img"}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? t("accountCard.select") : value}
        aria-valuetext={interactive ? value : undefined}
        aria-valuenow={interactive ? index + 1 : undefined}
        aria-valuemin={interactive ? 1 : undefined}
        aria-valuemax={interactive ? sectors.length : undefined}
        onKeyDown={(event) => {
          const forward = dir === "rtl" ? -1 : 1;
          const positions: Record<string, number> = {
            ArrowRight: index + forward, ArrowLeft: index - forward,
            ArrowUp: index + 1, ArrowDown: index - 1,
            Home: 0, End: sectors.length - 1,
          };
          const next = positions[event.key];
          if (next === undefined) return;
          event.preventDefault();
          select(sectors[Math.max(0, Math.min(next, sectors.length - 1))]!.id);
        }}
      />
      <div className="account-dial-center" aria-hidden="true">
        <bdi dir="ltr" key={share}>{share || "—"}</bdi>
        <span>{t("accountCard.share")}</span>
      </div>
    </div>
  );
}

function AccountExplorer({ accounts, currency }: { accounts: Account[]; currency: BackendCurrency }) {
  const { locale, t } = useI18n();
  const [selectedId, select] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const listId = useId();
  const ordered = useMemo(() => {
    const magnitude = (account: Account) => Number.isFinite(account.balance) ? Math.abs(account.balance) : -1;
    return [...accounts].sort((a, b) => magnitude(b) - magnitude(a));
  }, [accounts]);
  const sectors = useMemo(() => balanceSectors(ordered), [ordered]);
  const index = Math.max(0, ordered.findIndex((account) => account.id === selectedId));
  const selected = ordered[index]!;
  const hasBalances = sectors[0]!.share > 0;
  const missing = ordered.filter((account) => !Number.isFinite(account.balance)).length;
  const percent = useMemo(() => new Intl.NumberFormat(locale, {
    style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1,
  }), [locale]);
  const shareOf = (position: number) => {
    if (!hasBalances || !Number.isFinite(ordered[position]!.balance)) return "";
    const { share } = sectors[position]!;
    return share > 0 && share < 0.001 ? " <" + percent.format(0.001) : percent.format(share);
  };
  const money = (account: Account) => Number.isFinite(account.balance)
    ? formatCurrency(account.balanceDecimal ?? account.balance, currency, locale, { signed: account.balance < 0 })
    : t("accountCard.unavailable");
  const name = (account: Account) => getAccountDisplayName(account.name, t);
  const kind = (account: Account) => t("accountCard." + account.type);
  const count = (value: number) => formatNumber(value, locale);
  const amount = money(selected);
  const share = shareOf(index);
  const position = t("accountCard.position", { index: count(index + 1), total: count(ordered.length) });
  const step = (delta: number) => select(ordered[(index + delta + ordered.length) % ordered.length]!.id);

  const matches = useMemo(() => {
    if (!expanded) return [];
    const term = query.trim().toLocaleLowerCase(locale);
    return ordered.map((account, rank) => ({ account, rank })).filter(({ account }) =>
      [account.name, getAccountDisplayName(account.name, t), account.code, t("accountCard." + account.type)]
        .some((value) => value?.toLocaleLowerCase(locale).includes(term)));
  }, [expanded, query, ordered, t, locale]);

  useEffect(() => {
    if (expanded) search.current?.focus({ preventScroll: true });
  }, [expanded]);

  function closeList() {
    setExpanded(false);
    setQuery("");
    toggle.current?.focus({ preventScroll: true });
  }

  return (
    <div className="account-explorer" data-expanded={expanded}
      onKeyDown={(event) => {
        if (expanded && event.key === "Escape") {
          event.preventDefault();
          closeList();
        }
      }}>
      <div className="account-stage">
        <div className="account-overview">
          {hasBalances ? (
            <BalanceDial sectors={sectors} index={index} select={select} share={share}
              value={[name(selected), amount, share].filter(Boolean).join(" · ")} />
          ) : (
            <div className="account-quiet">
              <Layers3 size={28} aria-hidden />
              <p>{t(missing === ordered.length ? "accountCard.unavailable" : "accountCard.zero")}</p>
            </div>
          )}
          <div className="account-selection">
            {ordered.length > 1 && (
              <button type="button" className="account-step" onClick={() => step(-1)} aria-label={t("accountCard.previous")}>
                <ChevronLeft size={19} className="flip-rtl" aria-hidden />
              </button>
            )}
            <div className="account-identity" aria-live="polite" aria-atomic="true">
              <div key={selected.id} className="account-readout">
                <h4><bdi>{name(selected)}</bdi></h4>
                <span className="sr-only">{t("accounts.balanceColumn")}</span>
                <bdi dir="ltr" data-account-balance className="font-mono font-figures"
                  data-length={amount.length > 19 ? "long" : amount.length > 13 ? "medium" : "short"}>
                  {amount}
                </bdi>
                <div className="account-kind">
                  <i style={{ backgroundColor: `rgb(var(--c-${accountColors[selected.type]}))` }} />
                  {kind(selected)}
                  {selected.code && <><span aria-hidden>·</span><bdi>{selected.code}</bdi></>}
                </div>
                <span className="sr-only">{share && t("accountCard.share") + " " + share} {position}</span>
              </div>
            </div>
            {ordered.length > 1 && (
              <button type="button" className="account-step" onClick={() => step(1)} aria-label={t("accountCard.next")}>
                <ChevronRight size={19} className="flip-rtl" aria-hidden />
              </button>
            )}
          </div>
        </div>

        <div className="account-comparison" id={listId} hidden={!expanded}>
          <div className="account-find">
            <Search size={16} aria-hidden />
            <input type="search" ref={search} value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder={t("accounts.searchAccounts")} aria-label={t("accounts.searchAccounts")} />
          </div>
          <p>
            {hasBalances && t("accountCard.explanation")}
            {missing > 0 && " " + t("accountCard.excluded", { count: count(missing) })}
          </p>
          <div className="account-rows" key={query}>
            {matches.map(({ account, rank }) => (
              <button key={account.id} type="button" aria-pressed={account.id === selected.id}
                onClick={() => { select(account.id); closeList(); }}>
                <span className="account-row-label">
                  <bdi>{name(account)}</bdi>
                  <span className="account-kind">
                    <i style={{ backgroundColor: `rgb(var(--c-${accountColors[account.type]}))` }} />
                    {kind(account)} {account.code && <bdi>{account.code}</bdi>}
                  </span>
                </span>
                <span className="account-row-value">
                  <bdi dir="ltr" className="font-mono font-figures">{money(account)}</bdi>
                  <small><bdi dir="ltr">{shareOf(rank)}</bdi></small>
                </span>
                {account.id === selected.id && <Check size={15} aria-hidden />}
              </button>
            ))}
            {!matches.length && <p role="status">{t("accounts.noResults")}</p>}
          </div>
        </div>
      </div>
      <button className="account-toggle" type="button" ref={toggle} aria-expanded={expanded}
        aria-controls={listId} onClick={() => expanded ? closeList() : setExpanded(true)}>
        <ListFilter size={17} aria-hidden />
        <span>{t(expanded ? "accountCard.back" : "accountCard.compare")}</span>
        <small>{position}</small>
        <ChevronDown size={16} aria-hidden />
      </button>
    </div>
  );
}

export function AccountCards(props: Props) {
  const { t } = useI18n();
  const locked = "onSignIn" in props;
  const unavailable = !locked && props.unavailable;
  return (
    <Card className="account-atlas">
      <div className="account-heading">
        <h3>{t("nav.accounts")}</h3>
        <Link href="/accounts" aria-label={t("accountCard.view")}>
          {t("common.seeAll")} <ArrowUpRight size={15} className="flip-rtl" aria-hidden />
        </Link>
      </div>
      {locked || unavailable || !props.accounts.length ? (
        <div className="account-quiet" role="status">
          {locked ? <LockKeyhole size={26} aria-hidden /> : <Layers3 size={26} aria-hidden />}
          <h4>{t(locked ? "accountCard.locked" : unavailable ? "accounts.loadErrorTitle" : "accounts.emptyTitle")}</h4>
          {!locked && <p>{t(unavailable ? "accounts.loadErrorBody" : "accounts.emptyBody")}</p>}
          {locked && <button type="button" onClick={props.onSignIn}>{t("accountCard.signIn")}</button>}
          {unavailable && props.onRetry && <button type="button" onClick={props.onRetry}>{t("common.retry")}</button>}
        </div>
      ) : (
        <AccountExplorer accounts={props.accounts} currency={props.currency} />
      )}
    </Card>
  );
}
