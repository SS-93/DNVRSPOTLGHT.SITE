"use client";

import { useActionState } from "react";
import { changePasswordAction, type ChangePasswordState } from "@/lib/actions/staff-auth";
import { Alert, Card, Field, Submit } from "@/components/backstage/ui";

export default function ChangePasswordForm() {
  const [state, action, pending] = useActionState<ChangePasswordState, FormData>(changePasswordAction, {});

  return (
    <Card title="Change Password">
      <form action={action} className="space-y-4">
        {state.message ? <Alert tone="success">{state.message}</Alert> : null}
        {state.error ? <Alert>{state.error}</Alert> : null}

        <p className="text-sm text-neutral-400">
          Update your Backstage password. Your new password must be at least 10 characters and include both letters and a number.
        </p>

        <Field
          label="Current Password"
          name="current_password"
          type="password"
          autoComplete="current-password"
          required
        />
        <Field
          label="New Password"
          name="new_password"
          type="password"
          autoComplete="new-password"
          hint="At least 10 characters, with letters and a number."
          required
        />
        <Field
          label="Confirm New Password"
          name="confirm_password"
          type="password"
          autoComplete="new-password"
          required
        />

        <div className="pt-2">
          <Submit pending={pending}>Update password</Submit>
        </div>
      </form>
    </Card>
  );
}
