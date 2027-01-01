"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  User, Shield, Palette, Globe, HardDrive, Lock, Plus, Trash2, Pencil,
  LogOut, Sun, Moon, Monitor, Check, Loader2, ScanLine, Eye, EyeOff,
  Briefcase, ArrowUpRight, LifeBuoy,
} from "lucide-react";
import { WebappHeader } from "@/components/webapp/WebappHeader";
import { usePreview } from "@/components/preview/PreviewProvider";
import { GuestLockedSectionView } from "@/components/preview/views/GuestLockedSectionView";
import { Button } from "@/components/glisse";
import { Input } from "@/components/glisse";
import { Label } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import { Alert } from "@/components/ui/Alert";
import { useToast } from "@/components/ui/Toast";
import { CurrencySelect, CurrencyLockWarning } from "@/components/settings/CurrencySelect";
import { BusinessContextSection } from "@/components/settings/BusinessContextSection";
import { ImportExportModal } from "@/components/settings/ImportExportModal";
import { useI18n, localeMeta, type Locale } from "@/lib/i18n";
import { useBusiness, useAuth } from "@/app/providers";
import { changePassword } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { useRouter } from "next/navigation";
import { usePreferences } from "@/lib/preferences/PreferencesProvider";
import { useTransactions } from "@/lib/hooks/useTransactions";
import { CURRENCY_META, defaultCurrencyFor, type BackendCurrency } from "@/lib/currency";
import { Avatar } from "@/components/ui/Avatar";
import { DURATION, EASE_REVEAL, motionDuration } from "@/lib/motion/tokens";
import { settingsTabFromHash, type TabId } from "./settings-navigation";
import "./settings.css";

function useCopy() {
  const { locale } = useI18n();
  return (en: string, fa: string) => locale === "fa" ? fa : en;
}

function Section({ title, description, children }: {
  title: string; description?: string; children: React.ReactNode;
}) {
  return (
    <section className="settings-section">
      <div className="settings-section-heading">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      <div className="settings-section-content">{children}</div>
    </section>
  );
}

