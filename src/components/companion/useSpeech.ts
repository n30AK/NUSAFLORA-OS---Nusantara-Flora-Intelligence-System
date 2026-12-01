"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Browser speech capability, read without a setState-in-effect.
 *
 * `useSyncExternalStore` is the sanctioned way to read a browser-only fact:
 * the server snapshot is `false`, so hydration is stable, and no cascading
 * render is triggered. An effect that calls setState(true) is exactly the
 * pattern React 19's lint rule forbids.
 */
const subscribe = () => () => {};

function getSnapshot(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useSpeechSupport(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Speak Indonesian text, or stop if already speaking that same text. */
export function useSpeech() {
  const supported = useSpeechSupport();

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        onEnd?.();
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "id-ID";
      u.rate = 0.95;
      u.onend = () => onEnd?.();
      u.onerror = () => onEnd?.();
      window.speechSynthesis.speak(u);
    },
    [],
  );

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  return { supported, speak, stop };
}
