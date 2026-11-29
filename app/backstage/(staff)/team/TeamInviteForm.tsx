"use client";

import { useActionState } from "react";
import { inviteStaffAction, type InviteState } from "@/lib/actions/team";
import { Alert, Field, Submit } from "@/components/backstage/ui";

export default function TeamInviteForm() {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteStaffAction, {});
  return (
    <form action={action} className="space-y-4">
      {state.error ? <Alert>{state.error}</Alert> : null}
      {state.message ? (
        <Alert tone="success">
          {state.message}
          {state.link ? <span className="mt-1 block break-all font-mono text-xs text-emerald-300">{state.link}</span> : null}
        </Alert>
      ) : null}
      <Field label="Email" name="email" type="email" inputMode="email" autoComplete="off" />
      <label className="block space-y-1.5">
        <span className="text-sm text-neutral-300">Role</span>
        <select name="role" defaultValue="committee" className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white">
          <option value="committee">Committee: nominations, votes, integrity</option>
          <option value="editor">Editor: content, media, sponsors</option>
          <option value="media">Media: upload and tag media</option>
          <option value="owner">Owner: everything, including team</option>
        </select>
      </label>
      <Submit pending={pending}>Send invite</Submit>
    </form>
  );
}