function ProfileTab() {
  const { t } = useI18n();
  const copy = useCopy();
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const reduced = useReducedMotion();
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const displayName = user ? [user.firstName, user.lastName].filter(Boolean).join(" ") : "";

  const begin = () => {
    setFirstName(user?.firstName ?? ""); setLastName(user?.lastName ?? "");
    setError(""); setEditing(true);
  };
  const save = async () => {
    if (saving || !firstName.trim() || !lastName.trim()) return;
    setSaving(true); setError("");
    try {
      await updateProfile(firstName.trim(), lastName.trim());
      setEditing(false);
      toast(copy("Profile saved.", "پروفایل ذخیره شد."), { variant: "success" });
    } catch {
      setError(copy("Could not save your profile. Please try again.", "ذخیره پروفایل ناموفق بود. دوباره تلاش کنید."));
    } finally { setSaving(false); }
  };

  return (
    <Section title={t("settings.profile")} description={copy("Manage the name shown on your account.", "نام نمایشی حساب خود را مدیریت کنید.")}>
      <div className="settings-identity">
        <Avatar name={displayName || user?.email} size="lg" className="h-16 w-16 text-lg shrink-0" />
        <div className="settings-identity-details">
          <strong>{displayName || user?.email}</strong>
          {user?.email && <span dir="ltr">{user.email}</span>}
        </div>
        {!editing && <Button variant="outline" type="button" onClick={begin}><Pencil size={14} aria-hidden />{t("common.edit")}</Button>}
      </div>
      <AnimatePresence initial={false}>
        {editing && (
          <motion.form key="profile-form" className="settings-form mt-5" initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: motionDuration(DURATION.fast, reduced), ease: EASE_REVEAL }}
            onSubmit={(event) => { event.preventDefault(); void save(); }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label htmlFor="settings-first-name">{t("profile.firstName")}</Label><Input autoFocus id="settings-first-name" value={firstName} disabled={saving} onChange={(e) => setFirstName(e.target.value)} placeholder={t("profile.firstNamePlaceholder")} /></div>
              <div><Label htmlFor="settings-last-name">{t("profile.lastName")}</Label><Input id="settings-last-name" value={lastName} disabled={saving} onChange={(e) => setLastName(e.target.value)} placeholder={t("profile.lastNamePlaceholder")} /></div>
            </div>
            {error && <Alert variant="destructive" role="alert">{error}</Alert>}
            <div className="settings-actions">
              <Button type="submit" disabled={saving || !firstName.trim() || !lastName.trim()}>{saving && <Loader2 aria-hidden size={14} className="motion-safe:animate-spin" />}{saving ? t("addIncome.saving") : t("profile.save")}</Button>
              <Button variant="ghost" type="button" disabled={saving} onClick={() => setEditing(false)}>{t("common.cancel")}</Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </Section>
  );
}

function SecurityTab() {
  const { t } = useI18n();
  const copy = useCopy();
  const { toast } = useToast();
  const [changingPassword, setChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [saved, setSaved] = useState(false);

  const handleChangePassword = async () => {
    if (changingPassword || !currentPassword || !newPassword || !confirmNewPassword) return;
    setPasswordError(""); setSaved(false);
    if (newPassword !== confirmNewPassword) { setPasswordError(t("auth.passwordMismatch")); return; }
    if (newPassword.length < 8) { setPasswordError(copy("Password must be at least 8 characters.", "رمز عبور باید حداقل ۸ کاراکتر باشد.")); return; }
    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword(""); setNewPassword(""); setConfirmNewPassword("");
      setShowCurrentPassword(false); setShowNewPassword(false); setSaved(true);
      toast(t("auth.changePasswordSuccess"), { variant: "success" });
      toast(t("auth.changePasswordOtherSessions"), { variant: "default" });
    } catch (reason) {
      setPasswordError(reason instanceof ApiError && reason.message
        ? reason.message : copy("Could not change your password.", "تغییر رمز عبور ناموفق بود."));
    } finally { setChangingPassword(false); }
  };

  return (
    <Section title={t("auth.changePassword")} description={t("auth.changePasswordBody")}>
      <form className="settings-form settings-password-form" onSubmit={(event) => { event.preventDefault(); void handleChangePassword(); }}>
        <div>
          <Label htmlFor="settings-current-password">{t("auth.currentPassword")}</Label>
          <div className="settings-password">
            <Input id="settings-current-password" type={showCurrentPassword ? "text" : "password"} autoComplete="current-password"
              value={currentPassword} disabled={changingPassword} onChange={(e) => { setCurrentPassword(e.target.value); setSaved(false); }} />
            <button type="button" aria-label={showCurrentPassword ? copy("Hide current password", "پنهان کردن رمز فعلی") : copy("Show current password", "نمایش رمز فعلی")}
              aria-pressed={showCurrentPassword} onClick={() => setShowCurrentPassword((value) => !value)}>
              {showCurrentPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
        </div>
        <div>
          <Label htmlFor="settings-new-password">{t("auth.newPassword")}</Label>
          <div className="settings-password">
            <Input id="settings-new-password" type={showNewPassword ? "text" : "password"} autoComplete="new-password"
              value={newPassword} disabled={changingPassword} onChange={(e) => { setNewPassword(e.target.value); setSaved(false); }} />
            <button type="button" aria-label={showNewPassword ? copy("Hide new password", "پنهان کردن رمز جدید") : copy("Show new password", "نمایش رمز جدید")}
              aria-pressed={showNewPassword} onClick={() => setShowNewPassword((value) => !value)}>
              {showNewPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
          <p className="settings-helper">{copy("Use at least 8 characters.", "از حداقل ۸ کاراکتر استفاده کنید.")}</p>
        </div>
        <div>
          <Label htmlFor="settings-confirm-password">{t("auth.confirmPassword")}</Label>
          <Input id="settings-confirm-password" type={showNewPassword ? "text" : "password"} autoComplete="new-password"
            value={confirmNewPassword} disabled={changingPassword} onChange={(e) => { setConfirmNewPassword(e.target.value); setSaved(false); }} />
        </div>
        {passwordError && <Alert role="alert" variant="destructive">{passwordError}</Alert>}
        {saved && <p className="settings-success" role="status"><Check aria-hidden size={16} />{t("auth.changePasswordSuccess")}</p>}
        <div className="settings-actions">
          <Button type="submit" disabled={changingPassword || !currentPassword || !newPassword || !confirmNewPassword}>
            {changingPassword && <Loader2 aria-hidden size={14} className="motion-safe:animate-spin" />}
            {changingPassword ? t("addIncome.saving") : t("auth.changePasswordAction")}
          </Button>
        </div>
      </form>
    </Section>
  );
}

function BusinessTab() {
  const { t, locale } = useI18n();
  const copy = useCopy();
  const { business, businesses, addBusiness, removeBusiness } = useBusiness();
  const { switchBusiness } = useAuth();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCurrency, setNewCurrency] = useState<BackendCurrency>(defaultCurrencyFor(locale));
  const [creating, setCreating] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [businessError, setBusinessError] = useState("");
  const [switchError, setSwitchError] = useState("");
  const currentMeta = CURRENCY_META[business.currency];
  const pendingBusiness = businesses.find((item) => item.id === pendingDeleteId);
  const pending = creating || deleting || Boolean(switchingId);

  const handleCreate = async () => {
    if (!newName.trim() || creating) return;
    setCreating(true); setBusinessError("");
    try {
      await addBusiness(newName.trim(), newCurrency);
      setCreateOpen(false);
      toast(copy("Business created.", "کسب‌وکار ایجاد شد."), { variant: "success" });
    } catch {
      setBusinessError(copy("Could not create business. Please try again.", "ایجاد کسب‌وکار ناموفق بود. دوباره تلاش کنید."));
    } finally { setCreating(false); }
  };
  const handleDelete = async () => {
    if (!pendingDeleteId || deleting) return;
    setDeleting(true); setBusinessError("");
    try {
      await removeBusiness(pendingDeleteId);
      setPendingDeleteId(null);
      toast(copy("Business removed.", "کسب‌وکار حذف شد."), { variant: "success" });
    } catch {
      setBusinessError(copy("Could not remove business. Please try again.", "حذف کسب‌وکار ناموفق بود. دوباره تلاش کنید."));
    } finally { setDeleting(false); }
  };
  const handleSwitch = async (id: string) => {
    if (pending || id === business.id) return;
    setSwitchingId(id); setSwitchError("");
    try { await switchBusiness(id); }
    catch { setSwitchError(copy("Could not switch businesses. Please try again.", "تغییر کسب‌وکار ناموفق بود. دوباره تلاش کنید.")); }
    finally { setSwitchingId(null); }
  };
  const beginCreate = () => {
    setBusinessError(""); setNewName(""); setNewCurrency(defaultCurrencyFor(locale)); setCreateOpen(true);
  };

  return (
    <>
      <Section title={t("settings.baseCurrency")} description={t("settings.currencyLockedBody")}>
        <div className="settings-currency">
          <span className="settings-flag" aria-hidden>{currentMeta.flag}</span>
          <div><strong>{locale === "fa" ? currentMeta.nameFa : currentMeta.name} <bdi>({business.currency})</bdi></strong><p>{business.name}</p></div>
          <span className="settings-lock"><Lock size={14} aria-hidden />{t("settings.currencyLocked")}</span>
        </div>
      </Section>
      <Section title={copy("Your workspaces", "فضاهای کاری شما")} description={copy("Switch businesses or create a separate workspace with its own currency.", "بین کسب‌وکارها جابه‌جا شوید یا فضای کاری مستقل با ارز خودش ایجاد کنید.")}>
        <div className="settings-business-list" aria-busy={pending}>
          {businesses.map((item) => {
            const active = item.id === business.id;
            return (
              <div className="settings-business-row" key={item.id}>
                <span className="settings-business-avatar" aria-hidden>{item.name.charAt(0)}</span>
                <div className="settings-business-name"><strong>{item.name}</strong><p><span aria-hidden>{CURRENCY_META[item.currency].flag}</span> <bdi>{item.currency}</bdi></p></div>
                <div className="settings-business-actions">
                  {active ? <span className="settings-active"><Check size={14} aria-hidden />{copy("Active", "فعال")}</span>
                    : <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => void handleSwitch(item.id)}>{switchingId === item.id && <Loader2 aria-hidden size={14} className="motion-safe:animate-spin" />}{t("settings.switchTo", { name: item.name })}</Button>}
                  {businesses.length > 1 && <button type="button" disabled={pending} className="settings-delete" onClick={() => { setBusinessError(""); setPendingDeleteId(item.id); }}
                    aria-label={`${t("settings.removeBusiness")} · ${item.name}`}><Trash2 size={16} aria-hidden /></button>}
                </div>
              </div>
            );
          })}
        </div>
        {switchError && <Alert role="alert" variant="destructive" className="mt-3">{switchError}</Alert>}
        <div className="settings-actions mt-4">
          <Button type="button" variant="outline" disabled={pending} onClick={beginCreate}><Plus size={16} aria-hidden />{t("settings.addBusiness")}</Button>
        </div>
      </Section>
      <Modal open={createOpen} onClose={() => { if (!creating) setCreateOpen(false); }} title={t("settings.createBusinessTitle")}>
        <form className="settings-form" onSubmit={(event) => { event.preventDefault(); void handleCreate(); }}>
          <div><Label htmlFor="settings-business-name">{t("settings.business")}</Label><Input id="settings-business-name" autoFocus value={newName} disabled={creating} onChange={(e) => setNewName(e.target.value)} placeholder={t("settings.businessNamePlaceholder")} /></div>
          <CurrencySelect value={newCurrency} onChange={setNewCurrency} label={t("settings.baseCurrency")} disabled={creating} />
          <CurrencyLockWarning title={t("settings.currencyChooseCarefullyTitle")} body={t("settings.currencyChooseCarefullyBody")} />
          {businessError && <Alert variant="destructive" role="alert">{businessError}</Alert>}
          <div className="settings-actions"><Button type="submit" disabled={creating || !newName.trim()}>{creating && <Loader2 aria-hidden size={14} className="motion-safe:animate-spin" />}{creating ? t("addIncome.saving") : t("settings.createBusinessAction")}</Button><Button type="button" variant="ghost" disabled={creating} onClick={() => setCreateOpen(false)}>{t("common.cancel")}</Button></div>
        </form>
      </Modal>
      <Modal open={!!pendingDeleteId} onClose={() => { if (!deleting) setPendingDeleteId(null); }} title={t("settings.deleteBusinessConfirmTitle")}>
        {pendingBusiness && <p className="mb-3 text-riva-ui font-semibold text-ink">{pendingBusiness.name}</p>}
        <p className="text-riva-ui text-ink">{t("settings.deleteWarningIntro")}</p>
        <ul className="my-3 list-disc space-y-1 ps-5 text-riva-label text-ink-soft">
          {[t("settings.deleteWarningAccounts"), t("settings.deleteWarningTransactions"), t("settings.deleteWarningReports"), t("settings.deleteWarningAiConversations")].map((item) => <li key={item}>{item}</li>)}
        </ul>
        <p className="text-riva-label font-semibold text-rose-700">{t("settings.deleteWarningIrreversible")}</p>
        {businessError && <Alert role="alert" variant="destructive" className="mt-3">{businessError}</Alert>}
        <div className="settings-actions mt-4"><Button type="button" variant="ghost" disabled={deleting} onClick={() => setPendingDeleteId(null)}>{t("common.cancel")}</Button><Button type="button" variant="danger" disabled={deleting} onClick={handleDelete}>{deleting && <Loader2 aria-hidden size={14} className="motion-safe:animate-spin" />}{t("settings.removeBusiness")}</Button></div>
      </Modal>
    </>
  );
}

function SettingsSwitch({ checked, onChange, label, disabled }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="settings-switch"
    >
      <span className="settings-switch-track" aria-hidden="true" />
    </button>
  );
}

