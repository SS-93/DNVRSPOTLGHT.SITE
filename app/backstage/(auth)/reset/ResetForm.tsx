"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { startStaffResetAction, confirmStaffResetAction, type AuthFormState } from "@/lib/actions/staff-auth";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

/** Two steps: email → (code + new password). Can jump directly to code if email & step=code are provided. */
export default function ResetForm({
  initialEmail,
  initialCode,
  initialStep,
}: {
  initialEmail?: string;
  initialCode?: string;
  initialStep?: string;
}) {
  const defaultStep = initialStep === "code" && initialEmail ? ("code" as const) : ("email" as const);
  const [startState, startAction, starting] = useActionState<AuthFormState, FormData>(
    startStaffResetAction,
    { step: defaultStep, email: initialEmail }
  );
  const [confirmState, confirmAction, confirming] = useActionState<AuthFormState, FormData>(
    confirmStaffResetAction,
    {}
  );
  const [restart, setRestart] = useState(false);

  const onCode =
    !restart &&
    ((confirmState.step === "code" || startState.step === "code") && confirmState.step !== "email");
  const email = confirmState.email ?? startState.email ?? initialEmail ?? "";
  const codeVal = initialCode ?? "";

  if (!onCode) {
    return (
      <Card title="Reset password">
        <form action={(fd) => { setRestart(false); startAction(fd); }} className="space-y-4">
          {startState.error ? <Alert>{startState.error}</Alert> : null}
          {confirmState.step === "email" && confirmState.error ? <Alert>{confirmState.error}</Alert> : null}
          <p className="text-sm text-neutral-400">Enter your Backstage email. We&apos;ll send you a 6-digit code.</p>
          <Field label="Email" name="email" type="email" autoComplete="username" defaultValue={email} inputMode="email" />
          <div className="flex items-center justify-between">
            <Submit pending={starting}>Send code</Submit>
            <Link href="/backstage/login" className="text-sm text-neutral-400 hover:text-white">Back to sign in</Link>
          </div>
        </form>
      </Card>
    );
  }

  return (
    <Card title="Reset password">
      <form action={confirmAction} className="space-y-4">
        {confirmState.error ? (
          <Alert>{confirmState.error}</Alert>
        ) : startState.message ? (
          <Alert tone="info">{startState.message}</Alert>
        ) : (
          <Alert tone="info">Enter the 6-digit verification code sent to your email and your new password.</Alert>
        )}
        <input type="hidden" name="email" value={email} />
        <Field label="Email" name="email_display" defaultValue={email} readOnly required={false} />
        <Field
          label="6-digit code"
          name="code"
          defaultValue={codeVal}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
        />
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 10 characters, with letters and a number."
        />
        <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" />
        <div className="flex items-center justify-between">
          <Submit pending={confirming}>Update password</Submit>
          <button
            type="button"
            onClick={() => setRestart(true)}
            className="text-sm text-neutral-400 hover:text-white"
          >
            Send a new code
          </button>
        </div>
      </form>
    </Card>
  );
}
