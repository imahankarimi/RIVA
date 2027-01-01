"use client";

import { PendingSignal } from "../../../design-system/FinancialLoading";
import { useEffect, useId, useState } from "react";
import { Check, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { useI18n } from "@/lib/i18n";
import { useBusiness } from "@/app/providers";
import { getBusinessContext, updateBusinessContext } from "@/lib/api/businessContext";

export function BusinessContextSection({ embedded = false }: { embedded?: boolean }) {
  const { business } = useBusiness();
  // Never reuse a previous business's draft/loading state across a workspace switch.
  return <BusinessContextEditor key={business.id} businessId={business.id} embedded={embedded} />;
}

function BusinessContextEditor({ businessId, embedded }: { businessId: string; embedded: boolean }) {
  const { t, locale } = useI18n();
  const titleId = useId();
  const [context, setContext] = useState("");
  const [original, setOriginal] = useState("");
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const dirty = context.trim() !== original.trim();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    setSaved(false);
    setSaveError(false);
    getBusinessContext(businessId)
      .then((response) => {
        if (!cancelled) {
          const value = response.context ?? "";
          setContext(value);
          setOriginal(value);
        }
      })
      .catch(() => { if (!cancelled) setFailed(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [businessId, attempt]);

  const save = async () => {
    if (loading || failed || saving || !dirty) return;
    setSaving(true);
    setSaved(false);
    setSaveError(false);
    try {
      const updated = await updateBusinessContext(businessId, context.trim());
      const value = updated.context ?? "";
      setContext(value); setOriginal(value);
      setSaved(true);
    } catch {
      setSaveError(true);
    } finally { setSaving(false); }
  };

  const body = (
    <>
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line bg-surfaceMuted text-ink-soft">
          <ScanLine size={18} aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 id={titleId} className="text-riva-card-title font-semibold text-ink">{t("businessContext.title")}</h3>
          <p className="mt-1 text-riva-ui leading-5 text-ink-soft">{t("businessContext.subtitle")}</p>
        </div>
      </div>
      {loading || failed ? (
        <div className="mt-4 grid min-h-36 place-items-center">
          {loading ? <PendingSignal label={t("common.loading")} /> : (
            <button type="button" className="min-h-riva-control-touch rounded-md border border-line px-3 text-sm text-ink" onClick={() => retry(n => n + 1)}>
              {t("businessContext.loadError")} · {t("common.retry")}
            </button>
          )}
        </div>
      ) : (
        <>
          <Textarea value={context} disabled={saving} aria-labelledby={titleId}
            onChange={(event) => { setContext(event.target.value); setSaved(false); setSaveError(false); }}
            placeholder={t("businessContext.placeholder")} rows={5} maxLength={4000} className="mt-4 px-4 py-3 text-base leading-6" />
          <p className="mt-1 text-end text-riva-label text-ink-faint"><bdi>{new Intl.NumberFormat(locale).format(context.length)} / {new Intl.NumberFormat(locale).format(4000)}</bdi></p>
        </>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" size="sm" onClick={save} disabled={loading || failed || saving || !dirty}>
          {saving ? t("addIncome.saving") : t("businessContext.save")}
        </Button>
        {saved && <span role="status" className="inline-flex items-center gap-2 text-riva-label font-medium text-moss-700"><Check size={15} aria-hidden />{t("businessContext.saved")}</span>}
      </div>
      {saveError && <p role="alert" className="mt-3 text-riva-label text-rose-700">{locale === "fa" ? "ذخیره ناموفق بود. دوباره تلاش کنید." : "Could not save your business context. Please try again."}</p>}
    </>
  );
  return embedded ? <section className="settings-section">{body}</section> : <Card className="p-5 sm:p-6">{body}</Card>;
}
