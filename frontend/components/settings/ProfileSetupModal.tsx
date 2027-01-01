"use client";

import { useState, type FormEvent } from "react";
import { DesktopLayer } from "@/components/ui/DesktopLayer";
import { ScanLine } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Alert } from "@/components/ui/Alert";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/app/providers";

export function ProfileSetupModal() {
  const { t } = useI18n();

  const { needsProfileSetup, updateProfile } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    setSaving(true);
    setError("");
    try {
      await updateProfile(firstName.trim(), lastName.trim());
    } catch {
      setError(t("common.retry"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DesktopLayer
      open={needsProfileSetup}
      title={t("profile.setupTitle")}
      className="desktop-modal max-w-sm"
    >
      <div className="dm-content">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <ScanLine size={22} strokeWidth={2.2} />
        </div>
        <h2 className="mt-4 text-center font-display text-[18px] font-bold text-ink">
          {t("profile.setupTitle")}
        </h2>
        <p className="mx-auto mt-1.5 max-w-xs text-center text-[13px] text-ink-faint">
          {t("profile.setupBody")}
        </p>

        <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
          <div className="space-y-2">
            <Label htmlFor="setup-first">{t("profile.firstName")}</Label>
            <Input
              id="setup-first"
              data-initial-focus
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder={t("profile.firstNamePlaceholder")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="setup-last">{t("profile.lastName")}</Label>
            <Input
              id="setup-last"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder={t("profile.lastNamePlaceholder")}
            />
          </div>

          {error && <Alert variant="destructive">{error}</Alert>}

          <Button
            type="submit"
            variant="primary"
            className="mt-1 w-full"
            disabled={saving || !firstName.trim() || !lastName.trim()}
          >
            {t("profile.save")}
          </Button>
        </form>
      </div>
    </DesktopLayer>
  );
}
