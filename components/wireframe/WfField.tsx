import { cn } from "@/lib/utils";

type Option = string | { value: string; label: string };

/**
 * Labelled form field. Real, focusable inputs (so a11y + tab order can be
 * judged on the wireframe) but never submitted anywhere.
 */
export default function WfField({
  label,
  name,
  type = "text",
  as = "input",
  placeholder,
  hint,
  error,
  options,
  required,
  defaultValue,
  className,
  inputMode,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  as?: "input" | "textarea" | "select";
  placeholder?: string;
  hint?: string;
  error?: string;
  options?: Option[];
  required?: boolean;
  defaultValue?: string;
  className?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
}) {
  const id = `wf-${name}`;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const control = cn(
    "w-full rounded-lg border bg-black px-3 py-2.5 text-body text-zinc-100 placeholder:text-zinc-600",
    error ? "border-zinc-200 border-dashed" : "border-zinc-700",
  );

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {as === "textarea" ? (
        <textarea
          id={id}
          name={name}
          rows={4}
          placeholder={placeholder}
          required={required}
          defaultValue={defaultValue}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className={control}
        />
      ) : as === "select" ? (
        <select
          id={id}
          name={name}
          required={required}
          defaultValue={defaultValue}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className={control}
        >
          {(options ?? []).map((o) => {
            const v = typeof o === "string" ? o : o.value;
            const l = typeof o === "string" ? o : o.label;
            return (
              <option key={v} value={v}>
                {l}
              </option>
            );
          })}
        </select>
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          placeholder={placeholder}
          required={required}
          defaultValue={defaultValue}
          inputMode={inputMode}
          autoComplete={autoComplete}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className={control}
        />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-caption text-zinc-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-caption font-medium text-zinc-200">
          ⚠ {error}
        </p>
      )}
    </div>
  );
}
