"use client";

import { type CSSProperties, memo, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight,
  Landmark, CreditCard, PiggyBank, TrendingUp, TrendingDown,
  Layers3, ListFilter, LockKeyhole, Search,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/lib/i18n";
import { getAccountDisplayName } from "@/lib/i18n/labels";
import { formatCurrency, formatNumber, type BackendCurrency } from "@/lib/currency";
import type { Account } from "@/lib/types";
import { accountColors, balanceSectors, createBalanceDial, groupBalanceSectors } from "../../../design-system/balance-dial";
import { motion, useReducedMotion } from "framer-motion";
import { Silk } from "../accounts/Silk";
import { AccountSeal } from "../../../design-system/AccountSeal";
import "../../../design-system/account-cards.css";

const Seal = memo(AccountSeal);
const typeIcons = {
  asset: Landmark, liability: CreditCard, equity: PiggyBank, revenue: TrendingUp, expense: TrendingDown,
};

type Props = {
  accounts: Account[];
  currency: BackendCurrency;
  unavailable?: boolean;
  onRetry?: () => void;
} | { onSignIn: () => void };

function BalanceDial({ sectors, index, select, value, share, describe }: {
  sectors: ReturnType<typeof balanceSectors>;
  index: number;
  select: (id: string) => void;
  value: string;
  share: string;
  describe: (rank: number) => string;
}) {
  const { dir, t } = useI18n();
  const canvas = useRef<HTMLCanvasElement>(null);
  const dial = useRef<ReturnType<typeof createBalanceDial>>();
  const [preview, setPreview] = useState(-1);
  const interactive = sectors.length > 1;
  const [canvasReady, setCanvasReady] = useState(true);
  const descriptionId = useId();

  useEffect(() => {
    try {
      dial.current = canvas.current ? createBalanceDial(canvas.current, select, setPreview) : undefined;
      setCanvasReady(Boolean(dial.current));
    } catch {
      setCanvasReady(false);
    }
    return () => dial.current?.dispose();
  }, [select]);

  useEffect(() => {
    dial.current?.update(sectors, index, dir === "rtl");
  }, [sectors, index, dir]);

  return (
    <div className="account-dial" data-canvas-ready={canvasReady}>
      <canvas
        ref={canvas}
        hidden={!canvasReady}
        role={interactive ? "slider" : "img"}
        tabIndex={canvasReady && interactive ? 0 : undefined}
        aria-describedby={descriptionId}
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
      {sectors[preview] && preview !== index && (
        <div className="account-probe" aria-hidden="true">
          <bdi>{describe(preview)}</bdi>
        </div>
      )}
      <span className="sr-only" id={descriptionId}>{t("accountCard.explanation")}</span>
      <div className="account-dial-center" aria-hidden={canvasReady}>
        <bdi dir="ltr" key={share}>{share || "—"}</bdi>
        <span>{t("accountCard.share")}</span>
      </div>
    </div>
  );
}

function AccountExplorer({ accounts, currency }: { accounts: Account[]; currency: BackendCurrency }) {
  const { locale, t } = useI18n();
  const reduce = useReducedMotion();
  const [dialVisible, showDial] = useState(false);
  const [selectedId, select] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<Account["type"] | "all">("all");
  const toggle = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const overview = useRef<HTMLDivElement>(null);
  const listId = useId();
  const ordered = useMemo(() => {
    const magnitude = (account: Account) => Number.isFinite(account.balance) ? Math.abs(account.balance) : -1;
    return [...accounts].sort((a, b) => magnitude(b) - magnitude(a));
  }, [accounts]);
  const sectors = useMemo(() => balanceSectors(ordered), [ordered]);
  const groups = useMemo(() => groupBalanceSectors(sectors), [sectors]);
  const activeType = typeFilter === "all" || groups.some(group => group.type === typeFilter) ? typeFilter : "all";
  const index = Math.max(0, ordered.findIndex((account) => account.id === selectedId));
  const selected = ordered[index]!;
  const hasBalances = sectors.some((sector) => sector.share > 0);
  const missing = ordered.filter((account) => !Number.isFinite(account.balance)).length;
  const percent = useMemo(() => new Intl.NumberFormat(locale, {
    style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1,
  }), [locale]);
  const formatShare = (share: number) => share > 0 && share < 0.001 ? " <" + percent.format(0.001) : percent.format(share);
  const shareOf = (position: number) => {
    if (!hasBalances || !Number.isFinite(ordered[position]!.balance)) return "";
    const { share } = sectors[position]!;
    return formatShare(share);
  };
  const money = (account: Account) => Number.isFinite(account.balance)
    ? formatCurrency(account.balanceDecimal ?? account.balance, currency, locale, { signed: account.balance < 0 })
    : t("accountCard.unavailable");
  const name = (account: Account) => getAccountDisplayName(account.name, t);
  const kind = (account: Account) => t("accountCard." + account.type);
  const channels = (type: Account["type"]) => `var(--c-${accountColors[type]})`;
  const pigment = (type: Account["type"]) => `rgb(${channels(type)})`;
  const count = (value: number) => formatNumber(value, locale);
  const Icon = typeIcons[selected.type];
  const phase = accounts.indexOf(selected) + 1;
  const amount = money(selected);
  const share = shareOf(index);
  const describe = (rank: number) => {
    const account = ordered[rank]!;
    return [name(account), money(account), shareOf(rank)].filter(Boolean).join(" · ");
  };
  const position = t("accountCard.position", { index: count(index + 1), total: count(ordered.length) });
  const step = (delta: number) => select(ordered[(index + delta + ordered.length) % ordered.length]!.id);

  const matches = useMemo(() => {
    if (!expanded) return [];
    const term = query.trim().toLocaleLowerCase(locale);
    return ordered.map((account, rank) => ({ account, rank })).filter(({ account }) =>
      (activeType === "all" || activeType === account.type) && [account.name, getAccountDisplayName(account.name, t), account.code, t("accountCard." + account.type)]
        .some((value) => value?.toLocaleLowerCase(locale).includes(term)));
  }, [expanded, query, ordered, t, locale, activeType]);

  useEffect(() => {
    if (overview.current) overview.current.inert = expanded;
    const compact = window.matchMedia("(max-width: 639px)").matches;
    if (expanded) search.current?.focus({ preventScroll: !compact });
    else if (opener.current) {
      (opener.current.isConnected ? opener.current : toggle.current)?.focus({ preventScroll: !compact });
      opener.current = null;
    }
  }, [expanded]);

  function closeList() {
    setExpanded(false);
    setQuery("");
    setTypeFilter("all");
  }

  function openComparison(type: Account["type"] | "all" = "all", trigger: HTMLButtonElement | null = toggle.current) {
    opener.current = trigger;
    setTypeFilter(type);
    setQuery("");
    setExpanded(true);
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
        <div className="account-overview" ref={overview} aria-hidden={expanded}>
          <div className="account-selection" style={{ "--tone": channels(selected.type) } as CSSProperties}>
            <Silk phase={phase} className="account-wave" />
            <div className="account-switch">
              <div className="account-kind">
                <Icon size={17} aria-hidden />
                {kind(selected)}
                {selected.code && <><span aria-hidden>·</span><bdi>{selected.code}</bdi></>}
              </div>
              {ordered.length > 1 && <>
                <button type="button" className="account-step" onClick={() => step(-1)} aria-label={t("accountCard.previous")}>
                  <ChevronLeft size={19} className="flip-rtl" aria-hidden />
                </button>
                <button type="button" className="account-step" onClick={() => step(1)} aria-label={t("accountCard.next")}>
                  <ChevronRight size={19} className="flip-rtl" aria-hidden />
                </button>
              </>}
            </div>
            <div className="account-readout" aria-live="polite" aria-atomic="true">
              <h4><bdi>{name(selected)}</bdi></h4>
              <span className="sr-only">{t("accounts.balanceColumn")}</span>
              <motion.bdi key={selected.id} dir="ltr" data-account-balance className="font-figures"
                initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                data-negative={Number.isFinite(selected.balance) && selected.balance < 0}
                data-length={amount.length > 19 ? "long" : amount.length > 13 ? "medium" : "short"}>
                {amount}
              </motion.bdi>
              <span className="sr-only">{kind(selected)} {selected.code} {position}</span>
            </div>
          </div>
          {hasBalances && <div className="account-views">
            <button type="button" aria-pressed={!dialVisible} onClick={() => showDial(false)}>
              {t("accountCard.composition")}
            </button>
            <button type="button" aria-pressed={dialVisible} onClick={() => showDial(true)}>
              {t("accountCard.share")} {share && <bdi dir="ltr">{share}</bdi>}
            </button>
          </div>}
          {!hasBalances || dialVisible ? (
            <div className="account-visual">
              {hasBalances ? (
                <BalanceDial sectors={sectors} index={index} select={select} share={share}
                  value={describe(index)} describe={describe} />
              ) : (
                <div className="account-quiet">
                  <Layers3 size={28} aria-hidden />
                  <p>{t(missing === ordered.length ? "accountCard.unavailable" : "accountCard.zero")}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="account-mix">
              {groups.map((group) => {
                const GroupIcon = typeIcons[group.type];
                const label = t("accountCard." + group.type);
                const value = group.available ? formatShare(group.share) : t("accountCard.unavailable");
                return (
                  <button key={group.type} type="button" className="account-mix-key"
                    style={{ "--foil": pigment(group.type) } as CSSProperties}
                    data-current={group.type === selected.type}
                    aria-label={t("accountCard.compareType", { type: label }) + " · " + value}
                    onClick={(event) => openComparison(group.type, event.currentTarget)}>
                    <GroupIcon size={16} aria-hidden />
                    <span>{label}</span>
                    <span className="account-mix-track" aria-hidden>
                      <i style={{ transform: `scaleX(${group.share})` }} />
                    </span>
                    <bdi dir="ltr">{group.available ? value : "—"}</bdi>
                    <Seal seed={Object.keys(typeIcons).indexOf(group.type) * 7 + 4} className="account-seal" />
                  </button>
                );
              })}
            </div>
          )}
          {hasBalances && <p className="account-dial-note">{t("accountCard.absoluteShare")}</p>}
          {missing > 0 && <p className="account-partial">{t("accountCard.excluded", { count: count(missing) })}</p>}
        </div>

        <div className="account-comparison" id={listId} hidden={!expanded}>
          <div className="account-comparison-heading">
            <h4>{t("accountCard.compare")}</h4>
            <select value={activeType} onChange={(event) => setTypeFilter(event.target.value as Account["type"] | "all")} aria-label={t("accounts.typeColumn")}>
              <option value="all">{t("accounts.allTypes")}</option>
              {groups.map(group => <option key={group.type} value={group.type}>{t("accountCard." + group.type)}</option>)}
            </select>
          </div>
          <div className="account-find">
            <Search size={16} aria-hidden />
            <input type="search" ref={search} value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder={t("accounts.searchAccounts")} aria-label={t("accounts.searchAccounts")} />
          </div>
          <p>
            {hasBalances && t("accountCard.absoluteShare")}
            {missing > 0 && " " + t("accountCard.excluded", { count: count(missing) })}
          </p>
          {share && (
            <div className="account-reference">
              <i aria-hidden />
              <span>{t("accountCard.reference")} <bdi>{name(selected)}</bdi></span>
              <bdi dir="ltr">{share}</bdi>
            </div>
          )}
          <div className="account-rows">
            {matches.map(({ account, rank }) => (
              <button key={account.id} type="button" aria-pressed={account.id === selected.id}
                onClick={() => { select(account.id); closeList(); }}>
                <span className="account-row-label">
                  <bdi>{account.id === selected.id && <Check size={15} aria-hidden />}{name(account)}</bdi>
                  <span className="account-kind">
                    <i style={{ backgroundColor: pigment(account.type) }} />
                    {kind(account)} {account.code && <bdi>{account.code}</bdi>}
                  </span>
                </span>
                <span className="account-row-value">
                  <bdi dir="ltr" data-negative={Number.isFinite(account.balance) && account.balance < 0} className="font-mono font-figures">{money(account)}</bdi>
                  <small><bdi dir="ltr">{shareOf(rank)}</bdi></small>
                </span>
                {hasBalances && Number.isFinite(account.balance) && (
                  <span className="account-row-track" aria-hidden>
                    <i style={{ transform: `scaleX(${sectors[rank]!.share})`, backgroundColor: pigment(account.type) }} />
                    {share && <span style={{ insetInlineStart: `${sectors[index]!.share * 100}%` }} />}
                  </span>
                )}
              </button>
            ))}
            {!matches.length && <p role="status">{t("accounts.noResults")}</p>}
          </div>
        </div>
      </div>
      <button className="account-toggle" type="button" ref={toggle} aria-expanded={expanded}
        aria-controls={listId} onClick={() => expanded ? closeList() : openComparison()}>
        <ListFilter size={17} aria-hidden />
        <span>{t(expanded ? "common.close" : "accountCard.compare")}</span>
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
        {locked ? <button type="button" onClick={props.onSignIn} aria-label={t("accountCard.view")}>
          {t("common.seeAll")} <ArrowUpRight size={15} className="flip-rtl" aria-hidden />
        </button> : <Link href="/accounts" aria-label={t("accountCard.view")}>
          {t("common.seeAll")} <ArrowUpRight size={15} className="flip-rtl" aria-hidden />
        </Link>}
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
