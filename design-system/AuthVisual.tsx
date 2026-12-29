/** The official RIVA lockup, rendered inline so the mark stays present through
 * panel and form transitions without an additional image request. */
export function AuthBrandMark() {
  return (
    <svg className="riva-auth-logo" width="152" height="38" viewBox="0 0 587.436 147" fill="currentColor" aria-hidden="true" focusable="false">
      <path fillRule="evenodd" d="M76.176 0 L0 76.172 L70.84 146.999 L98.37 119.471 L53.505 74.608 L96.417 31.698 L143.822 79.102 L104.593 118.332 L133.272 147 L202.819 77.466 L125.35 0 Z M77.561 2.273 L86.915 2.273 L153.753 69.111 L146.103 76.761 L77.561 8.881 Z" />
      <path fillRule="evenodd" d="M230.719 18.85 L270.282 18.85 C282.785 18.85 300.651 18.85 311.601 24.029 C326.403 32.63 329.498 55.103 320.539 68.965 C314.492 78.301 305.738 80.303 295.584 82.469 L330.877 128.15 L315.085 128.15 L280.599 83.868 L244.836 83.868 L244.836 128.15 L230.719 128.15 Z M244.836 31.057 C258.177 31.057 296.943 28.381 306.371 36.563 C310.192 39.883 311.806 44.479 312.01 49.403 C312.286 56.41 310.529 62.366 305.728 67.534 C292.142 75.38 261.476 73.102 244.836 73.204 Z M349.407 18.85 L363.718 18.85 L363.718 128.15 L349.407 128.15 Z M382.013 18.85 L397.335 18.85 L438.726 113.103 L480.117 18.85 L495.44 18.85 L450.678 128.15 L426.775 128.15 Z M518.679 18.85 L544.339 18.85 L587.436 128.15 L573.186 128.15 L559.641 96.586 L501.885 96.586 L489.331 128.15 L474.121 128.15 Z M526.473 32.262 L535.074 32.262 L555.933 86.167 L505.573 86.167 Z" />
    </svg>
  );
}

/** Decorative, illustrative product scenes. Both compositions stay mounted so
 * their individual layers can leave and arrive independently of the form. */
export function AuthVisual({ t }: { t: (key: string) => string }) {
  return (
    <div className="riva-auth-scene" aria-hidden="true">
      <div className="riva-auth-scene-orbit riva-auth-scene-orbit-outer" />
      <div className="riva-auth-scene-orbit riva-auth-scene-orbit-inner" />
      <div className="riva-auth-scene-floor" />
      <div className="riva-auth-composition riva-auth-composition-login">
        <div className="riva-auth-device riva-auth-device-login" />
        <div className="riva-auth-float riva-auth-float-ledger">
          <span>{t("overview.cashFlow")}</span>
          <div className="riva-auth-mini-chart">
            {[33, 48, 39, 67, 55, 85, 72, 96].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
          </div>
        </div>
        <div className="riva-auth-float riva-auth-float-signal">
          <span className="riva-auth-mini-ring" />
          <div><i /><i /></div>
        </div>
      </div>
      <div className="riva-auth-composition riva-auth-composition-signup">
        <div className="riva-auth-device riva-auth-device-signup" />
        <div className="riva-auth-float riva-auth-float-accounts">
          <span>{t("overview.balance")}</span>
          <div className="riva-auth-mini-rows"><i /><i /><i /></div>
        </div>
        <div className="riva-auth-float riva-auth-float-growth">
          <span className="riva-auth-mini-bars"><i /><i /><i /><i /></span>
          <div><i /><i /></div>
        </div>
      </div>
    </div>
  );
}

const particles = Array.from({ length: 38 }, (_, index) => ({
  left: `${(index * 37 + 11) % 100}%`,
  top: `${100 + (index * 7) % 20}%`,
  width: `${1 + (index * 17 % 31) / 10}px`,
  height: `${1 + (index * 17 % 31) / 10}px`,
  animationDelay: `${-(index * 73 % 201) / 10}s`,
  animationDuration: `${14 + (index * 47 % 181) / 10}s`,
}));

export function AuthAtmosphere() {
  return (
    <div className="riva-auth-atmosphere" aria-hidden="true">
      <div className="riva-auth-ambient-light" />
      <div className="riva-auth-ambient-light" />
      <div className="riva-auth-ambient-light" />
      <div className="riva-auth-ambient-grid" />
      {particles.map((style, index) => <i className="riva-auth-particle" key={index} style={style} />)}
    </div>
  );
}

// Aurora's five visual steps are independent of RIVA's password policy.
export function AuthStrength({ password }: { password: string }) {
  const score = [
    password.length >= 6, password.length >= 10,
    /[A-Z]/.test(password) && /[a-z]/.test(password),
    /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const percent = password ? Math.max(1, score) * 20 : 0;
  return (
    <div className="riva-auth-password-meter" aria-hidden="true">
      <i style={{ width: `${percent}%` }} />
    </div>
  );
}