function AITab() {
  const { showAccountingTermsByDefault, setShowAccountingTermsByDefault } = usePreferences();
  const { t } = useI18n();
  return (
    <>
      <Section title={t("settings.aiPreferences")}>
        <div className="settings-row">
          <div><strong>{t("settings.showAccountingTerms")}</strong><p>{t("settings.showAccountingTermsBody")}</p></div>
          <SettingsSwitch checked={showAccountingTermsByDefault} onChange={setShowAccountingTermsByDefault} label={t("settings.showAccountingTerms")} />
        </div>
        <div className="settings-row">
          <div><strong>{t("settings.aiSuggestions")}</strong><p>{t("common.comingSoon")}</p></div>
          <SettingsSwitch checked={false} onChange={() => {}} disabled label={t("settings.aiSuggestions")} />
        </div>
      </Section>
      <BusinessContextSection embedded />
    </>
  );
}

function AppearanceTab() {
  const { preference, setPreference } = useTheme();
  const { t } = useI18n();
  const copy = useCopy();
  const options = [
    { id: "light" as const, icon: Sun, label: t("common.light"), desc: copy("Light surfaces", "سطوح روشن") },
    { id: "dark" as const, icon: Moon, label: t("common.dark"), desc: copy("Dimmed surfaces", "سطوح تیره") },
    { id: "system" as const, icon: Monitor, label: t("common.system"), desc: copy("Follow your device", "مطابق دستگاه شما") },
  ];
  return (
    <Section title={t("settings.appearance")} description={copy("Choose the appearance that feels comfortable while working.", "ظاهر مناسب برای کار خود را انتخاب کنید.")}>
      <div className="settings-theme-options">
        {options.map(({ id, icon: Icon, label, desc }) => (
          <button type="button" key={id} aria-pressed={preference === id} onClick={() => setPreference(id)} className="settings-choice">
            <span className="settings-theme-preview" data-theme-option={id} aria-hidden>
              <span className="settings-theme-window">
                <span className="settings-theme-sidebar" />
                <span className="settings-theme-body"><span /><span /><span /></span>
              </span>
              <Icon size={18} />
            </span>
            <strong>{label}</strong>
            <span>{desc}</span>
            <span className="settings-choice-check" aria-hidden>{preference === id && <Check size={15} />}</span>
          </button>
        ))}
      </div>
    </Section>
  );
}

