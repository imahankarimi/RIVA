"use client";

import { FormEvent, type ReactNode, type PointerEvent, useCallback, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, CheckCircle2, ChevronDown, Eye, EyeOff, Info, Loader2, LockKeyhole, Mail, Wallet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { ApiError } from "@/lib/api/client";
import { requestPasswordReset } from "@/lib/api/auth";
import { useAuth } from "@/app/providers";
import { CURRENCY_META, SUPPORTED_CURRENCIES, defaultCurrencyFor, type BackendCurrency } from "@/lib/currency";
import { AuthAtmosphere, AuthBrandMark, AuthStrength, AuthVisual } from "../../../design-system/AuthVisual";
import "../../../design-system/auth.css";
import "../../../design-system/auth-experience.css";
import { clearPreviewReturnTo, isSafeInternalPath, readPreviewReturnTo } from "@/lib/preview/intent";

export type AuthMode = "login" | "signup" | "forgot";

export function authMode(value?: string): AuthMode {
  return value === "signup" || value === "forgot" ? value : "login";
}

function PasswordField({ id, label, value, onChange, newPassword, visibleLabel, hiddenLabel, invalid, description, onBlur, labelAction }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  newPassword: boolean;
  visibleLabel: string;
  hiddenLabel: string;
  invalid?: boolean;
  description?: string;
  onBlur?: () => void;
  labelAction?: ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="riva-auth-field">
      <div className="riva-auth-field-heading">
        <label htmlFor={id}>{label}</label>
        {labelAction}
      </div>
      <div className="riva-auth-control riva-auth-password">
        <LockKeyhole className="riva-auth-input-icon" size={17} aria-hidden="true" />
        <input id={id} type={visible ? "text" : "password"} value={value}
          onChange={(event) => onChange(event.target.value)} onBlur={onBlur}
          autoComplete={newPassword ? "new-password" : "current-password"}
          required minLength={newPassword ? 8 : 1} maxLength={128}
          placeholder="••••••••" aria-invalid={invalid || undefined} aria-describedby={description} />
        <button type="button" className="riva-auth-eye" onClick={() => setVisible((current) => !current)}
          aria-label={visible ? hiddenLabel : visibleLabel} aria-pressed={visible}>
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

interface AuthScreenProps {
  embedded?: boolean;
  initialMode?: AuthMode;
  contextNote?: string;
  returnTo?: string;
  onSuccess?: () => void;
}

export function AuthScreen({ embedded = false, initialMode = "login", contextNote, returnTo, onSuccess }: AuthScreenProps = {}) {
  const { t, locale } = useI18n();
  const { login, signup } = useAuth();
  const router = useRouter();
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [baseCurrency, setBaseCurrency] = useState<BackendCurrency>(defaultCurrencyFor(locale));
  const currencyChosen = useRef(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const pending = useRef(false);
  const [forgotSent, setForgotSent] = useState(false);
  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";
  const mismatch = isSignup && confirmTouched && confirmPassword !== password;
  const passwordHint = `${id}-password-hint`;
  const confirmationHint = `${id}-confirmation-hint`;

  useEffect(() => {
    if (!currencyChosen.current) setBaseCurrency(defaultCurrencyFor(locale));
  }, [locale]);

  const replaceMode = useCallback((next: AuthMode) => {
    setMode(next);
    setError("");
    setPassword("");
    setConfirmPassword("");
    setConfirmTouched(false);
    setForgotSent(false);
  }, []);

  useEffect(() => {
    if (embedded) return;
    const onPopState = () => {
      if (window.location.pathname === "/login") {
        replaceMode(authMode(new URLSearchParams(window.location.search).get("mode") ?? undefined));
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [embedded, replaceMode]);

  const changeMode = (next: AuthMode) => {
    if (pending.current || next === mode) return;
    if (!embedded && window.location.pathname === "/login") {
      const url = new URL(window.location.href);
      if (next === "login") url.searchParams.delete("mode");
      else url.searchParams.set("mode", next);
      window.history.pushState(null, "", url);
    }
    const update = () => {
      flushSync(() => replaceMode(next));
      heading.current?.focus({ preventScroll: true });
      if (!embedded && window.matchMedia("(max-width: 860px)").matches) window.scrollTo({ top: 0, behavior: "instant" });
    };
    // Capture only the outgoing form. The keyed replacement remains live.
    const outgoing = heading.current?.closest<HTMLElement>(".riva-auth-center");
    if (!embedded && outgoing && (isSignup || next === "signup") &&
        typeof document.startViewTransition === "function" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      outgoing.style.viewTransitionName = isSignup ? "riva-register" : "riva-login";
      document.startViewTransition(update);
    } else {
      update();
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current) return;
    setError("");
    if (isSignup && password !== confirmPassword) {
      setConfirmTouched(true);
      return;
    }
    pending.current = true;
    setLoading(true);
    try {
      if (isForgot) {
        await requestPasswordReset(email);
        setForgotSent(true);
      } else {
        if (isSignup) await signup(email, password, businessName, baseCurrency);
        else await login(email, password);
        if (onSuccess) onSuccess();
        else {
          const destination = returnTo ?? readPreviewReturnTo() ?? "/home";
          clearPreviewReturnTo();
          router.replace(isSafeInternalPath(destination) ? destination : "/home");
        }
      }
    } catch (reason) {
      if (reason instanceof ApiError) setError(reason.message);
      else if (reason instanceof TypeError && reason.message.includes("fetch")) setError(t("auth.networkError"));
      else setError(reason instanceof Error ? reason.message : t("auth.unknownError"));
    } finally {
      pending.current = false;
      setLoading(false);
    }
  };

  const moveLight = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    event.currentTarget.style.setProperty("--glow-x", `${x * 100}%`);
    event.currentTarget.style.setProperty("--glow-y", `${y * 100}%`);
    event.currentTarget.style.setProperty("--auth-pointer-x", `${(x - .5) * 32}px`);
    event.currentTarget.style.setProperty("--auth-pointer-y", `${(y - .5) * 24}px`);
  };

  const resetLight = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.removeProperty("--glow-x");
    event.currentTarget.style.removeProperty("--glow-y");
    event.currentTarget.style.setProperty("--auth-pointer-x", "0px");
    event.currentTarget.style.setProperty("--auth-pointer-y", "0px");
  };

  const title = isForgot ? t("auth.forgotTitle") : embedded ? t(isSignup ? "auth.signup" : "auth.login") : t(isSignup ? "auth.registerShort" : "auth.loginShort");
  const action = isForgot ? t("auth.forgotAction") : embedded ? t(isSignup ? "auth.signupAction" : "auth.loginAction") : title;

  return (
    <div className={embedded ? "riva-auth riva-auth-embedded" : "riva-auth"} data-mode={mode} role={embedded ? undefined : "main"}>
      {!embedded && <AuthAtmosphere />}
      <div className="riva-auth-frame" onPointerMove={embedded ? undefined : moveLight} onPointerLeave={embedded ? undefined : resetLight}>
        {!embedded && <section className="riva-auth-gallery" aria-label="RIVA">
          <div className="riva-auth-art">
            <AuthVisual t={t} />
          </div>
          <div className="riva-auth-gallery-copy">
            <div className="riva-auth-scene-copy riva-auth-scene-copy-login" aria-hidden={isSignup}>
              <p className="riva-auth-gallery-title">{t("auth.signatureTitle")}</p>
              <p className="riva-auth-gallery-caption">{t("auth.signatureCaption")}</p>
            </div>
            <div className="riva-auth-scene-copy riva-auth-scene-copy-signup" aria-hidden={!isSignup}>
              <p className="riva-auth-gallery-title">{t("auth.signatureSignupTitle")}</p>
              <p className="riva-auth-gallery-caption">{t("auth.signatureSignupCaption")}</p>
            </div>
          </div>
        </section>}

        <section className="riva-auth-content" aria-labelledby={`${id}-heading`}>
          {embedded && <Image className="riva-auth-embedded-brand" src="/brand/riva-logo-dark.svg" alt="RIVA" width={108} height={27} />}
          {!embedded && (
            <div className="riva-auth-masthead">
              <Link href="/" className="riva-auth-brand" aria-label="RIVA">
                <AuthBrandMark />
              </Link>
            </div>
          )}
          <div className="riva-auth-center" key={embedded ? "sheet" : mode}>
            <div className="riva-auth-form-shell">
              {embedded && !isForgot && (
                <div className="riva-auth-switcher" role="group" aria-label={t("auth.accessMode")} data-selection={mode}>
                  <button type="button" onClick={() => changeMode("login")} disabled={loading} aria-pressed={!isSignup}>
                    {t("auth.login")}
                  </button>
                  <button type="button" onClick={() => changeMode("signup")} disabled={loading} aria-pressed={isSignup}>
                    {t("auth.signup")}
                  </button>
                </div>
              )}
              <header className="riva-auth-heading">
                <h1 id={`${id}-heading`} ref={heading} tabIndex={-1}><span key={mode}>{title}</span></h1>
                {contextNote && <p className="riva-auth-context">{contextNote}</p>}
                <p key={mode}>{isForgot ? t("auth.forgotBody") : isSignup ? t("auth.workspaceIntro") : t("auth.loginIntro")}</p>
              </header>

              <div className="riva-auth-state" key={`${mode}-${forgotSent}`}>
                {isForgot && forgotSent ? (
                  <div className="riva-auth-recovery" role="status">
                    <CheckCircle2 size={26} />
                    <p>{t("auth.forgotSentGeneric")}</p>
                    <button type="button" className="riva-auth-submit" onClick={() => changeMode("login")}>{t("auth.backToLogin")}</button>
                  </div>
                ) : (
                  <form onSubmit={submit} aria-busy={loading}>
                    <fieldset disabled={loading} className="riva-auth-fields">
                      <div className="riva-auth-field">
                        <label htmlFor={`${id}-email`}>{t("auth.email")}</label>
                        <div className="riva-auth-control">
                          <Mail className="riva-auth-input-icon" size={17} aria-hidden="true" />
                          <input id={`${id}-email`} name="email" type="email" autoComplete="email" required dir="ltr"
                            value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t("auth.emailPlaceholder")} />
                        </div>
                      </div>
                      {isSignup && (
                        <>
                          <div className="riva-auth-field">
                            <label htmlFor={`${id}-business`}>{t("auth.businessName")}</label>
                            <div className="riva-auth-control">
                              <Building2 className="riva-auth-input-icon" size={17} aria-hidden="true" />
                              <input id={`${id}-business`} name="business" autoComplete="organization" required minLength={1} maxLength={255}
                                value={businessName} onChange={(event) => setBusinessName(event.target.value)} placeholder={t("auth.businessNamePlaceholder")} />
                            </div>
                          </div>
                          <div className="riva-auth-field">
                            <label htmlFor={`${id}-currency`}>{t("settings.baseCurrency")}</label>
                            <div className="riva-auth-control riva-auth-select">
                              <Wallet className="riva-auth-input-icon" size={17} aria-hidden="true" />
                              <select id={`${id}-currency`} name="currency" value={baseCurrency} aria-describedby={`${id}-currency-hint`}
                                onChange={(event) => { currencyChosen.current = true; setBaseCurrency(event.target.value as BackendCurrency); }}>
                                {SUPPORTED_CURRENCIES.map((currency) => (
                                  <option key={currency} value={currency}>{locale === "fa" ? CURRENCY_META[currency].nameFa : CURRENCY_META[currency].name} ({currency})</option>
                                ))}
                              </select>
                              <ChevronDown className="riva-auth-select-chevron" size={18} aria-hidden="true" />
                            </div>
                            <p className="riva-auth-hint" id={`${id}-currency-hint`}><Info size={14} />{t("settings.currencyChooseCarefullyBody")}</p>
                          </div>
                        </>
                      )}
                      {!isForgot && (
                        <>
                          <PasswordField id={`${id}-password`} label={t("auth.password")} value={password} onChange={setPassword}
                            newPassword={isSignup} visibleLabel={t("auth.revealPassword")} hiddenLabel={t("auth.concealPassword")}
                            description={isSignup ? passwordHint : undefined}
                            labelAction={embedded && !isSignup && <button className="riva-auth-forgot" type="button" onClick={() => changeMode("forgot")} disabled={loading}>{t("auth.forgotPassword")}</button>} />
                          {!embedded && !isSignup && <div className="riva-auth-aux"><button className="riva-auth-forgot" type="button" onClick={() => changeMode("forgot")} disabled={loading}>{t("auth.forgotPassword")}</button></div>}
                          {isSignup && (
                            <>
                              <div className="riva-auth-password-policy">
                                <AuthStrength password={password} />
                                <p className="riva-auth-hint riva-auth-password-hint" id={passwordHint}>{t("auth.signupPasswordHint")}</p>
                              </div>
                              <PasswordField id={`${id}-confirm`} label={t("auth.confirmPassword")} value={confirmPassword} onChange={setConfirmPassword}
                                newPassword visibleLabel={t("auth.revealPassword")} hiddenLabel={t("auth.concealPassword")}
                                invalid={mismatch} description={mismatch ? confirmationHint : undefined} onBlur={() => setConfirmTouched(true)} />
                              {mismatch && <p className="riva-auth-field-error" id={confirmationHint} role="alert">{t("auth.passwordMismatch")}</p>}
                            </>
                          )}
                        </>
                      )}
                    </fieldset>
                    {error && <div className="riva-auth-error" role="alert"><Info size={18} /><span>{error}</span></div>}
                    <button type="submit" className="riva-auth-submit" disabled={loading}>
                      <span>{loading ? t("auth.connecting") : action}</span>
                      {loading ? <Loader2 className="riva-auth-spinner" size={19} aria-hidden="true" /> : <ArrowRight size={19} className="flip-rtl" aria-hidden="true" />}
                    </button>
                    {isForgot && (
                      <button className="riva-auth-back" type="button" disabled={loading} onClick={() => changeMode("login")}>{t("auth.backToLogin")}</button>
                    )}
                  </form>
                )}
              </div>
              {!embedded && !isForgot && (
                <div className="riva-auth-mode-link" key={`switch-${mode}`}>
                  <span>{t(isSignup ? "auth.hasAccount" : "auth.noAccount")}</span>
                  <button type="button" disabled={loading} onClick={() => changeMode(isSignup ? "login" : "signup")}>
                    {t(isSignup ? "auth.signInShort" : "auth.signupShort")}
                  </button>
                </div>
              )}
            </div>
          </div>

        </section>
      </div>
    </div>
  );
}
