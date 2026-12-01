"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export interface Preferences {
  /** "Mode Mbah": larger type + slower, explicit language. */
  readonly senior: boolean;
  readonly highContrast: boolean;
  readonly reduceMotion: boolean;
  /** Language for UI chrome labels; content stays Bahasa Indonesia. */
  readonly language: "id" | "jv";
}

interface PreferencesContextValue {
  readonly prefs: Preferences;
  readonly setPref: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  readonly reset: () => void;
  /** False during SSR/first paint — lets UI render skeletons without hydration mismatch. */
  readonly hydrated: boolean;
}

const STORAGE_KEY = "nusaflora.prefs.v1";

const DEFAULTS: Preferences = {
  senior: false,
  highContrast: false,
  reduceMotion: false,
  language: "id",
};

/* ── tiny external store: localStorage ⇄ React ─────────────────────────── */

let cache: Preferences = DEFAULTS;
const listeners = new Set<() => void>();

function readFromStorage(): Preferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    return {
      senior: Boolean(parsed.senior ?? DEFAULTS.senior),
      highContrast: Boolean(parsed.highContrast ?? DEFAULTS.highContrast),
      reduceMotion: Boolean(parsed.reduceMotion ?? DEFAULTS.reduceMotion),
      language: parsed.language === "jv" ? "jv" : "id",
    };
  } catch {
    return DEFAULTS;
  }
}

function applyDocumentAttributes(prefs: Preferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.senior = String(prefs.senior);
  root.dataset.contrast = prefs.highContrast ? "high" : "normal";
  root.dataset.motion = prefs.reduceMotion ? "reduced" : "auto";
  root.lang = prefs.language === "jv" ? "jv" : "id";
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function writePrefs(next: Preferences) {
  cache = next;
  applyDocumentAttributes(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked — preferences still apply for the session */
  }
  emit();
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  // useSyncExternalStore keeps SSR output at DEFAULTS and re-syncs on hydrate,
  // which avoids setState-inside-effect cascades.
  const prefs = useSyncExternalStore(
    subscribe,
    () => cache,
    () => DEFAULTS,
  );
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    // One-time reconciliation after hydration with the persisted value.
    const stored = readFromStorage();
    if (JSON.stringify(stored) !== JSON.stringify(cache)) {
      cache = stored;
      emit();
    }
    applyDocumentAttributes(cache);
  }, []);

  const setPref = useCallback<PreferencesContextValue["setPref"]>((key, value) => {
    writePrefs({ ...cache, [key]: value });
  }, []);

  const reset = useCallback(() => writePrefs(DEFAULTS), []);

  const value = useMemo(
    () => ({ prefs, setPref, reset, hydrated }),
    [prefs, setPref, reset, hydrated],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used inside PreferencesProvider");
  return ctx;
}
