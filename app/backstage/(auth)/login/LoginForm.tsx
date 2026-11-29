"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signInAction, type AuthFormState } from "@/lib/actions/staff-auth";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export default function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signInAction, {});
  return (
    <Card>
      <form action={action} className="space-y-4">
        {notice && !state.error ? <Alert tone="success">{notice}</Alert> : null}
        {state.error ? <Alert>{state.error}</Alert> : null}
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Email" name="email" type="email" autoComplete="username" defaultValue={state.email} inputMode="email" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <div className="flex items-center justify-between">
          <Submit pending={pending}>Sign in</Submit>
          <Link href="/backstage/reset" className="text-sm text-neutral-400 underline-offset-4 hover:text-white hover:underline">
            Forgot password?
          </Link>
        </div>
        <div className="border-t border-neutral-800 pt-3 text-center">
          <Link href="/backstage/signup" className="text-sm text-neutral-400 hover:text-white">
            Need an account? <span className="text-white underline underline-offset-4">Create account</span>
          </Link>
        </div>
      </form>
    </Card>
  );
}
