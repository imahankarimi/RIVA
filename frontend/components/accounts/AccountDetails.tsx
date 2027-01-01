"use client";

import { ChevronLeft, ChevronRight, BookOpen } from "lucide-react";
import type { CSSProperties } from "react";
import { Silk } from "./Silk";
import { AccountSeal } from "../../../design-system/AccountSeal";
import { accountColors } from "../../../design-system/account-colors";
import { Modal } from "@/components/ui/Modal";
import { useI18n } from "@/lib/i18n";
import { formatCurrency, type BackendCurrency } from "@/lib/currency";
import type { Account } from "@/lib/types";
import { balanceSectors } from "../../../design-system/balance-dial";
import "./account-details.css";

const channels = (type: Account["type"]) => "var(" + `--c-${accountColors[type]}` + ")";

export function AccountDetails({
  rows,
  selected,
  currency,
  choose,
  close,
}: {
  rows: Account[];
  selected?: Account;
  currency: BackendCurrency;
  choose: (id: string) => void;
  close: () => void;
}) {
  const { t, locale } = useI18n();
  const index = selected ? rows.indexOf(selected) : -1;
  const step = (direction: number) =>
    choose(rows[(index + direction + rows.length) % rows.length]!.id);
  const sectors = selected ? balanceSectors(rows) : [];
  const share = sectors[index]?.share;
  const valid = selected && Number.isFinite(selected.balance);
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  });
  return (
    <Modal
      title={t("overlay.account")}
      icon={BookOpen}
      maxWidthClassName="max-w-2xl"
      open={index >= 0}
      onClose={close}
    >
      {selected && (
        <div className="account-inspect" style={{
          "--tone": channels(selected.type),
          "--foil": channels(selected.type),
        } as CSSProperties}>
          <div aria-live="polite">
            <div className="ledger-overview ai-reading">
              <Silk phase={index + 1} />
              <AccountSeal seed={Array.from(selected.id).reduce((sum, character) => sum + character.charCodeAt(0), 0)} />
              <div className="ai-readout" key={selected.id}>
              <span>{t("accountCard." + selected.type)}</span>
              <h3 dir="auto">{selected.name}</h3>
              <span>
                {t("overlay.balance")} · {currency}
              </span>
              <strong
                className="font-figures"
                dir="ltr"
                data-negative={selected.balance < 0}
              >
                {valid
                  ? formatCurrency(
                      selected.balanceDecimal ?? selected.balance,
                      currency,
                      locale,
                      { signed: selected.balance < 0 },
                    )
                  : t("accountCard.unavailable")}
              </strong>
              </div>
            </div>
            {valid &&
              share !== undefined &&
              sectors.every((s) => s.available) &&
              sectors.some((s) => s.share > 0) && (
                <div className="ai-share">
                  <div aria-hidden>
                    {sectors.map((s) => (
                      <i
                        key={s.id}
                        data-active={s.index === index}
                        style={{ flexGrow: s.share, "--segment": channels(s.type) } as CSSProperties}
                      />
                    ))}
                  </div>
                  <span>{t("overlay.visibleShare")}</span>
                  <bdi>
                    {share > 0 && share < 0.001
                      ? "<" + percent.format(0.001)
                      : percent.format(share)}
                  </bdi>
                </div>
              )}
            <dl>
              {selected.code && (
                <>
                  <dt>{t("overlay.code")}</dt>
                  <dd>
                    <bdi>{selected.code}</bdi>
                  </dd>
                </>
              )}
              <dt>{t("overlay.accountId")}</dt>
              <dd>
                <bdi>{selected.id}</bdi>
              </dd>
            </dl>
          </div>
          {rows.length > 1 && (
            <div className="ai-pager">
              <button
                type="button"
                aria-label={t("overlay.previous")}
                onClick={() => step(-1)}
              >
                <ChevronLeft size={18} className="flip-rtl" />
              </button>
              <span>
                {t("accountCard.position", {
                  index: (index + 1).toLocaleString(locale),
                  total: rows.length.toLocaleString(locale),
                })}
              </span>
              <button
                type="button"
                aria-label={t("overlay.next")}
                onClick={() => step(1)}
              >
                <ChevronRight size={18} className="flip-rtl" />
              </button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
