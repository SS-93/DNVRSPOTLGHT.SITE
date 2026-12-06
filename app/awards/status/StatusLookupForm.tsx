"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function StatusLookupForm() {
  const [code, setCode] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed) {
      router.push(`/awards/status/${encodeURIComponent(trimmed)}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-4">
      <input
        type="text"
        name="code"
        required
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Paste your access code or token here..."
        className="w-full rounded border border-white/20 bg-zinc-950 px-4 py-3 text-center font-mono text-sm text-white placeholder-zinc-500 focus:border-[#a855f7] focus:outline-none focus:ring-1 focus:ring-[#a855f7]"
      />
      <button
        type="submit"
        className="w-full rounded-button border border-[#a855f7] bg-[#a855f7] px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-black transition-all hover:bg-[#a855f7]/90"
      >
        Look Up Status &rarr;
      </button>
    </form>
  );
}
