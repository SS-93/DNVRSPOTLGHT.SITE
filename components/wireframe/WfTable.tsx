import Link from "next/link";
import { cn } from "@/lib/utils";

export interface WfColumn {
  key: string;
  label: string;
  className?: string;
}

export type WfRow = Record<string, React.ReactNode> & { _id: string };

/**
 * Admin-style table (DIA Matrix pattern: columns config, selectable rows,
 * expandable detail). Static — selection/expansion state comes from the URL
 * so the wireframe stays clickable without client JS.
 */
export default function WfTable({
  caption,
  columns,
  rows,
  selectable = false,
  selected = [],
  rowHref,
  expandedId,
  expanded,
  className,
}: {
  caption: string;
  columns: WfColumn[];
  rows: WfRow[];
  selectable?: boolean;
  selected?: string[];
  /** Link for the row's expand control. */
  rowHref?: (row: WfRow) => string;
  expandedId?: string;
  expanded?: React.ReactNode;
  className?: string;
}) {
  const span = columns.length + (selectable ? 1 : 0) + (rowHref ? 1 : 0);
  return (
    <div className={cn("overflow-x-auto rounded-card border border-zinc-700", className)}>
      <table className="w-full min-w-[640px] border-collapse text-left text-caption">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-zinc-900">
          <tr>
            {selectable && (
              <th scope="col" className="w-10 px-3 py-2.5">
                <span className="sr-only">Select</span>
                <input type="checkbox" aria-label="Select all rows" className="accent-zinc-300" />
              </th>
            )}
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  "px-3 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-400",
                  c.className,
                )}
              >
                {c.label}
              </th>
            ))}
            {rowHref && (
              <th scope="col" className="w-12 px-3 py-2.5">
                <span className="sr-only">Expand</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isOpen = expandedId === row._id;
            const isSel = selected.includes(row._id);
            return (
              <RowGroup key={row._id}>
                <tr className={cn("border-t border-zinc-800", (isOpen || isSel) && "bg-zinc-900/70")}>
                  {selectable && (
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        defaultChecked={isSel}
                        aria-label={`Select row ${row._id}`}
                        className="accent-zinc-300"
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key} className={cn("px-3 py-3 align-top text-zinc-200", c.className)}>
                      {row[c.key]}
                    </td>
                  ))}
                  {rowHref && (
                    <td className="px-3 py-3 text-right">
                      <Link
                        href={rowHref(row)}
                        aria-expanded={isOpen}
                        aria-label={isOpen ? `Collapse ${row._id}` : `Expand ${row._id}`}
                        className="font-mono text-zinc-400 hover:text-white"
                      >
                        {isOpen ? "▾" : "▸"}
                      </Link>
                    </td>
                  )}
                </tr>
                {isOpen && expanded && (
                  <tr className="border-t border-zinc-800 bg-zinc-900/40">
                    <td colSpan={span} className="px-3 py-4">
                      {expanded}
                    </td>
                  </tr>
                )}
              </RowGroup>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RowGroup({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
