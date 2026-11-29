"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Cloudflare Turnstile widget hook (client). Pair with server-side
 * `verifyTurnstile()` — the server is the only place a token is trusted.
 *
 * Usage (Frontend):
 *   const ts = useTurnstile("nominate");
 *   <div ref={ts.ref} />                       // widget renders here
 *   submit({ ..., turnstileToken: ts.token }); // then ts.reset() after each submit
 *
 * Without NEXT_PUBLIC_TURNSTILE_SITE_KEY the widget is skipped and `token`
 * stays null. The server allows that in dev and rejects it in production.
 */

type Action = "inquiry" | "subscribe" | "verify-start" | "nominate" | "vote" | "lobby";

interface TurnstileApi {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  reset(id?: string): void;
  remove(id?: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export function useTurnstile(action: Action, opts: { theme?: "dark" | "light" | "auto" } = {}) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const ref = useRef<HTMLDivElement | null>(null);
  const widgetId = useRef<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const theme = opts.theme ?? "dark";

  useEffect(() => {
    if (!siteKey || !ref.current) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !ref.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(ref.current, {
          sitekey: siteKey,
          action,
          theme,
          appearance: "interaction-only",
          callback: (t: string) => setToken(t),
          "expired-callback": () => setToken(null),
          "error-callback": () => setError("Security check failed to load. Please refresh."),
        });
      })
      .catch(() => setError("Security check failed to load. Please refresh."));
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [siteKey, action, theme]);

  /** Tokens are single-use: call after every submission attempt. */
  const reset = useCallback(() => {
    setToken(null);
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, []);

  return { ref, token, error, reset, enabled: Boolean(siteKey) };
}