function LanguageTab() {
  const { t, locale, setLocale } = useI18n();
  const copy = useCopy();
  return (
    <Section title={t("settings.language")} description={copy("Choose the language and reading direction for RIVA.", "زبان و جهت نمایش ریوا را انتخاب کنید.")}>
      <div className="settings-language-options">
        {(Object.keys(localeMeta) as Locale[]).map((id) => (
          <button type="button" key={id} aria-pressed={id === locale} onClick={() => setLocale(id)} className="settings-language">
            <span className="settings-flag" aria-hidden>{localeMeta[id].flag}</span>
            <strong lang={id} dir={id === "fa" ? "rtl" : "ltr"}>{localeMeta[id].nativeLabel}</strong>
            <span className="settings-choice-check" aria-hidden>{id === locale && <Check size={15} />}</span>
          </button>
        ))}
      </div>
    </Section>
  );
}

function DataTab() {
  const { t } = useI18n();
  const copy = useCopy();
  const { business } = useBusiness();
  const { transactions, status, refreshing, usingDemoData, refetch } = useTransactions(business?.id ?? null);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const unavailable = usingDemoData || status === "error" ? copy(
    "Live transactions are unavailable. Export is paused until your business records can be loaded. Import previews remain available.",
    "تراکنش‌های واقعی در دسترس نیستند. خروجی پس از بازیابی داده‌های کسب‌وکار فعال می‌شود. پیش‌نمایش ورود داده‌ها همچنان ممکن است.",
  ) : undefined;
  return (
    <Section title={t("importExport.title")} description={t("settings.dataBody")}>
      <div className="settings-row">
        <div><strong>{business.name}</strong><p>{copy("Active workspace · ", "فضای کاری فعال · ")}<bdi>{business.currency}</bdi></p></div>
        <Button type="button" variant="outline" onClick={() => setImportExportOpen(true)}><HardDrive size={16} aria-hidden />{t("importExport.title")}</Button>
      </div>
      {unavailable && <div className="mt-3"><Alert variant="destructive">{unavailable}</Alert><Button variant="ghost" type="button" onClick={refetch}>{t("common.retry")}</Button></div>}
      <ImportExportModal key={business.id} pending={status === "loading" || refreshing} exportUnavailable={unavailable} open={importExportOpen} onClose={() => setImportExportOpen(false)} transactions={usingDemoData ? [] : transactions} currency={business.currency} />
    </Section>
  );
}

