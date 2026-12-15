"use client";

import { useEffect, useEffectEvent } from "react";

// Higher layers (e.g. a discard confirmation above a scan) consume Back first.
const layers: { priority: number; close: () => void }[] = [];

function handleBack(event: Event) {
  const top = layers.at(-1);
  if (!top) return;
  event.preventDefault();
  top.close();
}

export function useAndroidBack(open: boolean, onBack?: () => void, priority = 0) {
  const close = useEffectEvent(() => onBack?.());
  useEffect(() => {
    if (!open) return;
    const layer = { priority, close: () => close() };
    layers.push(layer);
    layers.sort((a, b) => a.priority - b.priority);
    window.addEventListener("mentor:back", handleBack);
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      if (!layers.length) window.removeEventListener("mentor:back", handleBack);
    };
  }, [open, priority]);
}
