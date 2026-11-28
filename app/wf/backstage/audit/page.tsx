import type { Metadata } from "next";
import {
  WfBox,
  WfNote,
  WfPageTitle,
  WfSection,
  WfTable,
  WfTabs,
} from "@/components/wireframe";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "B10 Immutable Audit Log" };

const AUDIT_EVENTS = [
  { id: "aud_901", time: "Nov 15 14:20", actor: "elena@denverspotlight.org (owner)", action: "nomination.approve", target: "nom_8912", detail: "Approved Marcus Delray for Artist of the Year", hash: "9f2a..e410" },
  { id: "aud_902", time: "Nov 15 13:05", actor: "marcus@denverspotlight.org (committee)", action: "nomination.score", target: "nom_8913", detail: "Scored Sofia Vega: 9.2 / 10", hash: "8b11..1c99" },
  { id: "aud_903", time: "Nov 15 11:42", actor: "elena@denverspotlight.org (owner)", action: "season.rules_update", target: "season_2027", detail: "Updated maxCategoriesPerNomination to 3", hash: "11a0..77ef" },
  { id: "aud_904", time: "Nov 15 09:18", actor: "elena@denverspotlight.org (owner)", action: "staff.invite", target: "st_5", detail: "Invited jordan@editorial.org as editor", hash: "c3d4..99a1" },
  { id: "aud_905", time: "Nov 14 18:30", actor: "system.integrity", action: "cluster.flag", target: "cl_8492", detail: "Velocity spike detected: 24 votes in 45s", hash: "d8e9..01ba" },
];

export default async function B10Audit({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const actionFilter = one(sp.filter, "all");

  const filtered =
    actionFilter === "all"
      ? AUDIT_EVENTS
      : AUDIT_EVENTS.filter((e) => e.action.startsWith(actionFilter));

  const columns = [
    { key: "time", label: "Timestamp (MST)" },
    { key: "actor", label: "Staff Actor" },
    { key: "action", label: "Action Type" },
    { key: "detail", label: "Action Description & Target" },
    { key: "hash", label: "Hash Sign" },
  ];

  const rows = filtered.map((e) => ({
    _id: e.id,
    time: <span className="font-mono text-caption text-zinc-400">{e.time}</span>,
    actor: <span className="font-mono text-xs text-zinc-200">{e.actor}</span>,
    action: (
      <code className="rounded bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
        {e.action}
      </code>
    ),
    detail: (
      <div>
        <span className="text-zinc-200">{e.detail}</span>
        <span className="block font-mono text-[10px] text-zinc-500">Target: {e.target}</span>
      </div>
    ),
    hash: <span className="font-mono text-[10px] text-zinc-500">{e.hash}</span>,
  }));

  return (
    <>
      <div className="border-b border-zinc-800 bg-zinc-900/40 px-6 py-2.5 md:px-10">
        <WfTabs
          label="Filter audit action"
          items={[
            { label: "All Events", href: "/wf/backstage/audit?filter=all", active: actionFilter === "all" },
            { label: "Nominations", href: "/wf/backstage/audit?filter=nomination", active: actionFilter === "nomination" },
            { label: "Rules & Season", href: "/wf/backstage/audit?filter=season", active: actionFilter === "season" },
            { label: "Staff & Auth", href: "/wf/backstage/audit?filter=staff", active: actionFilter === "staff" },
            { label: "Integrity", href: "/wf/backstage/audit?filter=cluster", active: actionFilter === "cluster" },
          ]}
        />
      </div>

      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Compliance &amp; Provenance"
            title="Immutable Staff Audit Trail"
            description="Cryptographically chained record of every privileged action taken within Backstage. Read-only and non-repudiable."
          />
          <div className="shrink-0 flex gap-2">
            <button
              type="button"
              className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-300 hover:border-zinc-500"
            >
              Export Signed CSV
            </button>
          </div>
        </div>

        <div className="mt-8">
          <WfBox label="Audit Log Entries">
            <WfTable
              caption="Cryptographic Audit Events Log"
              columns={columns}
              rows={rows}
            />
          </WfBox>
        </div>

        <div className="mt-8">
          <WfNote kind="security">
            Rows in <code>backstage_audit_log</code> have append-only RLS policies. Deletions and updates are
            prohibited at the database level by trigger constraints.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
