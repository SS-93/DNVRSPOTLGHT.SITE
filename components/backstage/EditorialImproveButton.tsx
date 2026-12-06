"use client";

import { useState } from "react";
import { Sparkles, Check, Loader2 } from "lucide-react";
import { improveCopyAction } from "@/lib/actions/chorus";

export default function EditorialImproveButton({
  getText,
  onApply,
  context,
}: {
  getText: () => string;
  onApply: (improved: string) => void;
  context?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);

  const handleClick = async () => {
    const original = getText();
    if (!original || !original.trim()) return;

    setLoading(true);
    setApplied(false);
    const res = await improveCopyAction(original, context);
    setLoading(false);

    if (res.success && res.improvedText) {
      onApply(res.improvedText);
      setApplied(true);
      setTimeout(() => setApplied(false), 3000);
    } else {
      alert(res.error || "Could not polish text. Please check your Gemini API key.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold transition ${
        applied
          ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
          : "border border-purple-500/40 bg-purple-950/40 text-purple-300 hover:bg-purple-900/60 hover:text-white"
      }`}
      title="Polish grammar and punctuation with Chorus AI"
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : applied ? (
        <Check className="h-3 w-3 text-emerald-400" />
      ) : (
        <Sparkles className="h-3 w-3 text-purple-400" />
      )}
      <span>{loading ? "Polishing..." : applied ? "Polished!" : "Chorus AI Polish"}</span>
    </button>
  );
}
