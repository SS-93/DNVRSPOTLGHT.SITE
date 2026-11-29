import type { ReactNode } from "react";

/**
 * Minimal, functional Backstage UI (gray wireframe style). Styling pass comes
 * later; these keep every form consistent and accessible meanwhile.
 */

export function Card({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-neutral-800 bg-neutral-950/90 p-5 ${className}`}>
      {title ? <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-neutral-400">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  autoComplete,
  required = true,
  hint,
  inputMode,
  maxLength,
  readOnly,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number;
  autoComplete?: string;
  required?: boolean;
  hint?: string;
  inputMode?: "numeric" | "email" | "text";
  maxLength?: number;
  readOnly?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-neutral-300">{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        required={required}
        inputMode={inputMode}
        maxLength={maxLength}
        readOnly={readOnly}
        placeholder={placeholder}
        className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white outline-none placeholder:text-neutral-500 focus:border-neutral-400 read-only:text-neutral-400"
      />
      {hint ? <span className="block text-xs text-neutral-500">{hint}</span> : null}
    </label>
  );
}

export function Submit({ children, pending, variant = "primary" }: { children: ReactNode; pending?: boolean; variant?: "primary" | "ghost" | "danger" }) {
  const styles = {
    primary: "bg-white text-black hover:bg-neutral-200",
    ghost: "border border-neutral-700 text-neutral-200 hover:bg-neutral-800",
    danger: "border border-red-900 text-red-300 hover:bg-red-950",
  }[variant];
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${styles}`}
    >
      {pending ? "Working…" : children}
    </button>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "info" | "success"; children: ReactNode }) {
  const styles = {
    error: "border-red-900 bg-red-950/60 text-red-200",
    info: "border-neutral-700 bg-neutral-900 text-neutral-200",
    success: "border-emerald-900 bg-emerald-950/60 text-emerald-200",
  }[tone];
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-md border px-3 py-2 text-sm ${styles}`}>
      {children}
    </p>
  );
}
