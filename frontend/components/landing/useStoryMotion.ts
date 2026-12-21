import { useSyncExternalStore } from "react";

const preference = "(prefers-reduced-motion: no-preference) and (forced-colors: none)";
function subscribe(change: () => void) {
  const media = matchMedia(preference);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

export function useStoryMotion() {
  return useSyncExternalStore(subscribe, () => matchMedia(preference).matches, () => false);
}
