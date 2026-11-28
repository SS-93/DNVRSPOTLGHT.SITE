"use client";

import { useState } from "react";
import { fieldClassName } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import { useTurnstile } from "@/lib/client/useTurnstile";
import { cn } from "@/lib/utils";

type Status = "idle" | "submitting" | "success" | "error";

/** Email-only capture for the next run of dates. Deliberately one field — the
 *  ask is small, so the form should look small. */
export default function SubscribeForm({ className }: { className?: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const { ref: turnstileRef, token: turnstileToken, reset: resetTurnstile, error: turnstileError } =
    useTurnstile("subscribe");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setError("");
    const fd = new FormData(e.currentTarget);
    const email = fd.get("email");

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          turnstileToken,
          company_website: fd.get("company_website") || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      resetTurnstile();
    }
  }

  if (status === "success") {
    return (
      <p className={cn("text-body text-ink", className)}>
        You&rsquo;re on the list. We&rsquo;ll email you when the next dates are set.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className={className}>
      {/* Honeypot field for bot protection */}
      <input
        type="text"
        name="company_website"
        tabIndex={-1}
        autoComplete="off"
        className="sr-only"
        aria-hidden="true"
      />
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="subscribe-email" className="sr-only">
          Email address
        </label>
        <input
          id="subscribe-email"
          name="email"
          type="email"
          required
          placeholder="you@email.com"
          className={cn(
            fieldClassName,
            "sm:flex-1 focus:border-[#d8b4fe] focus:ring-1 focus:ring-[#d8b4fe]/50",
          )}
        />
        <Button
          type="submit"
          disabled={status === "submitting"}
          className="group relative overflow-hidden border border-white/25 bg-gradient-to-r from-white/15 via-[#a855f7]/35 to-white/15 backdrop-blur-xl text-white hover:border-white/45 hover:from-white/25 hover:via-[#a855f7]/45 hover:to-white/25 hover:shadow-[0_0_24px_rgba(168,85,247,0.4)] transition-all duration-300"
        >
          {/* Subtle horizontal highlight */}
          <span
            className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            aria-hidden="true"
          />
          <span className="relative z-10">
            {status === "submitting" ? "Adding…" : "Email me"}
          </span>
        </Button>
      </div>
      {/* Turnstile verification widget */}
      <div ref={turnstileRef} className="mt-2 empty:hidden" />
      {(status === "error" || turnstileError) && (
        <p role="alert" className="mt-2 text-caption text-red-400">
          {error || turnstileError}
        </p>
      )}
    </form>
  );
}
