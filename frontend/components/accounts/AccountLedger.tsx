import { Silk } from "./Silk";
import { AccountSeal } from "../../../design-system/AccountSeal";
import { accountColors as colors } from "../../../design-system/account-colors";
import { memo, useEffect, useRef, useId, useState, type CSSProperties } from "react";
import { Check, Plus, ArrowDown, ArrowUp, Search, ChevronDown, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatCurrency, type BackendCurrency } from "@/lib/currency";
import type { Account } from "@/lib/types";
import { motion, useReducedMotion } from "framer-motion";
import "./ledger.css";
import { AccountDetails } from "./AccountDetails";

type Kind = Account["type"];
type Column = "name" | "type" | "balance";
type Metadata = Record<Kind, { labelKey: string; icon: React.ComponentType<{ className?: string }> }>;
const Seal = memo(AccountSeal);
const COMPOSER_TYPES = ["asset", "liability", "equity", "expense"] as const;

export function AccountLedger({ accounts, currency, total, types }: {
  accounts: Account[];
  currency: BackendCurrency;
  total: number;
  types: Metadata;
}) {
  const { t, locale } = useI18n();
  const [filter, select] = useState<Kind | "all">("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ by: Column; ascending: boolean }>();
  const [picked, pick] = useState<string>();
  const [exploring, explore] = useState(false);
  const reduce = useReducedMotion();
  // Keep the old tracks until React commits the new count so Motion can
  // measure both layouts while the desktop rail is changing width.
  const deck = useRef<HTMLDivElement>(null);
  const [columnsAvailable, setColumnsAvailable] = useState<number>();
  useEffect(() => {
    const node = deck.current;
    if (!node || reduce) return;
    const style = getComputedStyle(node);
    const gap = parseFloat(style.columnGap);
    const min = parseFloat(style.getPropertyValue("--note-min"));
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const capacity = Math.floor((entry.contentRect.width + gap) / (min + gap));
      setColumnsAvailable(Math.max(1, capacity));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduce]);
  const groups = (Object.keys(types) as Kind[]).map(type => ({
    type, label: t(types[type].labelKey),
  }));
  const query = search.trim().toLocaleLowerCase(locale);
  const rows = accounts.filter(a => (filter === "all" || a.type === filter)
    && [a.name, a.id].some(value => value.toLocaleLowerCase(locale).includes(query)));
  if (sort) {
    const { by, ascending } = sort;
    const label = (a: Account) => by === "type" ? t(types[a.type].labelKey) : a.name;
    rows.sort((a, b) => (ascending ? 1 : -1) * (by === "balance"
      ? a.balance - b.balance : label(a).localeCompare(label(b), locale, { numeric: true })));
  }
  const count = (n: number) => n.toLocaleString(locale);
  const columns = [["name", "accountColumn"], ["type", "typeColumn"], ["balance", "balanceColumn"]] as const;
  const selected = rows.find(a => a.id === picked);
  const theme = selected?.type ?? filter;
  const tone = theme === "all" ? "brand-bright-cyan" : colors[theme];
  const phase = selected ? accounts.indexOf(selected) + 1 : groups.findIndex(g => g.type === theme) + 1;
  return (
    <div className="account-ledger text-ink tabular-nums" style={{ "--tone": `var(--c-${tone})` } as CSSProperties}>
      <section className="ledger-overview">
        <Silk phase={phase} />
        <div className="ledger-readout" aria-live="polite">
          <p>{selected?.name ?? t("accounts.totalBalance")}</p>
          <motion.bdi key={selected?.id ?? "total"} className="ledger-total"
            initial={reduce ? false : { opacity: 0, y: 8 }} animate={{opacity: 1, y: 0}}>
            {formatCurrency(selected?.balance ?? total, currency, locale)}
          </motion.bdi>
          {selected ? <button onClick={() => pick(undefined)}><X size={14}/>{t("accounts.totalBalance")}</button>
            : <span>{count(accounts.length)} · {t("accounts.linkedCount")}</span>}
        </div>
      </section>
      <div className="ledger-tools">
        <div className="ledger-tabs">
          {[{ type: "all" as const, label: t("accounts.allTypes") }, ...groups].map(g =>
            <button key={g.type} aria-pressed={filter === g.type} onClick={() => { select(g.type); pick(undefined); }}>{g.label}</button>)}
        </div>
        <label className="ledger-search riva-field">
          <Search size={16} aria-hidden />
          <input type="search" aria-label={t("accounts.searchAccounts")} placeholder={t("accounts.searchAccounts")}
            value={search} onChange={e => { setSearch(e.target.value); pick(undefined); }} />
        </label>
      </div>
      <div>
        <div className="ledger-order">
          {columns.map(([by, key]) => {
            const active = sort?.by === by;
            const Arrow = active && sort.ascending ? ArrowUp : ArrowDown;
            return <button key={by} aria-pressed={active}
              onClick={() => setSort({ by, ascending: active ? !sort.ascending : by !== "balance" })}>
              {t("accounts." + key)} <Arrow size={13} aria-hidden />
            </button>;
          })}
        </div>
        <div className="ledger-deck" ref={deck}
          style={!reduce && columnsAvailable && rows.length ? {
            gridTemplateColumns: `repeat(${Math.min(columnsAvailable, rows.length)}, minmax(0, 1fr))`,
          } : undefined}>
          {rows.map((a, index) => {
            const { icon: Icon, labelKey } = types[a.type];
            const active = selected === a;
            const seed = Array.from(a.id).reduce((n,c) => n + c.charCodeAt(0), 0);
            return <motion.button type="button" className="ledger-note" key={a.id}
              style={{ "--foil": `var(--c-${colors[a.type]})` } as CSSProperties}
              layout={!reduce}
              initial={reduce ? false : {opacity:0, y:18, rotateX: -12}}
              animate={{opacity:1, y:0, rotateX:0}}
              transition={{duration:.38, delay: Math.min(index,8)*.04, layout:{type:"spring", stiffness:340, damping:32}}}
              aria-pressed={active} aria-haspopup="dialog" onClick={() => {
                pick(active ? undefined : a.id);
                explore(!active);
              }}>
              <Seal seed={seed} />
              <span className="ledger-kind"><Icon className="size-[17px]" />{t(labelKey)}<ChevronDown size={16}/></span>
              <bdi>{a.name}</bdi>
              <strong className={a.balance < 0 ? "text-fin-negative" : ""}><bdi>{formatCurrency(a.balance, currency, locale)}</bdi></strong>
              {active && <span className="ledger-id" dir="ltr">ID · {a.id}</span>}
            </motion.button>;
          })}
        </div>
        <AccountDetails rows={rows} selected={exploring ? selected : undefined} currency={currency} choose={pick} close={() => explore(false)}/>
        {!rows.length && <div role="status" className="p-8 text-center text-sm">
          {t("accounts.noResults")}
          <button className="mx-auto mt-2 block underline" onClick={() => { select("all"); setSearch(""); }}>{t("accounts.clearFilters")}</button>
        </div>}
      </div>
    </div>
  );
}

export function AccountComposer({ types, currency }: { types: Metadata; currency: BackendCurrency }) {
  const { t, locale } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [name, rename] = useState("");
  const [kind, choose] = useState<Kind>("asset");
  const [done, finish] = useState(false);
  const { icon: Icon, labelKey } = types[kind];
  const foilStyle = (type: Kind) => ({ "--foil": `var(--c-${colors[type]})` } as CSSProperties);
  return (
    <>
      <button className="composer-open" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
        <Plus size={17} />{t("accounts.linkNew")}
      </button>
      <dialog ref={dialog} className="account-composer" aria-labelledby={title} style={foilStyle(kind)}
        onClose={() => { rename(""); choose("asset"); finish(false); }}>
        <div className="composer-layout">
          <div className="composer-stage">
            <div className="composer-card" data-kind={kind} aria-hidden="true">
              {COMPOSER_TYPES.map(type => (
                <span key={type} className="composer-seal-layer" data-active={type === kind}
                  style={foilStyle(type)}>
                  <Seal seed={Object.keys(types).indexOf(type) * 7 + 4} />
                </span>
              ))}
              <div><Icon className="size-5" />{t(labelKey)}</div>
              <bdi>{name.trim() || t("accounts.draftName")}</bdi>
              <strong>{formatCurrency(0, currency, locale)}</strong>
            </div>
            <span>{t("accounts.preview")}</span>
          </div>
          <form onSubmit={e => {
            e.preventDefault();
            if (done) dialog.current?.close();
            else if (name.trim()) finish(true);
          }}>
            <h2 id={title}>{t(done ? "accounts.demoComplete" : "accounts.linkNew")}</h2>
            <p>{t("accounts.linkDemo")}</p>
            {!done && <>
              <label>{t("accounts.draftName")}
                <input autoFocus required placeholder={t("accounts.exampleName")} value={name}
                  onChange={e => rename(e.target.value)} />
              </label>
              <fieldset>
                <legend>{t("accounts.draftType")}</legend>
                {COMPOSER_TYPES.map(type => {
                  const { icon: Glyph, labelKey: key } = types[type];
                  return <label key={type}>
                    <input type="radio" name="kind" checked={kind === type} onChange={() => choose(type)} />
                    <Glyph className="size-4" />{t(key)}
                    {kind === type && <Check size={14} />}
                  </label>;
                })}
              </fieldset>
            </>}
            <footer>
              {!done && <button type="button" onClick={() => dialog.current?.close()}>{t("common.cancel")}</button>}
              <button type="submit" disabled={!name.trim()}>
                {done ? <Check size={16}/> : <Plus size={16}/>}
                {t(done ? "accounts.done" : "accounts.addAccount")}
              </button>
            </footer>
          </form>
        </div>
      </dialog>
    </>
  );
}
