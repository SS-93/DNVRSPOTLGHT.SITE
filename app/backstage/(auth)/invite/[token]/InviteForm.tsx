"use client";

import { useActionState } from "react";
import { acceptInviteAction, type InviteFormState } from "@/lib/actions/staff-auth";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export default function InviteForm({ token, email, role, hasAccount }: { token: string; email: string; role: string; hasAccount: boolean }) {
  const [state, action, pending] = useActionState<InviteFormState, FormData>(acceptInviteAction, {});
  return (
    <Card title={`Join as ${role}`}>
      <form action={action} className="space-y-4">
        {state.error ? <Alert>{state.error}</Alert> : null}
        <input type="hidden" name="token" value={token} />
        <Field label="Email" name="email_display" defaultValue={email} readOnly required={false} />
        {hasAccount ? (
          <>
            <p className="text-sm text-neutral-400">You already have an account. Enter your password to accept.</p>
            <Field label="Password" name="password" type="password" autoComplete="current-password" />
          </>
        ) : (
          <>
            <Field label="Your name" name="name" autoComplete="name" maxLength={80} />
            <Field label="Choose a password" name="password" type="password" autoComplete="new-password" hint="At least 10 characters, with letters and a number." />
            <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" />
          </>
        )}
        <Submit pending={pending}>{hasAccount ? "Accept invite" : "Create account"}</Submit>
      </form>
    </Card>
  );
}
