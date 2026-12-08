"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import ReceiptPrinter, { type ReceiptLine } from "@/components/ui/receipt-printer";
import { emailReceiptAction } from "@/lib/actions/receipt";

export interface LedgerTransaction {
  id: string;
  type: "nomination" | "suggestion" | "vote";
  title: string;
  details: string;
  timestamp: string;
  categoryCount?: number;
  maxCategories?: number;
}

interface DenverSpotlightReceiptProps {
  currentTransaction: LedgerTransaction;
  recipientEmail?: string;
  token?: string;
  className?: string;
}

const STORAGE_KEY = "ds_awards_session_ledger";

export default function DenverSpotlightReceipt({
  currentTransaction,
  recipientEmail = "",
  token,
  className = "",
}: DenverSpotlightReceiptProps) {
  const [ledger] = useState<LedgerTransaction[]>(() => {
    if (typeof window === "undefined") return [currentTransaction];
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const list: LedgerTransaction[] = JSON.parse(stored);
        if (!list.some((item) => item.id === currentTransaction.id)) {
          list.push(currentTransaction);
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        }
        return list;
      }
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify([currentTransaction]));
      return [currentTransaction];
    } catch {
      return [currentTransaction];
    }
  });
  const [email, setEmail] = useState(recipientEmail);
  const [emailStatus, setEmailStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [emailError, setEmailError] = useState("");

  // Keep storage in sync when currentTransaction changes
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      const list: LedgerTransaction[] = stored ? JSON.parse(stored) : [];
      if (!list.some((item) => item.id === currentTransaction.id)) {
        list.push(currentTransaction);
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      }
    } catch {
      // ignore storage errors
    }
  }, [currentTransaction]);

  // Compute ledger balance
  const totalCategoriesSubmitted = useMemo(() => {
    return ledger.reduce((acc, tx) => acc + (tx.categoryCount || 1), 0);
  }, [ledger]);

  const maxCategories = currentTransaction.maxCategories ?? 10;
  const categoriesRemaining = Math.max(0, maxCategories - totalCategoriesSubmitted);

  // Build lines for ReceiptPrinter
  const lines = useMemo<ReceiptLine[]>(() => {
    const res: ReceiptLine[] = [
      { type: "title", text: "DENVER SPOTLIGHT" },
      { type: "text", text: "4th Annual Awards · 2027", align: "center", bold: true },
      { type: "text", text: "OFFICIAL SUBMISSION RECEIPT", align: "center", muted: true },
      { type: "divider" },
      { type: "row", label: "DATE", value: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }), muted: true },
      { type: "row", label: "TIME", value: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }), muted: true },
      { type: "divider" },
      { type: "text", text: "SESSION LEDGER TRANSACTIONS:", bold: true },
    ];

    ledger.forEach((tx, idx) => {
      res.push({
        type: "row",
        label: `#0${idx + 1} ${tx.type === "nomination" ? "SUBMISSION" : tx.type.toUpperCase()}`,
        value: tx.categoryCount ? `${tx.categoryCount} cat` : "1 entry",
        bold: true,
      });
      res.push({
        type: "text",
        text: tx.title,
      });
      if (tx.details) {
        res.push({
          type: "text",
          text: tx.details,
          muted: true,
        });
      }
      res.push({ type: "space" });
    });

    res.push({ type: "divider" });
    res.push({ type: "row", label: "CATEGORIES SUBMITTED", value: `${totalCategoriesSubmitted} of ${maxCategories}`, bold: true });
    res.push({
      type: "row",
      label: "BALANCE REMAINING",
      value: categoriesRemaining > 0 ? `${categoriesRemaining} slots left` : "Quota reached",
      muted: categoriesRemaining === 0,
    });
    res.push({ type: "divider" });
    res.push({ type: "barcode", value: currentTransaction.id.slice(0, 12).replace(/-/g, "") });
    res.push({ type: "space" });
    res.push({ type: "text", text: "Thank you for shaping Denver culture.", align: "center" });
    res.push({ type: "text", text: "denverspotlight.org", align: "center", muted: true });

    return res;
  }, [ledger, totalCategoriesSubmitted, categoriesRemaining, maxCategories, currentTransaction.id]);

  // Generate self-contained HTML for download or email
  const generateReceiptHtml = () => {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Denver Spotlight Awards Receipt - ${currentTransaction.id}</title>
<style>
  body {
    background-color: #0d0d11;
    color: #111;
    font-family: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
    display: flex;
    justify-content: center;
    padding: 40px 20px;
    margin: 0;
  }
  .receipt {
    background: #fcfbf8;
    width: 320px;
    padding: 24px 20px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    border-radius: 4px;
    font-size: 13px;
    line-height: 1.4;
  }
  .center { text-align: center; }
  .title { font-size: 16px; font-weight: bold; letter-spacing: 2px; }
  .subtitle { font-size: 12px; color: #555; }
  .divider { border-bottom: 1px dashed #777; margin: 12px 0; }
  .row { display: flex; justify-content: space-between; margin: 4px 0; }
  .bold { font-weight: bold; }
  .muted { color: #666; font-size: 12px; }
  .barcode { text-align: center; font-size: 20px; letter-spacing: 5px; margin: 15px 0 5px; font-weight: 900; }
  @media print {
    body { background: white; padding: 0; }
    .receipt { box-shadow: none; width: 100%; }
  }
</style>
</head>
<body>
<div class="receipt">
  <div class="center title">DENVER SPOTLIGHT</div>
  <div class="center subtitle">4th Annual Awards · 2027</div>
  <div class="center muted">OFFICIAL AWARDS SUBMISSION RECEIPT</div>
  <div class="divider"></div>
  <div class="row"><span class="muted">DATE</span><span>${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span></div>
  <div class="row"><span class="muted">TIME</span><span>${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</span></div>
  <div class="row"><span class="muted">REF ID</span><span class="bold">${currentTransaction.id.slice(0, 10)}</span></div>
  <div class="divider"></div>
  <div class="bold" style="margin-bottom: 6px;">SESSION LEDGER:</div>
  ${ledger
    .map(
      (tx, i) => `
    <div class="row bold">
      <span>#0${i + 1} ${tx.type.toUpperCase()}</span>
      <span>${tx.categoryCount ? `${tx.categoryCount} cat` : "1 entry"}</span>
    </div>
    <div>${tx.title}</div>
    ${tx.details ? `<div class="muted">${tx.details}</div>` : ""}
    <div style="height: 6px;"></div>
  `
    )
    .join("")}
  <div class="divider"></div>
  <div class="row bold"><span>CATEGORIES SUBMITTED</span><span>${totalCategoriesSubmitted} of ${maxCategories}</span></div>
  <div class="row"><span>BALANCE REMAINING</span><span>${categoriesRemaining > 0 ? `${categoriesRemaining} slots left` : "Quota reached"}</span></div>
  <div class="divider"></div>
  <div class="barcode">||| | |||| || | |||</div>
  <div class="center muted" style="font-size: 10px;">${currentTransaction.id}</div>
  <div class="divider"></div>
  <div class="center" style="margin-top: 10px;">Thank you for shaping Denver culture.</div>
  <div class="center muted">denverspotlight.org</div>
</div>
</body>
</html>`;
  };

  const handleDownloadHtml = () => {
    const htmlContent = generateReceiptHtml();
    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Denver-Spotlight-Receipt-${currentTransaction.id.slice(0, 8)}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleEmailReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) return;

    setEmailStatus("sending");
    setEmailError("");

    const fd = new FormData();
    fd.append("email", email);
    fd.append("receipt_html", generateReceiptHtml());
    fd.append("title", `Your Denver Spotlight Awards Receipt [#${currentTransaction.id.slice(0, 8)}]`);

    const res = await emailReceiptAction({}, fd);
    if (res.sent) {
      setEmailStatus("sent");
    } else {
      setEmailStatus("error");
      setEmailError(res.error || "Failed to send email");
    }
  };

  return (
    <div className={`flex flex-col items-center gap-8 ${className}`}>
      {/* Animated Interactive Receipt Printer */}
      <div className="relative flex justify-center py-2">
        {/* Soft harmonious ambient spotlight behind receipt */}
        <div
          className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-b from-[#a855f7]/15 via-[#d50ae7]/10 to-transparent blur-2xl opacity-60"
          aria-hidden="true"
        />
        <ReceiptPrinter
          lines={lines}
          width={300}
          paperColor="#fcfbf8"
          inkColor="#18181b"
          printerColor="#1f1f23"
          autoplay={false}
          curl={0.15}
        />
      </div>

      {/* Private Ledger & Status Access Link */}
      {token && (
        <div className="w-full max-w-md rounded-card border border-white/20 bg-black/70 p-5 text-center backdrop-blur-md shadow-[0_0_20px_rgba(255,255,255,0.05)]">
          <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            Private Status Tracking Link &amp; Code
          </span>
          <span className="mt-1 block font-mono text-xs font-bold text-white tracking-wider break-all bg-zinc-900/80 px-3 py-1.5 rounded border border-white/10">
            {token}
          </span>
          <p className="mt-2 text-xs text-zinc-400">
            Bookmark this unique link or code to return and track your nomination review status anytime.
          </p>
          <div className="mt-3">
            <Link
              href={`/awards/status/${token}`}
              className="inline-flex items-center gap-1.5 rounded-button border border-[#a855f7] bg-[#a855f7]/15 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#a855f7] transition-all hover:bg-[#a855f7]/25"
            >
              View Live Review Ledger →
            </Link>
          </div>
        </div>
      )}

      {/* Categories Ledger Alert */}
      {categoriesRemaining > 0 ? (
        <div className="w-full max-w-md rounded-card border border-[#a855f7]/40 bg-[#a855f7]/10 p-4 text-center backdrop-blur-md">
          <p className="font-heading text-sm font-semibold text-[#a855f7]">
            ⚡ You have {categoriesRemaining} category submission{categoriesRemaining > 1 ? "s" : ""} left in your quota!
          </p>
          <p className="mt-1 text-xs text-zinc-300">
            Submit another artist or nominate across another discipline before nominations close.
          </p>
          <div className="mt-3">
            <Link
              href="/awards/nominate"
              className="inline-block rounded-button border border-[#a855f7] bg-[#a855f7] px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-black transition-all hover:bg-[#a855f7]/90"
            >
              Nominate Another Artist →
            </Link>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-md rounded-card border border-emerald-500/40 bg-emerald-950/30 p-4 text-center">
          <p className="font-heading text-sm font-semibold text-emerald-400">
            ✓ Season Quota Complete ({maxCategories} of {maxCategories} categories)
          </p>
          <p className="mt-1 text-xs text-zinc-300">
            All submitted entries are recorded in your verified ledger.
          </p>
        </div>
      )}

      {/* Action Buttons: Download HTML & Print */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={handleDownloadHtml}
          className="flex items-center gap-2 rounded-button border border-white/20 bg-white/10 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:bg-white/20"
        >
          <svg className="h-4 w-4 text-[#a855f7]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download HTML Receipt
        </button>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-button border border-white/20 bg-white/10 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:bg-white/20"
        >
          <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print / PDF
        </button>
      </div>

      {/* Email Receipt Form */}
      <form onSubmit={handleEmailReceipt} className="w-full max-w-md rounded-card border border-white/10 bg-black/60 p-5 backdrop-blur-md">
        <span className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
          Email Me This Receipt
        </span>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email..."
            className="min-w-0 flex-1 rounded border border-white/15 bg-black/80 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none"
          />
          <button
            type="submit"
            disabled={emailStatus === "sending"}
            className="shrink-0 rounded border border-[#a855f7] bg-[#a855f7] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-black transition-colors hover:bg-[#a855f7]/90 disabled:opacity-50"
          >
            {emailStatus === "sending" ? "Sending..." : "Send"}
          </button>
        </div>
        {emailStatus === "sent" && (
          <p className="mt-2 text-xs text-emerald-400">✓ Receipt dispatched to {email}!</p>
        )}
        {emailStatus === "error" && (
          <p className="mt-2 text-xs text-red-400">{emailError || "Could not send email."}</p>
        )}
      </form>
    </div>
  );
}
