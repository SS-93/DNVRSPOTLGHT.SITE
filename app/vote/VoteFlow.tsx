"use client";

import { useMemo, useState, useTransition } from "react";
import { startVerificationAction, confirmVerificationAction, resetVerificationAction } from "@/lib/actions/verification";
import { registerVoterAction, submitBallotAction, type BallotReceipt } from "@/lib/actions/ballot";
import type { BallotCategory } from "@/lib/server/awards";

export interface ReturningVoter {
  email: string;
  name: string | null;
  votedCategoryIds: string[];
}

type Step = "email" | "code" | "pick" | "review" | "done";

const input =
  "w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white outline-none focus:border-neutral-400";
const primary = "rounded-md bg-white px-4 py-2 text-sm font-medium text-black hover:bg-neutral-200 disabled:opacity-50";
const ghost = "rounded-md border border-neutral-700 px-4 py-2 text-sm text-neutral-200 hover:bg-neutral-800 disabled:opacity-50";

/**
 * Ballot flow: email + name → 6-digit code → pick one finalist per category →
 * review → receipt. Functional wireframe; styling pass later.
 */
export default function VoteFlow({
  seasonName,
  categories,
  returning,
}: {
  seasonName: string;
  categories: BallotCategory[];
  returning: ReturningVoter | null;
}) {
  const [step, setStep] = useState<Step>(returning ? "pick" : "email");
  const [name, setName] = useState(returning?.name ?? "");
  const [email, setEmail] = useState(returning?.email ?? "");
  const [code, setCode] = useState("");
  const [masked, setMasked] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [voted, setVoted] = useState<string[]>(returning?.votedCategoryIds ?? []);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<BallotReceipt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const open = useMemo(() => categories.filter((c) => !voted.includes(c.id)), [categories, voted]);
  const chosen = open.filter((c) => picks[c.id]);

  function run(fn: () => Promise<void>) {
    setError(null);
    startTransition(fn);
  }

  const sendCode = () =>
    run(async () => {
      const res = await startVerificationAction({ channel: "email", purpose: "vote", target: email, company_website: "" });
      if (!res.ok) return setError(res.error);
      setMasked(res.masked);
      if ("devCode" in res && res.devCode) {
        setDevCode(res.devCode);
        console.info(
          `%c[Denver Spotlight Dev]%c Verification code for ${email}: %c${res.devCode}`,
          "color: #f59e0b; font-weight: bold;",
          "color: inherit;",
          "color: #10b981; font-weight: bold; font-size: 14px;"
        );
      }
      setCode("");
      setStep("code");
    });

  const confirmCode = () =>
    run(async () => {
      const res = await confirmVerificationAction({ channel: "email", purpose: "vote", target: email, code });
      if (!res.ok) return setError(res.error);
      const reg = await registerVoterAction({ displayName: name });
      if (!reg.ok) return setError(reg.error);
      setVoted(reg.votedCategoryIds);
      setStep("pick");
    });

  const submit = () =>
    run(async () => {
      const res = await submitBallotAction({
        picks: chosen.map((c) => ({ categoryId: c.id, finalistId: picks[c.id]! })),
        company_website: "",
      });
      if (!res.ok) {
        setError(res.error);
        if (res.code === "unverified") setStep("email");
        return;
      }
      setReceipt(res.receipt);
      setVoted((v) => [...v, ...res.receipt.picks.map((p) => p.categoryId)]);
      setPicks({});
      setStep("done");
    });

  const switchEmail = () =>
    run(async () => {
      await resetVerificationAction();
      setVoted([]);
      setPicks({});
      setEmail("");
      setStep("email");
    });

  return (
    <div className="space-y-6">
      <ol className="flex gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-500">
        {(["email", "code", "pick", "review", "done"] as Step[]).map((s, i) => (
          <li key={s} className={s === step ? "text-white" : ""}>
            {i + 1}. {s === "email" ? "Verify" : s === "code" ? "Code" : s === "pick" ? "Pick" : s === "review" ? "Review" : "Done"}
          </li>
        ))}
      </ol>

      {error ? (
        <p role="alert" className="rounded-md border border-red-900 bg-red-950/60 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      {step === "email" && (
        <form
          className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-950/90 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            sendCode();
          }}
        >
          <p className="text-sm text-neutral-400">We&apos;ll email you a 6-digit code. Your email is how we make sure everyone votes once.</p>
          <label className="block space-y-1.5">
            <span className="text-sm text-neutral-300">Your name</span>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoComplete="name" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm text-neutral-300">Email</span>
            <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" inputMode="email" />
          </label>
          {/* Honeypot: real people never see or fill this. */}
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <button type="submit" disabled={pending} className={primary}>
            {pending ? "Sending…" : "Email me a code"}
          </button>
        </form>
      )}

      {step === "code" && (
        <form
          className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-950/90 p-5"
          data-dev-code={devCode ?? undefined}
          onSubmit={(e) => {
            e.preventDefault();
            confirmCode();
          }}
        >
          <p className="text-sm text-neutral-400">
            We sent a code to <span className="text-white">{masked || email}</span>. It expires in 10 minutes.
          </p>
          {devCode ? (
            <div className="flex items-center justify-between rounded border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              <span>Dev mode code: <strong className="font-mono text-sm tracking-widest text-amber-200">{devCode}</strong></span>
              <button
                type="button"
                onClick={() => setCode(devCode)}
                className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-medium text-amber-200 hover:bg-amber-500/30"
              >
                Auto-fill
              </button>
            </div>
          ) : null}
          <label className="block space-y-1.5">
            <span className="text-sm text-neutral-300">6-digit code</span>
            <input
              className={`${input} font-mono tracking-[0.3em]`}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={pending || code.length < 6} className={primary}>
              {pending ? "Checking…" : "Verify"}
            </button>
            <button type="button" disabled={pending} onClick={sendCode} className={ghost}>
              Resend code
            </button>
            <button type="button" disabled={pending} onClick={() => setStep("email")} className="text-sm text-neutral-400 hover:text-white">
              Change email
            </button>
          </div>
        </form>
      )}

      {step === "pick" && (
        <div className="space-y-6">
          <p className="text-sm text-neutral-400">
            Voting as <span className="text-white">{name || email}</span>.{" "}
            <button type="button" onClick={switchEmail} className="underline underline-offset-4 hover:text-white">
              Not you?
            </button>
          </p>
          {open.length === 0 ? (
            <div className="rounded-xl border border-neutral-800 bg-neutral-950/90 p-5 text-neutral-300">
              You&apos;ve voted in every category. Thanks for voting!
            </div>
          ) : (
            <>
              {voted.length > 0 ? (
                <p className="text-sm text-neutral-500">
                  You&apos;ve already voted in {voted.length} categor{voted.length === 1 ? "y" : "ies"}; those are hidden.
                </p>
              ) : null}
              {open.map((c) => (
                <fieldset key={c.id} className="rounded-xl border border-neutral-800 bg-neutral-950/90 p-5">
                  <legend className="px-1 text-lg font-medium text-white">{c.name}</legend>
                  {c.description ? <p className="mb-3 text-sm text-neutral-500">{c.description}</p> : null}
                  <div className="grid gap-2 sm:grid-cols-2">
                    {c.finalists.map((f) => {
                      const selected = picks[c.id] === f.id;
                      return (
                        <label
                          key={f.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                            selected ? "border-white bg-neutral-800" : "border-neutral-800 hover:border-neutral-600"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`cat-${c.id}`}
                            value={f.id}
                            checked={selected}
                            onChange={() => setPicks((p) => ({ ...p, [c.id]: f.id }))}
                            className="mt-1"
                          />
                          <span>
                            <span className="block text-neutral-100">{f.name}</span>
                            {f.subtitle ? <span className="block text-xs text-neutral-500">{f.subtitle}</span> : null}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {picks[c.id] ? (
                    <button
                      type="button"
                      onClick={() => setPicks((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== c.id)))}
                      className="mt-2 text-xs text-neutral-500 hover:text-neutral-300"
                    >
                      Clear pick
                    </button>
                  ) : null}
                </fieldset>
              ))}
              <div className="sticky bottom-4 flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
                <span className="text-sm text-neutral-400">
                  {chosen.length} of {open.length} categories picked
                </span>
                <button type="button" disabled={chosen.length === 0} onClick={() => setStep("review")} className={primary}>
                  Review ballot
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {step === "review" && (
        <div className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-950/90 p-5">
          <h2 className="text-lg font-medium text-white">Review your ballot</h2>
          <table className="w-full text-sm">
            <tbody>
              {chosen.map((c) => (
                <tr key={c.id} className="border-t border-neutral-900">
                  <td className="py-2 pr-4 text-neutral-400">{c.name}</td>
                  <td className="py-2 text-white">{c.finalists.find((f) => f.id === picks[c.id])?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {chosen.length < open.length ? (
            <p className="text-xs text-neutral-500">
              You skipped {open.length - chosen.length} categor{open.length - chosen.length === 1 ? "y" : "ies"}. You can come back and vote in those later.
            </p>
          ) : null}
          <p className="text-xs text-neutral-500">Votes are final and can&apos;t be changed.</p>
          <div className="flex gap-3">
            <button type="button" disabled={pending} onClick={submit} className={primary}>
              {pending ? "Submitting…" : "Submit my vote"}
            </button>
            <button type="button" disabled={pending} onClick={() => setStep("pick")} className={ghost}>
              Edit picks
            </button>
          </div>
        </div>
      )}

      {step === "done" && receipt && (
        <div className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-950/90 p-5">
          <h2 className="text-lg font-medium text-white">Your vote is in</h2>
          <p className="text-sm text-neutral-400">
            Thanks for voting in the {seasonName}. We emailed a receipt to {email}.
          </p>
          <table className="w-full text-sm">
            <tbody>
              {receipt.picks.map((p) => (
                <tr key={p.categoryId} className="border-t border-neutral-900">
                  <td className="py-2 pr-4 text-neutral-400">{p.category}</td>
                  <td className="py-2 text-white">{p.finalist}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="font-mono text-xs text-neutral-500">Receipt {receipt.receiptId}</p>
          {open.length > 0 ? (
            <button type="button" onClick={() => setStep("pick")} className={ghost}>
              Vote in the {open.length} remaining categor{open.length === 1 ? "y" : "ies"}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