export default function SettingsPage() {
  const { t } = useI18n();
  const copy = useCopy();
  const router = useRouter();
  const { isGuest } = usePreview();
  const { logout } = useAuth();
  const reduced = useReducedMotion();
  const [activeTab, setActiveTab] = useState<TabId>("profile");
  useEffect(() => {
    const readTab = () => setActiveTab(settingsTabFromHash(window.location.hash));
    readTab();
    window.addEventListener("hashchange", readTab);
    return () => window.removeEventListener("hashchange", readTab);
  }, []);

  const groups: Array<{ title: string; items: Array<{ id: TabId; label: string; icon: typeof User; description: string }> }> = [
    { title: copy("Account & workspace", "حساب و فضای کاری"), items: [
      { id: "profile" as const, label: t("settings.profile"), icon: User, description: copy("Your account name and profile.", "نام و مشخصات حساب شما.") },
      { id: "security" as const, label: copy("Security", "امنیت"), icon: Shield, description: copy("Manage your password and account access.", "مدیریت رمز عبور و دسترسی حساب.") },
      { id: "business" as const, label: t("settings.business"), icon: Briefcase, description: copy("Manage your businesses and currencies.", "مدیریت کسب‌وکارها و ارزها.") },
    ] },
    { title: copy("Experience", "تجربه کاربری"), items: [
      { id: "ai" as const, label: t("settings.aiPreferences"), icon: ScanLine, description: copy("Personalize how RIVA AI explains your records.", "شیوه توضیح داده‌ها توسط هوش مصنوعی ریوا.") },
      { id: "appearance" as const, label: t("settings.appearance"), icon: Palette, description: copy("Choose a theme for your workspace.", "انتخاب ظاهر فضای کاری.") },
      { id: "language" as const, label: t("settings.language"), icon: Globe, description: copy("Change the application language.", "تغییر زبان برنامه.") },
    ] },
    { title: copy("Privacy & data", "حریم خصوصی و داده‌ها"), items: [
      { id: "data" as const, label: t("settings.data"), icon: HardDrive, description: copy("Manage your business records and export tools.", "مدیریت داده‌های کسب‌وکار و ابزار خروجی.") },
    ] },
  ];
  const selected = groups.flatMap((group) => group.items).find((item) => item.id === activeTab);
  const tabContent: Record<TabId, React.ReactNode> = {
    profile: <ProfileTab />, security: <SecurityTab />, business: <BusinessTab />, ai: <AITab />,
    appearance: <AppearanceTab />, language: <LanguageTab />, data: <DataTab />,
  };
  const navigate = (id: TabId) => {
    window.location.hash = id;
    setActiveTab(id);
  };
  const signOut = () => { logout(); router.replace("/home"); };
  if (isGuest) {
    return <GuestLockedSectionView eyebrow={t("nav.settings")} title={t("settings.title")}
      description={t("settings.subtitle")} icon={User} reasonKey="preview.signInForSettings" body={t("preview.settingsBody")} />;
  }

  return (
    <div className="mx-auto w-full max-w-content px-4 pb-8 pt-4 sm:px-6 sm:pt-5">
      <WebappHeader title={t("settings.title")} icon={User} />
      <section className="settings-home">
        <div className="settings-intro"><h2>{copy("Make RIVA yours.", "ریوا را مطابق نیاز خود تنظیم کنید.")}</h2><p>{t("settings.subtitle")}</p></div>
        <div className="settings-layout">
          <aside className="settings-directory">
            <nav className="settings-nav" aria-label={t("settings.title")}>
              {groups.map((group) => <div key={group.title} className="settings-nav-group">
                <h3>{group.title}</h3>
                {group.items.map(({ id, label, icon: Icon }) => (
                  <button type="button" key={id} aria-current={activeTab === id ? "page" : undefined} onClick={() => navigate(id)}>
                    <Icon size={18} aria-hidden /><span>{label}</span>
                  </button>
                ))}
              </div>)}
            </nav>
            <div className="settings-mobile-picker">
              <Label htmlFor="settings-category">{copy("Settings category", "بخش تنظیمات")}</Label>
              <select id="settings-category" value={activeTab} onChange={(event) => navigate(settingsTabFromHash(event.target.value))}>
                {groups.map((group) => <optgroup key={group.title} label={group.title}>{group.items.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</optgroup>)}
              </select>
            </div>
          </aside>
          <motion.section key={activeTab} className="settings-panel" aria-labelledby="settings-panel-title"
              initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: motionDuration(DURATION.base, reduced), ease: EASE_REVEAL }}>
            <header>
              <span className="settings-panel-icon" aria-hidden>{selected && <selected.icon size={24} />}</span>
              <div className="settings-panel-title">
                <h2 id="settings-panel-title">{selected?.label}</h2>
                <p>{selected?.description}</p>
              </div>
            </header>
            {tabContent[activeTab]}
          </motion.section>
          <div className="settings-utilities">
              <Link href="/subscriptions">{t("nav.subscriptions")} <ArrowUpRight size={16} aria-hidden /></Link>
              <Link href="/help"><LifeBuoy size={16} aria-hidden />{t("nav.help")}</Link>
              <button className="settings-signout" type="button" onClick={signOut}><LogOut size={16} aria-hidden />{t("settings.logout")}</button>
            </div>
        </div>
      </section>
    </div>
  );
}
