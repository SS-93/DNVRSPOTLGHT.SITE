"use client";

import { useState } from "react";
import { org, type FormType } from "@/config/organization";
import { fieldClassName as inputCls } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import SilkWaves from "@/components/ui/silk-waves";

const LABELS: Record<FormType, string> = {
  sponsor: "Sponsor",
  vendor: "Vendor",
  volunteer: "Volunteer",
  paparazzi: "Paparazzi / Media",
  performer: "Performer",
  contact: "General",
  "artist-fund": "Artist Fund",
};

type Status = "idle" | "submitting" | "success" | "error";

export default function InquiryForm({
  defaultInterest,
  sourcePage,
  interestOptions,
}: {
  defaultInterest?: FormType;
  sourcePage?: string;
  /** Override the interest dropdown's labels (e.g. Contact page's own
   *  wording) while still submitting a valid FormType value. Defaults to
   *  every form this deployment exposes (`org.forms`). */
  interestOptions?: { label: string; value: FormType }[];
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const options = interestOptions ?? org.forms.map((f) => ({ label: LABELS[f], value: f }));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setError("");
    const fd = new FormData(e.currentTarget);
    const body = {
      name: fd.get("name"),
      email: fd.get("email"),
      phone: fd.get("phone"),
      organization: fd.get("organization"),
      interest_type: fd.get("interest_type"),
      message: fd.get("message"),
      consent_to_contact: fd.get("consent") === "on",
      source_page: sourcePage ?? "unknown",
      company_website: fd.get("company_website"),
    };
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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
      <Card className="text-center">
        <h3 className="mb-2 font-heading text-title text-ink">Thank you</h3>
        <p className="text-body text-ink-muted">
          Your information has been received. The {org.name} team will follow up soon.
        </p>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <Card className="relative flex flex-col gap-4 overflow-hidden bg-black/75 backdrop-blur-md">
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-card">
          <SilkWaves opacity={0.45} speed={0.8} scale={2.2} />
        </div>
        <div className="relative z-10 flex flex-col gap-4">
        {/* Honeypot: invisible to people, tempting to bots. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Company website
            <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <input name="name" required placeholder="Full name *" className={inputCls} />
          <input name="email" type="email" required placeholder="Email *" className={inputCls} />
          <input name="phone" placeholder="Phone" className={inputCls} />
          <input name="organization" placeholder="Organization" className={inputCls} />
        </div>

        <select name="interest_type" required defaultValue={defaultInterest ?? ""} className={inputCls}>
          <option value="" disabled>
            Interest type *
          </option>
          {options.map((o) => (
            <option key={o.label} value={o.value} className="bg-black">
              {o.label}
            </option>
          ))}
        </select>

        <textarea name="message" rows={4} placeholder="Tell us a bit more…" className={inputCls} />

        <label className="flex items-start gap-2 text-xs text-ink-faint">
          <input type="checkbox" name="consent" className="mt-0.5 accent-[var(--ds-primary)]" />
          I consent to being contacted by {org.name} about my inquiry.
        </label>

        {status === "error" && <p className="text-xs text-red-400">{error}</p>}

        <Button type="submit" disabled={status === "submitting"} className="w-full sm:w-auto">
          {status === "submitting" ? "Submitting…" : "Submit"}
        </Button>
      </div>
      </Card>
    </form>
  );
}
