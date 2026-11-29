"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUpAction, type AuthFormState } from "@/lib/actions/staff-auth";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export default function SignUpForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signUpAction, {});

  return (
    <Card title="Create Account">
      <form action={action} className="space-y-4">
        {state.message ? <Alert tone="success">{state.message}</Alert> : null}
        {state.error ? <Alert>{state.error}</Alert> : null}

        <p className="text-sm text-neutral-400">
          Create your account for Denver Spotlight Backstage. If an owner already invited you, your access will be activated immediately.
        </p>

        <Field label="Full Name" name="name" autoComplete="name" maxLength={80} required />
        <Field label="Email" name="email" type="email" autoComplete="username" defaultValue={state.email} inputMode="email" required />
        <Field
          label="Choose Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 10 characters, with letters and a number."
          required
        />
        <Field label="Confirm Password" name="confirm" type="password" autoComplete="new-password" required />

        <div className="flex items-center justify-between pt-2">
          <Submit pending={pending}>Create account</Submit>
          <Link href="/backstage/login" className="text-sm text-neutral-400 underline-offset-4 hover:text-white hover:underline">
            Already have an account? Sign in
          </Link>
        </div>
      </form>
    </Card>
  );
}
