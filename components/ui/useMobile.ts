"use client";

import { useSyncExternalStore } from "react";

const mobileQuery = "(width < 48rem)";
function subscribeWidth(listener: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

export function useMobile() {
  return useSyncExternalStore(subscribeWidth,
    () => window.matchMedia(mobileQuery).matches, () => false);
}
