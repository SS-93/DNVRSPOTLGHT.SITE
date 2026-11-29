import type { Metadata } from "next";
import {
  WfBox,
  WfButton,
  WfField,
  WfNote,
  WfPageTitle,
  WfSection,
  WfTable,
  WfPill,
} from "@/components/wireframe";

export const metadata: Metadata = { title: "B10 Team & Staff Access" };

const STAFF_ROSTER = [
  { id: "st_1", name: "Elena Rostova", email: "elena@denverspotlight.org", role: "owner", status: "Active" },
  { id: "st_2", name: "Marcus Vance", email: "marcus@denverspotlight.org", role: "committee", status: "Active" },
  { id: "st_3", name: "Sora Kim", email: "sora@denverspotlight.org", role: "committee", status: "Active" },
  { id: "st_4", name: "Alex Chen", email: "alex.photo@denverspotlight.org", role: "media", status: "Active" },
  { id: "st_5", name: "Jordan Ortiz", email: "jordan@editorial.org", role: "editor", status: "Invited" },
];

export default function B10Team() {
  const columns = [
    { key: "member", label: "Staff Member" },
    { key: "role", label: "Role & Permissions" },
    { key: "status", label: "Status" },
    { key: "action", label: "Actions" },
  ];

  const rows = STAFF_ROSTER.map((s) => ({
    _id: s.id,
    member: (
      <div>
        <span className="font-medium text-zinc-100">{s.name}</span>
        <span className="block font-mono text-[10px] text-zinc-500">{s.email}</span>
      </div>
    ),
    role: (
      <span className="font-mono text-xs uppercase px-2 py-0.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-200">
        {s.role}
      </span>
    ),
    status: <WfPill strong={s.status === "Active"}>{s.status}</WfPill>,
    action: (
      <button type="button" className="font-mono text-xs text-zinc-400 hover:text-white underline">
        Manage &rarr;
      </button>
    ),
  }));

  return (
    <>
      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Access Control &amp; Governance"
            title="Team &amp; Role Management"
            description="Manage staff members, assign role-based permissions, and invite committee curators."
          />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr] items-start">
          {/* STAFF ROSTER */}
          <div className="flex flex-col gap-6">
            <WfBox label="Authorized Staff Roster (5)">
              <WfTable
                caption="Backstage Staff Roster"
                columns={columns}
                rows={rows}
              />
            </WfBox>

            <WfBox label="Role Permissions Matrix">
              <div className="space-y-3 font-mono text-caption text-zinc-400">
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span className="text-zinc-200">owner:</span>
                  <span>Full access: seasons, rules, team, audit, integrity, content</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span className="text-zinc-200">committee:</span>
                  <span>Review nominations, scorecards, candidate notes (conflict isolated)</span>
                </div>
                <div className="flex justify-between border-b border-zinc-800 pb-2">
                  <span className="text-zinc-200">editor:</span>
                  <span>Edit content slots, draft announcements, manage press</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-zinc-200">media:</span>
                  <span>Upload and tag photos/videos to media library</span>
                </div>
              </div>
            </WfBox>
          </div>

          {/* INVITE STAFF FORM */}
          <div className="flex flex-col gap-6">
            <WfBox label="Invite Staff Member">
              <p className="text-body text-zinc-300">
                An invitation with a single-use magic login link will be sent to the email provided.
              </p>

              <div className="mt-4 space-y-4">
                <WfField
                  label="Full Name"
                  name="name"
                  placeholder="e.g. Jordan Ortiz"
                  required
                />
                <WfField
                  label="Email Address"
                  name="email"
                  type="email"
                  placeholder="staff@denverspotlight.org"
                  required
                />
                <WfField
                  as="select"
                  label="Assigned Role"
                  name="role"
                  options={[
                    { value: "committee", label: "committee (Curation review)" },
                    { value: "editor", label: "editor (Content & CMS)" },
                    { value: "media", label: "media (Photo/Video uploads)" },
                    { value: "owner", label: "owner (Full administrator)" },
                  ]}
                  required
                />
              </div>

              <div className="mt-6 pt-3 border-t border-zinc-800">
                <WfButton href="/wf/backstage/team?invited=true" size="sm" className="w-full justify-center">
                  Dispatch Staff Invitation &rarr;
                </WfButton>
              </div>
            </WfBox>

            <WfNote kind="security">
              Per locked decision L10 &amp; S4: Only <code>owner</code> role can invite staff or assign roles.
              Managed via <code>backstage_staff</code> table.
            </WfNote>
          </div>
        </div>
      </WfSection>
    </>
  );
}
