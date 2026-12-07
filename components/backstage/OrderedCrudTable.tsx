"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  GripVertical,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";

export interface OrderedCrudItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: string;
  status?: {
    label: string;
    active: boolean;
  };
  thumbnailUrl?: string;
  thumbnailFit?: "cover" | "contain";
  href?: string;
  hrefLabel?: string;
}

interface OrderedCrudTableProps<T extends OrderedCrudItem> {
  items: T[];
  title?: string;
  itemLabel?: string;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  reorderDisabled?: boolean;
  onReorder?: (orderedIds: string[]) => void | Promise<void>;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void | Promise<void>;
  renderExtraActions?: (item: T) => ReactNode;
}

export default function OrderedCrudTable<T extends OrderedCrudItem>({
  items,
  title,
  itemLabel = "items",
  searchPlaceholder = "Filter list...",
  emptyTitle = "Nothing here yet",
  emptyDescription = "Add an item to get started.",
  emptyAction,
  reorderDisabled = false,
  onReorder,
  onEdit,
  onDelete,
  renderExtraActions,
}: OrderedCrudTableProps<T>) {
  const [query, setQuery] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0;
  const canReorder = Boolean(onReorder) && !reorderDisabled && !isFiltering && items.length > 1;

  const visibleItems = useMemo(() => {
    if (!normalizedQuery) return items;
    return items.filter((item) => {
      const haystack = [item.title, item.subtitle, item.meta, item.badge, item.status?.label]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [items, normalizedQuery]);

  const moveByIndex = (fromIdx: number, toIdx: number) => {
    if (!onReorder || fromIdx === toIdx || toIdx < 0 || toIdx >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    void onReorder(next.map((entry) => entry.id));
  };

  const handleDrop = (targetId: string) => {
    if (!draggingId || draggingId === targetId || !canReorder) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }
    const fromIdx = items.findIndex((i) => i.id === draggingId);
    const toIdx = items.findIndex((i) => i.id === targetId);
    setDraggingId(null);
    setDragOverId(null);
    if (fromIdx !== -1 && toIdx !== -1) {
      moveByIndex(fromIdx, toIdx);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-purple-500/25 bg-black/80 shadow-[0_18px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-neutral-950/90 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          {title ? (
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-neutral-200">
              {title}
            </h3>
          ) : null}
          <span className="rounded-full border border-purple-500/35 bg-purple-950/40 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#d8b4fe]">
            {visibleItems.length}
            {isFiltering ? ` / ${items.length}` : ""} {itemLabel}
          </span>
          {canReorder ? (
            <span className="hidden font-mono text-[10px] uppercase tracking-wider text-neutral-500 md:inline">
              · Drag rows or use arrows to reorder
            </span>
          ) : null}
        </div>

        {items.length > 0 ? (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-full border border-white/10 bg-black/80 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-neutral-500 outline-none transition focus:border-[#D50AE7]"
            />
          </div>
        ) : null}
      </div>

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <p className="text-sm font-semibold text-white">{emptyTitle}</p>
          <p className="max-w-md text-xs text-neutral-400">{emptyDescription}</p>
          {emptyAction ? <div className="pt-2">{emptyAction}</div> : null}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="px-6 py-10 text-center text-xs text-neutral-400">
          No {itemLabel} match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/10 bg-black/60 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
                <th className="w-20 px-4 py-2.5">Order</th>
                <th className="px-4 py-2.5">Entry</th>
                <th className="hidden px-4 py-2.5 sm:table-cell">Category / Tag</th>
                <th className="hidden px-4 py-2.5 md:table-cell">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {visibleItems.map((item) => {
                const realIdx = items.findIndex((entry) => entry.id === item.id);
                const rankLabel = String(realIdx + 1).padStart(2, "0");
                const isDragging = draggingId === item.id;
                const isDragOver = dragOverId === item.id && draggingId !== item.id;

                return (
                  <tr
                    key={item.id}
                    draggable={canReorder}
                    onDragStart={() => {
                      if (canReorder) setDraggingId(item.id);
                    }}
                    onDragOver={(e) => {
                      if (!canReorder) return;
                      e.preventDefault();
                      if (dragOverId !== item.id) setDragOverId(item.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === item.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDrop(item.id);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    className={`group transition-colors ${
                      isDragging
                        ? "opacity-45 bg-purple-950/30"
                        : isDragOver
                          ? "bg-purple-950/40 ring-1 ring-inset ring-[#D50AE7]"
                          : "hover:bg-white/[0.03]"
                    }`}
                  >
                    {/* Order & Drag Handle */}
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2">
                        {canReorder ? (
                          <span
                            className="cursor-grab text-neutral-600 transition group-hover:text-purple-400 active:cursor-grabbing"
                            title="Drag to reorder"
                          >
                            <GripVertical className="h-4 w-4" />
                          </span>
                        ) : null}
                        <span className="font-mono text-xs font-semibold text-[#d8b4fe]">
                          #{rankLabel}
                        </span>
                      </div>
                    </td>

                    {/* Entry Thumbnail + Title + Subtitle */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {item.thumbnailUrl ? (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-black p-0.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.thumbnailUrl}
                              alt={item.title}
                              className={`h-full w-full rounded ${
                                item.thumbnailFit === "contain" ? "object-contain" : "object-cover"
                              }`}
                            />
                          </div>
                        ) : null}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold text-white">
                              {item.title}
                            </span>
                            {item.href ? (
                              <a
                                href={item.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[10px] text-purple-300 hover:text-white"
                                title={item.href}
                              >
                                {item.hrefLabel ?? "Link"}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : null}
                          </div>
                          {item.subtitle ? (
                            <p className="mt-0.5 truncate max-w-md text-xs text-neutral-400">
                              {item.subtitle}
                            </p>
                          ) : null}
                          {item.meta ? (
                            <p className="mt-0.5 truncate max-w-md font-mono text-[11px] text-[#f5d0fe]/80">
                              {item.meta}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    {/* Badge */}
                    <td className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">
                      {item.badge ? (
                        <span className="inline-flex rounded-full border border-purple-500/35 bg-purple-950/35 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#d8b4fe]">
                          {item.badge}
                        </span>
                      ) : (
                        <span className="text-xs text-neutral-600">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="hidden whitespace-nowrap px-4 py-3 md:table-cell">
                      {item.status ? (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                            item.status.active
                              ? "border-emerald-500/35 bg-emerald-950/40 text-emerald-300"
                              : "border-neutral-700 bg-neutral-900 text-neutral-400"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.status.active ? "bg-emerald-400" : "bg-neutral-500"
                            }`}
                          />
                          {item.status.label}
                        </span>
                      ) : (
                        <span className="text-xs text-neutral-600">—</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {canReorder ? (
                          <>
                            <button
                              type="button"
                              disabled={realIdx <= 0}
                              onClick={() => moveByIndex(realIdx, realIdx - 1)}
                              aria-label={`Move ${item.title} up`}
                              title="Move up"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-neutral-400 transition hover:border-purple-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={realIdx >= items.length - 1}
                              onClick={() => moveByIndex(realIdx, realIdx + 1)}
                              aria-label={`Move ${item.title} down`}
                              title="Move down"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-neutral-400 transition hover:border-purple-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : null}

                        {renderExtraActions ? renderExtraActions(item) : null}

                        {onEdit ? (
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            aria-label={`Edit ${item.title}`}
                            title="Edit"
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-white/[0.04] px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-200 transition hover:border-[#D50AE7] hover:bg-purple-950/50 hover:text-white"
                          >
                            <Pencil className="h-3 w-3" />
                            <span className="hidden sm:inline">Edit</span>
                          </button>
                        ) : null}

                        {onDelete ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Delete "${item.title}"?`)) {
                                void onDelete(item);
                              }
                            }}
                            aria-label={`Delete ${item.title}`}
                            title="Delete"
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/[0.02] text-neutral-500 transition hover:border-red-500/60 hover:bg-red-950/40 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
