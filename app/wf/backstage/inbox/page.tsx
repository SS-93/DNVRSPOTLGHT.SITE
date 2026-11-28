import type { Metadata } from "next";
import {
  WfBox,
  WfNote,
  WfPageTitle,
  WfSection,
  WfTable,
  WfTabs,
  WfPill,
} from "@/components/wireframe";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "B6 Backstage Inbox" };

const MESSAGES = [
  { id: "inq_1", name: "Apex Brewery", type: "sponsor", source: "/get-involved/sponsors", date: "Today 10:14", snippet: "Interested in Presenting sponsorship for the 2027 Gala...", status: "unread" },
  { id: "inq_2", name: "Kyla Vance", type: "volunteer", source: "/contact", date: "Yesterday 16:30", snippet: "Available to help with front-of-house check-in and stage doors...", status: "unread" },
  { id: "inq_3", name: "David Thorne", type: "paparazzi", source: "/press", date: "Nov 14", snippet: "Requesting photo credential access for Ogden Theatre ceremony...", status: "read" },
  { id: "inq_4", name: "Mile High Merch Co", type: "vendor", source: "/get-involved", date: "Nov 13", snippet: "Would like to provide community merch pop-up booth at Connects...", status: "responded" },
  { id: "inq_5", name: "Julian Gray", type: "artist-fund", source: "/artist-fund", date: "Nov 12", snippet: "Inquiring about emergency studio grant application deadline...", status: "responded" },
];

export default async function B6Inbox({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const activeType = one(sp.type, "all");

  const filtered =
    activeType === "all" ? MESSAGES : MESSAGES.filter((m) => m.type === activeType);

  const columns = [
    { key: "sender", label: "Sender & Channel" },
    { key: "type", label: "Interest Type" },
    { key: "message", label: "Message Preview" },
    { key: "date", label: "Received" },
    { key: "status", label: "Status" },
    { key: "action", label: "Action" },
  ];

  const rows = filtered.map((m) => ({
    _id: m.id,
    sender: (
      <div>
        <span className="font-medium text-zinc-100">{m.name}</span>
        <span className="block font-mono text-[10px] text-zinc-500">{m.source}</span>
      </div>
    ),
    type: (
      <span className="font-mono text-xs uppercase text-zinc-400">
        {m.type}
      </span>
    ),
    message: <span className="text-zinc-300 line-clamp-1">{m.snippet}</span>,
    date: <span className="font-mono text-caption text-zinc-400">{m.date}</span>,
    status: (
      <WfPill strong={m.status === "unread"}>
        {m.status === "unread" ? "New / Unread" : m.status === "read" ? "Read" : "Responded"}
      </WfPill>
    ),
    action: (
      <button
        type="button"
        className="font-mono text-xs text-zinc-300 underline hover:text-white"
      >
        View &amp; Reply &rarr;
      </button>
    ),
  }));

  return (
    <>
      <div className="border-b border-zinc-800 bg-zinc-900/40 px-6 py-2.5 md:px-10">
        <WfTabs
          label="Filter channel"
          items={[
            { label: "All Inquiries (5)", href: "/wf/backstage/inbox?type=all", active: activeType === "all" },
            { label: "Sponsor (1)", href: "/wf/backstage/inbox?type=sponsor", active: activeType === "sponsor" },
            { label: "Vendor (1)", href: "/wf/backstage/inbox?type=vendor", active: activeType === "vendor" },
            { label: "Volunteer (1)", href: "/wf/backstage/inbox?type=volunteer", active: activeType === "volunteer" },
            { label: "Press (1)", href: "/wf/backstage/inbox?type=paparazzi", active: activeType === "paparazzi" },
            { label: "Artist Fund (1)", href: "/wf/backstage/inbox?type=artist-fund", active: activeType === "artist-fund" },
          ]}
        />
      </div>

      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Communications"
            title="Unified Public Inbox"
            description="Manage incoming messages, sponsor queries, volunteer applications, and performer requests from across the platform."
          />
        </div>

        <div className="mt-6">
          <WfBox label={`Incoming Messages (${filtered.length})`}>
            <WfTable
              caption="Public Inquiries Inbox"
              columns={columns}
              rows={rows}
            />
          </WfBox>
        </div>

        <div className="mt-8">
          <WfNote kind="data">
            Fed by <code>inquiries</code> table. Automatically indexed by <code>interest_type</code> and{" "}
            <code>source_page</code>. Protected against spam via server-side Turnstile and rate limits.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
