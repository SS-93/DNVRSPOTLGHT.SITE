import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/auth";
import { Card } from "@/components/backstage/ui";
import ChangePasswordForm from "./ChangePasswordForm";

export const metadata: Metadata = {
  title: "Account Settings · Backstage",
};

export default async function BackstageAccountPage() {
  const staff = await requireStaff("overview");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Account Settings</h1>
        <p className="text-sm text-neutral-400">Manage your Backstage login credentials and profile details.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Profile Details">
          <div className="space-y-3 text-sm">
            <div>
              <span className="text-neutral-400">Display Name:</span>{" "}
              <span className="font-medium text-white">{staff.displayName || "Not set"}</span>
            </div>
            <div>
              <span className="text-neutral-400">Email:</span>{" "}
              <span className="font-medium text-white">{staff.email}</span>
            </div>
            <div>
              <span className="text-neutral-400">Backstage Role:</span>{" "}
              <span className="inline-block rounded bg-neutral-800 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-neutral-200">
                {staff.role}
              </span>
            </div>
          </div>
        </Card>

        <ChangePasswordForm />
      </div>
    </div>
  );
}
