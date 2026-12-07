"use client";

import { useState } from "react";
import { fieldClassName } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

type Status = "idle" | "submitting" | "success" | "error";

export interface SubscribeFormProps {
  className?: string;
  sourcePage?: string;
  topic?: "newsletter_signup" | "hall_of_fame_notify";
  buttonLabel?: string;
  placeholder?: string;
  successMessage?: string;
}

/** Email capture for announcements & launch notifications. */
export default function SubscribeForm({
  className,
  sourcePage = "/",
  topic = "newsletter_signup",
  buttonLabel = "Email me",
  placeholder = "you@email.com",
  successMessage = "You’re on the list! We’ll notify you as soon as it goes live.",
}: SubscribeFormProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setError("");
    const fd = new FormData(e.currentTarget);
    const email = fd.get("email");
    const company_website = fd.get("company_website");

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          company_website,
          source_page: sourcePage,
          topic,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  if (status === "success") {
    return (
      <p
        className={cn(
          "rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-4 py-3 text-sm font-medium text-emerald-200",
          className,
        )}
      >
        {successMessage}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className={cn("relative", className)}>
      <div className="flex flex-col gap-3 sm:flex-row">
        {/* Honeypot: invisible to people, tempting to bots. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Company website
            <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <label htmlFor={`subscribe-email-${topic}`} className="sr-only">
          Email address
        </label>
        <input
          id={`subscribe-email-${topic}`}
          name="email"
          type="email"
          required
          placeholder={placeholder}
          className={cn(
            fieldClassName,
            "sm:flex-1 focus:border-[#d8b4fe] focus:ring-1 focus:ring-[#d8b4fe]/50",
          )}
        />
        <Button
          type="submit"
          disabled={status === "submitting"}
          className="group relative shrink-0 overflow-hidden border border-white/25 bg-gradient-to-r from-white/15 via-[#a855f7]/35 to-white/15 text-white backdrop-blur-xl transition-all duration-300 hover:border-white/45 hover:from-white/25 hover:via-[#a855f7]/45 hover:to-white/25 hover:shadow-[0_0_24px_rgba(168,85,247,0.4)]"
        >
          <span
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-1000 group-hover:translate-x-full"
            aria-hidden="true"
          />
          <span className="relative z-10">
            {status === "submitting" ? "Saving…" : buttonLabel}
          </span>
        </Button>
      </div>
      {status === "error" && (
        <p role="alert" className="mt-2 text-caption text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
