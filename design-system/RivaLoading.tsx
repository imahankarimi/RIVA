// Exact even-odd geometry from public/brand/riva-mark.svg.
const symbol = "M76.176 0 L0 76.172 L70.84 146.999 L98.37 119.471 L53.505 74.608 L96.417 31.698 L143.822 79.102 L104.593 118.332 L133.272 147 L202.819 77.466 L125.35 0 Z M77.561 2.273 L86.915 2.273 L153.753 69.111 L146.103 76.761 L77.561 8.881 Z";
const [outline, inset] = symbol.split(/ (?=M)/);

function LightTrace({ contour }: { contour: string }) {
  return (
    <g className="riva-loader-trace">
      <path d={contour} pathLength={1} className="riva-loader-line" />
      <path d={contour} pathLength={1} className="riva-loader-tail" />
      <path d={contour} pathLength={1} className="riva-loader-tip" />
    </g>
  );
}

export function RivaLogoLoader({ onDrawn }: { onDrawn?: () => void } = {}) {
  // The final fill finishes at the same time as the last trace fades out.
  // Also recognize an already-finished SSR animation on hydration.
  function checkDrawn(path: SVGPathElement | null) {
    if (path && path.getBoundingClientRect().width > 0 &&
        getComputedStyle(path).opacity === "1" &&
        path.getAnimations().every((animation) => animation.playState === "finished")) onDrawn?.();
  }

  return (
    <svg
      className="riva-loader-logo"
      viewBox="0 0 202.819 147"
      width="202.819"
      height="147"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className="riva-loader-fill"
        d={symbol}
        fillRule="evenodd"
        ref={checkDrawn}
        onAnimationEnd={(event) => {
          if (event.animationName === "riva-loader-fill") onDrawn?.();
        }}
      />
      <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
        <LightTrace contour={outline!} />
        <LightTrace contour={inset!} />
        <g className="riva-loader-sweep">
          <path d={outline} pathLength={1} strokeDasharray=".22 .78" />
          <path d={outline} pathLength={1} strokeDasharray=".075 .925" />
          <path d={inset} pathLength={1} strokeDasharray=".32 .68" />
        </g>
      </g>
      <path className="riva-loader-settled" d={symbol} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

export function RivaLoadingScreen({
  label,
  exiting = false,
  onExit,
  onDrawn,
}: {
  label: string;
  exiting?: boolean;
  onExit?: () => void;
  onDrawn?: () => void;
}) {
  return (
    <div
      className="riva-loader-screen"
      data-exiting={exiting || undefined}
      role={exiting ? undefined : "status"}
      aria-label={exiting ? undefined : label}
      aria-hidden={exiting || undefined}
      onAnimationEnd={(event) => {
        if (exiting && event.target === event.currentTarget &&
            event.animationName === "riva-loader-exit") onExit?.();
      }}
    >
      <RivaLogoLoader onDrawn={onDrawn} />
    </div>
  );
}


// Only landing-page CTA activations issue this fragment. It travels across
// origins without reaching the server, prefetch requests or copied link URLs.
export function enterRiva(event: React.MouseEvent<HTMLElement>) {
  if (event.defaultPrevented || event.button > 1 || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(link instanceof HTMLAnchorElement)) return;
  const destination = new URL(link.href);
  const login = destination.origin === location.origin && destination.pathname === "/login";
  if (!login && !link.hasAttribute("data-riva-web-entry")) return;

  event.preventDefault();
  const nonce = crypto.getRandomValues(new Uint32Array(4)).join("-");
  destination.hash = "riva-entry=" + nonce + ":" + destination.hash.slice(1);
  if (event.button === 1 || event.metaKey || event.ctrlKey || event.shiftKey || link.target === "_blank") {
    window.open(destination.href, "_blank", "noopener");
  } else {
    location.assign(destination.href);
  }
}

// Consume before first paint. Reloads and history traversal cannot start a
// session, even if a browser restores the original navigation URL.
export const RIVA_LOADING_BOOTSTRAP_SCRIPT = `(() => {
  const match = /^#riva-entry=([0-9]+(?:-[0-9]+){3}):(.*)$/.exec(location.hash);
  if (!match) return;
  history.replaceState(history.state, "", location.pathname + location.search + (match[2] ? "#" + match[2] : ""));
  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation && navigation.type !== "navigate") return;
  const key = "riva.lastEntry";
  try {
    if (sessionStorage.getItem(key) === match[1]) return;
    sessionStorage.setItem(key, match[1]);
  } catch { /* The fragment has already been consumed. */ }
  document.documentElement.setAttribute("data-riva-entry", "");
})();`;

// Use the consuming application's React instance; both Next apps maintain
// their own React installation while sharing the same loading lifecycle.
interface ReactLoadingRuntime {
  createContext<T>(value: T): React.Context<T>;
  useContext<T>(context: React.Context<T>): T;
  useState<S>(initial: S | (() => S)): [S, React.Dispatch<React.SetStateAction<S>>];
  useCallback<T extends (...args: never[]) => unknown>(callback: T, deps: React.DependencyList): T;
  useLayoutEffect(effect: React.EffectCallback, deps?: React.DependencyList): void;
}

export function createRivaLoadingLifecycle(react: ReactLoadingRuntime) {
  const { createContext, useCallback, useContext, useLayoutEffect, useState } = react;

  const RoutePending = createContext<() => () => void>(() => () => {});

  function RivaLoadingProvider({ label, initialized, children }: {
    label: string;
    initialized: boolean;
    children: React.ReactNode;
  }) {
    const [active, setActive] = useState<boolean | null>(null);
    const [loaded, setLoaded] = useState(false);
    const [pending, setPending] = useState(0);
    const [drawn, setDrawn] = useState(false);

    // Suspense can hold an entry open, but can never start one.
    const begin = useCallback(() => {
      setPending((count) => count + 1);
      return () => setPending((count) => count - 1);
    }, []);

    useLayoutEffect(() => {
      const root = document.documentElement;
      if (!root.hasAttribute("data-riva-entry")) {
        setActive(false);
        return;
      }
      setActive(true);
      const ready = () => setLoaded(true);
      if (document.readyState === "complete") ready();
      else window.addEventListener("load", ready, { once: true });
      return () => window.removeEventListener("load", ready);
    }, []);

    useLayoutEffect(() => {
      if (!active) return;
      const dismiss = () => {
        document.documentElement.removeAttribute("data-riva-entry");
        setActive(false);
      };
      window.addEventListener("pagehide", dismiss);
      return () => window.removeEventListener("pagehide", dismiss);
    }, [active]);

    const exiting = active === true && drawn && initialized && loaded && pending === 0;
    return (
      <RoutePending.Provider value={begin}>
        <div className="riva-global-content" data-exiting={exiting || undefined}>{children}</div>
        {active !== false && <RivaLoadingScreen
          label={label}
          exiting={exiting}
          onDrawn={() => setDrawn(true)}
          onExit={() => {
            document.documentElement.removeAttribute("data-riva-entry");
            setActive(false);
          }}
        />}
      </RoutePending.Provider>
    );
  }

  function RivaLoadingPending() {
    const begin = useContext(RoutePending);
    useLayoutEffect(begin, [begin]);
    return null;
  }

  return { RivaLoadingProvider, RivaLoadingPending };
}
