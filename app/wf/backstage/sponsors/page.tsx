import type { Metadata } from "next";
import Link from "next/link";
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
import { season, sponsorTiers } from "../../_data";
import { one, type SearchParams } from "../../_util";

export const metadata: Metadata = { title: "B9 Sponsors & Packages" };

/** Sample sponsor records; `tier` is a sponsorTiers key. */
const SPONSORS = [
  { id: "sp_1", name: "Ratio Beerworks", tier: "presenting", logo: "ratio_logo_white.svg", url: "ratiobeerworks.com", active: true },
  { id: "sp_2", name: "Denver Arts & Venues", tier: "gold", logo: "dav_seal.svg", url: "artsandvenuesdenver.com", active: true },
  { id: "sp_3", name: "CPR OpenAir", tier: "gold", logo: "cpr_openair.png", url: "cpr.org/openair", active: false },
  { id: "sp_4", name: "Ophelia's Electric Soapbox", tier: "community", logo: "ophelias_wordmark.svg", url: "opheliasdenver.com", active: true },
];

const tierOf = (key: string) => sponsorTiers.find((t) => t.key === key);
const linkBtn = "font-mono text-xs text-zinc-300 underline hover:text-white";

export default async function B9Sponsors({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const editing = sponsorTiers.find((t) => t.key === one(sp.edit, ""));
  const marqueeRows = [...new Set(sponsorTiers.map((t) => t.marqueeRow))].sort();

  const columns = [
    { key: "order", label: "Order" },
    { key: "sponsor", label: "Sponsor" },
    { key: "tier", label: "Package" },
    { key: "row", label: "Marquee row" },
    { key: "logo", label: "Logo" },
    { key: "status", label: "Status" },
    { key: "action", label: "Actions" },
  ];

  const rows = SPONSORS.map((s, i) => ({
    _id: s.id,
    order: <span className="font-mono text-zinc-400">{i + 1}</span>,
    sponsor: (
      <div>
        <span className="font-medium text-zinc-100">{s.name}</span>
        <span className="block font-mono text-[10px] text-zinc-500">{s.url}</span>
      </div>
    ),
    tier: <span className="font-mono text-xs uppercase text-zinc-300">{tierOf(s.tier)?.name ?? s.tier}</span>,
    row: <span className="font-mono text-zinc-300">{tierOf(s.tier)?.marqueeRow ?? "—"}</span>,
    logo: <code className="font-mono text-caption text-zinc-400">{s.logo}</code>,
    status: <WfPill strong={s.active}>{s.active ? "Showing" : "Hidden"}</WfPill>,
    action: (
      <button type="button" className={linkBtn}>
        Edit<span className="sr-only"> {s.name}</span>
      </button>
    ),
  }));

  return (
    <>
      <WfSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <WfPageTitle
            eyebrow="Partnerships · editor + owner"
            title="Sponsors &amp; Packages"
            description={`Package copy for the public sponsors page, sponsor logos and their marquee rows for ${season.name}. Applications arrive in the Inbox.`}
          />
          <div className="shrink-0 flex gap-2">
            <WfButton href="#new-sponsor">+ Add sponsor</WfButton>
            <WfButton href="/wf/backstage/inbox" variant="secondary">
              Applications &rarr;
            </WfButton>
          </div>
        </div>

        {/* PACKAGES */}
        <div className="mt-6 mb-10">
          <h2 className="mb-4 font-heading text-headline text-zinc-100">Packages ({sponsorTiers.length})</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {sponsorTiers.map((t, i) => (
              <WfBox key={t.key} label={`Order ${i + 1} · marquee row ${t.marqueeRow}`} className={`flex flex-col justify-between ${editing?.key === t.key ? "border-zinc-300" : ""}`}>
                <div>
                  <h3 className="font-heading text-title text-zinc-100">{t.name}</h3>
                  <p className="mt-1 font-mono text-xl text-zinc-200">{t.price}</p>
                  <ul className="mt-4 space-y-1 text-caption text-zinc-400">
                    {t.perks.map((p) => (
                      <li key={p}>&bull; {p}</li>
                    ))}
                  </ul>
                </div>
                <div className="mt-6 pt-3 border-t border-zinc-800">
                  <Link href={`/wf/backstage/sponsors?edit=${t.key}#package-editor`} className={linkBtn}>
                    Edit package<span className="sr-only"> {t.name}</span> &rarr;
                  </Link>
                </div>
              </WfBox>
            ))}
          </div>

          <div id="package-editor" className="mt-6 scroll-mt-24 rounded border border-dashed border-zinc-700 p-4">
            <span className="font-mono text-[10px] uppercase text-zinc-500">
              {editing ? `Editing package · ${editing.name}` : "Package editor (pick Edit package above)"}
            </span>
            {editing && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <WfField name="pkg_name" label="Name" defaultValue={editing.name} />
                <WfField name="pkg_price" label="Price label" defaultValue={editing.price} hint="Display text only — no payments (L11)." />
                <WfField
                  as="textarea"
                  name="pkg_perks"
                  label="Perks (one per line)"
                  defaultValue={editing.perks.join("\n")}
                  className="sm:col-span-2"
                />
                <WfField
                  as="select"
                  name="pkg_row"
                  label="Marquee row"
                  defaultValue={String(editing.marqueeRow)}
                  options={["1", "2"]}
                />
                <WfField name="pkg_order" label="Order" type="number" defaultValue={String(sponsorTiers.indexOf(editing) + 1)} />
                <div className="flex gap-2 sm:col-span-2">
                  <WfButton size="sm">Save package</WfButton>
                  <WfButton size="sm" variant="secondary" href="/wf/backstage/sponsors">
                    Close
                  </WfButton>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SPONSORS */}
        <WfBox label={`Sponsors on the logo wall (${SPONSORS.filter((s) => s.active).length} showing)`}>
          <WfTable caption="Sponsors" columns={columns} rows={rows} />
        </WfBox>

        {/* MARQUEE PREVIEW */}
        <div className="mt-8">
          <WfBox label="Marquee preview (public logo loop)">
            <div className="space-y-3">
              {marqueeRows.map((row) => (
                <div key={row} className="flex items-center gap-3 overflow-hidden rounded border border-zinc-800 p-3">
                  <span className="shrink-0 font-mono text-[10px] uppercase text-zinc-500">Row {row}</span>
                  {SPONSORS.filter((s) => s.active && tierOf(s.tier)?.marqueeRow === row).map((s) => (
                    <span key={s.id} className="shrink-0 rounded border border-dashed border-zinc-600 px-3 py-1.5 font-mono text-[11px] text-zinc-300">
                      {s.name}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </WfBox>
        </div>

        {/* NEW SPONSOR */}
        <section id="new-sponsor" aria-labelledby="new-sponsor-title" className="mt-8 scroll-mt-24">
          <WfBox>
            <h2 id="new-sponsor-title" className="mb-4 font-heading text-title text-zinc-100">
              Add sponsor
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <WfField name="sp_name" label="Sponsor name" required />
              <WfField name="sp_url" label="Website" type="url" placeholder="https://" />
              <WfField
                as="select"
                name="sp_tier"
                label="Package"
                options={sponsorTiers.map((t) => ({ value: t.key, label: t.name }))}
              />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="wf-sp-logo" className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
                  Logo (SVG or PNG, light on transparent)
                </label>
                <input id="wf-sp-logo" type="file" accept="image/svg+xml,image/png" className="text-caption text-zinc-400" />
              </div>
            </div>
            <div className="mt-4">
              <WfButton size="sm">Save sponsor</WfButton>
            </div>
          </WfBox>
        </section>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <WfNote kind="cms">
            L11: display copy, logos and records only &mdash; no payments; agreements are offline. Planned{" "}
            <code>sponsor_packages</code> + <code>sponsors</code> (0009). The public sponsors page and home logo loop
            read from here.
          </WfNote>
          <WfNote kind="security">
            L10: <code>editor</code> and owner edit sponsors; logos go to <code>media-public</code>; every change writes{" "}
            <code>audit_log</code>.
          </WfNote>
        </div>
      </WfSection>
    </>
  );
}
