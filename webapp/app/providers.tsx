"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { RivaLoadingProvider } from "@/components/ui/RivaLoading";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import { PreferencesProvider } from "@/lib/preferences/PreferencesProvider";
import { installLiquidLens } from "@/lib/motion/liquidLens";
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  signup as signupRequest,
  updateProfile as updateProfileRequest,
  type AuthResponse,
  type CurrentUserResponse,
} from "@/lib/api/auth";
import {
  createBusiness as createBusinessRequest,
  deleteBusiness as deleteBusinessRequest,
  updateBusiness as updateBusinessRequest,
  switchBusiness as switchBusinessRequest,
} from "@/lib/api/businesses";
import {
  getStoredToken,
  setStoredToken,
  clearStoredToken,
  setStoredRefreshToken,
  clearStoredRefreshToken,
  ApiError,
  AUTH_EXPIRED_EVENT,
} from "@/lib/api/client";
import { purgePrivateClientData } from "@/lib/auth/privateData";
import { PreviewProvider } from "@/components/preview/PreviewProvider";
import { ToastProvider } from "@/components/ui/Toast";
import type { Business } from "@/lib/types";
import type { BackendCurrency } from "@/lib/currency";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

/** Why the previous session ended. `expired` triggers reauthentication; a
 *  normal `logout` deliberately returns to the guest experience. */
export type SessionEndedReason = "logout" | "expired" | null;

export interface AuthUserProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
}

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUserProfile | null;
  business: Business | null;
  businesses: Business[];
  /** True once logged in but first/last name haven't been set yet — drives the first-run profile modal. */
  needsProfileSetup: boolean;
  /** Set when the session ended without an explicit user logout. */
  sessionEnded: SessionEndedReason;
  login: (email: string, password: string) => Promise<AuthResponse>;
  signup: (email: string, password: string, businessName: string, baseCurrency: BackendCurrency) => Promise<AuthResponse>;
  logout: () => void;
  updateProfile: (firstName: string, lastName: string) => Promise<void>;
  switchBusiness: (businessId: string) => Promise<void>;
  addBusiness: (name: string, currency: BackendCurrency) => Promise<Business>;
  removeBusiness: (businessId: string) => Promise<void>;
  updateCurrentBusiness: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toBusiness(
  b: { id: string; name: string; base_currency: BackendCurrency },
  currentId?: string
): Business {
  return {
    id: b.id,
    name: b.name,
    currency: b.base_currency,
    isCurrent: currentId ? b.id === currentId : undefined,
  };
}

function toUser(u: { id: string; email: string; first_name: string | null; last_name: string | null }): AuthUserProfile {
  return { id: u.id, email: u.email, firstName: u.first_name, lastName: u.last_name };
}

function applyCurrentUserResponse(response: CurrentUserResponse) {
  const business = toBusiness(response.business, response.business.id);
  const businesses = response.businesses.map((b) => ({
    id: b.id,
    name: b.name,
    currency: b.base_currency,
    isCurrent: b.is_current,
  }));
  return { user: toUser(response), business, businesses };
}

function AuthProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [retry, setRetry] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [sessionEnded, setSessionEnded] = useState<SessionEndedReason>(null);

  /**
   * Tear down every trace of the previous account. Tokens and account-scoped
   * local caches are removed together so a later guest render can never show
   * the previous session's data.
   */
  const clear = useCallback((reason: SessionEndedReason = null) => {
    clearStoredToken();
    clearStoredRefreshToken();
    purgePrivateClientData();
    setUser(null);
    setBusiness(null);
    setBusinesses([]);
    setStatus("unauthenticated");
    setSessionEnded(reason);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setStatus("unauthenticated");
      return;
    }
    let active = true;
    getCurrentUser(token)
      .then((response) => {
        if (!active || !getStoredToken()) return;
        const applied = applyCurrentUserResponse(response);
        setUser(applied.user);
        setBusiness(applied.business);
        setBusinesses(applied.businesses);
        setStatus("authenticated");
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) clear("expired");
        else setUnavailable(true);
      });
    return () => { active = false; };
  }, [clear, retry]);

  // Any request that loses its session mid-use (failed refresh) reports here.
  useEffect(() => {
    const onExpired = () => clear("expired");
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [clear]);

  const applyAuthResponse = useCallback((response: AuthResponse) => {
    setStoredToken(response.access_token);
    setStoredRefreshToken(response.refresh_token);
    setUser(toUser(response.user));
    setBusiness(toBusiness(response.business, response.business.id));
    setBusinesses([toBusiness(response.business, response.business.id)]);
    setStatus("authenticated");
    setSessionEnded(null);
    return response;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      business,
      businesses,
      needsProfileSetup: status === "authenticated" && !!user && (!user.firstName || !user.lastName),
      sessionEnded,
      login: async (email, password) => {
        const response = applyAuthResponse(await loginRequest(email, password));
        // Login returns only the current workspace. Load all memberships as on reload.
        setRetry(n => n + 1);
        return response;
      },
      signup: async (email, password, businessName, baseCurrency) => {
        return applyAuthResponse(await signupRequest(email, password, businessName, baseCurrency));
      },
      logout: () => {
        // Revoke the server-side session (best-effort) before clearing local
        // state — deleting client tokens alone is not a server-side logout.
        void logoutRequest().catch(() => undefined);
        clear("logout");
      },
      updateProfile: async (firstName, lastName) => {
        const response = await updateProfileRequest(firstName, lastName);
        const applied = applyCurrentUserResponse(response);
        setUser(applied.user);
        setBusiness(applied.business);
        setBusinesses(applied.businesses);
      },
      switchBusiness: async (businessId) => {
        const response = await switchBusinessRequest(businessId);
        const applied = applyCurrentUserResponse(response);
        setUser(applied.user);
        setBusiness(applied.business);
        setBusinesses(applied.businesses);
      },
      addBusiness: async (name, currency) => {
        const created = await createBusinessRequest(name, currency);
        setBusiness(created);
        setBusinesses((prev) => [...prev.map((b) => ({ ...b, isCurrent: false })), created]);
        return created;
      },
      removeBusiness: async (businessId) => {
        await deleteBusinessRequest(businessId);
        // Deleting the current business reassigns the active one server-side —
        // re-sync from the server rather than guess at the new state locally.
        const token = getStoredToken();
        if (token) {
          const response = await getCurrentUser(token);
          const applied = applyCurrentUserResponse(response);
          setUser(applied.user);
          setBusiness(applied.business);
          setBusinesses(applied.businesses);
        }
      },
      updateCurrentBusiness: async (name) => {
        if (!business) return;
        const updated = await updateBusinessRequest(business.id, { name });
        setBusiness({ ...updated, isCurrent: true });
        setBusinesses((prev) => prev.map((b) => (b.id === updated.id ? { ...updated, isCurrent: true } : b)));
      },
    }),
    [status, user, business, businesses, sessionEnded, clear, applyAuthResponse]
  );

  if (unavailable) return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6 text-ink">
      <section role="alert" className="space-y-4 rounded-2xl bg-surface p-6 text-center shadow-card">
        <p>{t("common.pageError")}</p>
        <button className="rounded-xl bg-signal-500 px-4 py-3 text-onSignal" onClick={() => {
          setUnavailable(false);
          setRetry(n => n + 1);
        }}>{t("common.retry")}</button>
      </section>
    </main>
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

interface BusinessContextValue {
  business: Business;
  businesses: Business[];
  setBusinessId: (id: string) => void;
  addBusiness: (name: string, currency: BackendCurrency) => Promise<Business>;
  removeBusiness: (businessId: string) => Promise<void>;
  updateCurrentBusiness: (name: string) => Promise<void>;
}

const BusinessContext = createContext<BusinessContextValue | null>(null);

function BusinessProvider({ children }: { children: React.ReactNode }) {
  const { business, businesses, switchBusiness, addBusiness, removeBusiness, updateCurrentBusiness } = useAuth();

  const value = useMemo<BusinessContextValue>(
    () => ({
      business: business as Business,
      businesses,
      setBusinessId: (id: string) => {
        void switchBusiness(id);
      },
      addBusiness,
      removeBusiness,
      updateCurrentBusiness,
    }),
    [business, businesses, switchBusiness, addBusiness, removeBusiness, updateCurrentBusiness]
  );

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error("useBusiness must be used within BusinessProvider");
  return ctx;
}

function PreviewLayer({ children }: { children: React.ReactNode }) {
  const { status, sessionEnded } = useAuth();
  return (
    <PreviewProvider status={status} sessionEnded={sessionEnded}>
      {children}
    </PreviewProvider>
  );
}

function LoadingProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const { status } = useAuth();
  return <RivaLoadingProvider initialized={status !== "loading"} label={t("common.loading")}>{children}</RivaLoadingProvider>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const cleanup = installLiquidLens();
    return cleanup;
  }, []);

  return (
    <ThemeProvider>
      <PreferencesProvider>
        <I18nProvider>
          <AuthProvider>
            <PreviewLayer>
              <BusinessProvider>
                <ToastProvider><LoadingProvider>{children}</LoadingProvider></ToastProvider>
              </BusinessProvider>
            </PreviewLayer>
          </AuthProvider>
        </I18nProvider>
      </PreferencesProvider>
    </ThemeProvider>
  );
}
