"use client";

import { useState } from "react";
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Filter,
  Sparkles,
  Square,
} from "lucide-react";
import {
  REPORT_DATASETS,
  type ReportDatasetKey,
} from "@/lib/reports-config";

interface ReportsBuilderClientProps {
  counts: Record<ReportDatasetKey, number>;
  categories: Array<{ id: string; name: string }>;
}

const PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  title: string;
  datasets: ReportDatasetKey[];
}> = [
  {
    id: "everything",
    label: "Complete Master Workbook",
    description: "All 6 sheets: submissions, categories, suggestions, performers, signups & users.",
    title: "Denver Spotlight Complete Export",
    datasets: REPORT_DATASETS.map((d) => d.key),
  },
  {
    id: "submissions",
    label: "Awards Submissions + Categories",
    description: "Every artist submission with full form fields, IG handles, links & category tallies.",
    title: "Denver Spotlight Submissions Report",
    datasets: ["submissions", "categories"],
  },
  {
    id: "emails",
    label: "All Emails, Signups & Directory",
    description: "Deduplicated contact directory, waitlist signups & playlist pitches.",
    title: "Denver Spotlight Emails and Signups",
    datasets: ["all_users", "signups_emails"],
  },
  {
    id: "performers",
    label: "Performers, Sponsors & Inquiries",
    description: "All performer applications, sponsor leads, volunteers & contact messages.",
    title: "Denver Spotlight Performers and Inquiries",
    datasets: ["inquiries_performers", "category_suggestions"],
  },
];

export default function ReportsBuilderClient({
  counts,
  categories,
}: ReportsBuilderClientProps) {
  const [reportTitle, setReportTitle] = useState("Denver Spotlight Custom Report");
  const [selectedDatasets, setSelectedDatasets] = useState<ReportDatasetKey[]>(
    REPORT_DATASETS.map((d) => d.key),
  );
  const [columnsByDataset, setColumnsByDataset] = useState<Record<ReportDatasetKey, string[]>>(() =>
    Object.fromEntries(
      REPORT_DATASETS.map((d) => [d.key, d.columns.map((c) => c.key)]),
    ) as Record<ReportDatasetKey, string[]>,
  );
  const [expandedDataset, setExpandedDataset] = useState<ReportDatasetKey | null>("submissions");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryId, setCategoryId] = useState("all");
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleDataset = (key: ReportDatasetKey) => {
    setSelectedDatasets((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const toggleColumn = (datasetKey: ReportDatasetKey, colKey: string) => {
    setColumnsByDataset((prev) => {
      const current = prev[datasetKey] ?? [];
      const next = current.includes(colKey)
        ? current.filter((c) => c !== colKey)
        : [...current, colKey];
      return { ...prev, [datasetKey]: next };
    });
  };

  const setAllColumns = (datasetKey: ReportDatasetKey, all: boolean) => {
    const def = REPORT_DATASETS.find((d) => d.key === datasetKey);
    if (!def) return;
    setColumnsByDataset((prev) => ({
      ...prev,
      [datasetKey]: all ? def.columns.map((c) => c.key) : [],
    }));
  };

  const triggerDownload = async (override?: {
    title: string;
    datasets: ReportDatasetKey[];
  }) => {
    const datasetsToExport = override ? override.datasets : selectedDatasets;
    if (datasetsToExport.length === 0) {
      setError("Select at least one worksheet to export.");
      return;
    }

    setError(null);
    setDownloading(true);
    try {
      const res = await fetch("/api/backstage/excel-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportTitle: override ? override.title : reportTitle,
          datasets: datasetsToExport,
          columnsByDataset: override ? undefined : columnsByDataset,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          statusFilter,
          categoryId,
        }),
      });
      if (!res.ok) {
        throw new Error("Could not generate Excel workbook. Please try again.");
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? "denver-spotlight-report.xlsx";

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/40 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d8b4fe]">
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#D50AE7]" />
            Excel (.xlsx) Report Generator
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Custom Reports &amp; Excel Exports
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Build custom multi-sheet Excel workbooks covering submissions, categories, submitters, signup emails, and every form field.
          </p>
        </div>

        <a
          href="/api/backstage/excel-report"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9333ea] to-[#D50AE7] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(213,10,231,0.4)] transition hover:brightness-110"
        >
          <Download className="h-4 w-4" />
          1-Click Export Everything (.xlsx)
        </a>
      </div>

      {/* Quick Presets */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={downloading}
            onClick={() => void triggerDownload({ title: preset.title, datasets: preset.datasets })}
            className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-white/10 bg-neutral-950/90 p-4 text-left transition hover:border-[#D50AE7]/60 hover:bg-purple-950/20 disabled:opacity-50"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <Sparkles className="h-4 w-4 text-[#D50AE7]" />
                <Download className="h-3.5 w-3.5 text-neutral-500 transition group-hover:text-white" />
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-white">{preset.label}</h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-400">{preset.description}</p>
            </div>
            <span className="mt-3 font-mono text-[10px] uppercase tracking-wider text-[#d8b4fe]">
              Instant .xlsx Download →
            </span>
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {/* Custom Builder Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Datasets & Column Picker */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-neutral-300">
              1. Select Worksheets &amp; Columns ({selectedDatasets.length} / {REPORT_DATASETS.length})
            </h2>
            <div className="flex gap-2 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedDatasets(REPORT_DATASETS.map((d) => d.key))}
                className="cursor-pointer text-purple-300 hover:text-white"
              >
                Select All
              </button>
              <span className="text-neutral-600">·</span>
              <button
                type="button"
                onClick={() => setSelectedDatasets([])}
                className="cursor-pointer text-neutral-400 hover:text-white"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {REPORT_DATASETS.map((ds) => {
              const isSelected = selectedDatasets.includes(ds.key);
              const isExpanded = expandedDataset === ds.key;
              const selectedCols = columnsByDataset[ds.key] ?? [];

              return (
                <div
                  key={ds.key}
                  className={`overflow-hidden rounded-2xl border transition ${
                    isSelected
                      ? "border-purple-500/45 bg-neutral-950/95"
                      : "border-white/10 bg-black/60 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleDataset(ds.key)}
                      className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                    >
                      {isSelected ? (
                        <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#D50AE7]" />
                      ) : (
                        <Square className="mt-0.5 h-5 w-5 shrink-0 text-neutral-500" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white">{ds.title}</span>
                          <span className="rounded-full border border-purple-500/35 bg-purple-950/40 px-2 py-0.5 font-mono text-[10px] text-[#d8b4fe]">
                            {counts[ds.key] ?? 0} rows
                          </span>
                          <span className="font-mono text-[10px] text-neutral-500">
                            {selectedCols.length}/{ds.columns.length} cols
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-neutral-400">{ds.description}</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedDataset(isExpanded ? null : ds.key)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-neutral-300 hover:border-purple-400 hover:text-white"
                    >
                      Fields
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  {isExpanded ? (
                    <div className="border-t border-white/10 bg-black/50 p-4">
                      <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                        <span>Choose columns for &ldquo;{ds.sheetName}&rdquo; tab</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setAllColumns(ds.key, true)}
                            className="cursor-pointer text-purple-300 hover:text-white"
                          >
                            All
                          </button>
                          <span>·</span>
                          <button
                            type="button"
                            onClick={() => setAllColumns(ds.key, false)}
                            className="cursor-pointer text-neutral-400 hover:text-white"
                          >
                            None
                          </button>
                        </div>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                        {ds.columns.map((col) => {
                          const checked = selectedCols.includes(col.key);
                          return (
                            <label
                              key={col.key}
                              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                                checked
                                  ? "border-purple-500/50 bg-purple-950/35 text-white"
                                  : "border-white/10 bg-neutral-950 text-neutral-400 hover:border-white/25"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleColumn(ds.key, col.key)}
                                className="h-3.5 w-3.5 rounded accent-[#D50AE7]"
                              />
                              <span className="truncate">{col.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Filters & Generate */}
        <div className="space-y-4 lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-2xl border border-purple-500/30 bg-neutral-950/95 p-5 shadow-xl">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-[#D50AE7]" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-white">
                2. Filters &amp; Export
              </h2>
            </div>

            <div className="space-y-1.5">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                Report / File Title
              </label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="w-full rounded-lg border border-neutral-800 bg-black px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  From Date
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-black px-2.5 py-2 text-xs text-white outline-none focus:border-purple-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  To Date
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-black px-2.5 py-2 text-xs text-white outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                Submission Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-neutral-800 bg-black px-3 py-2 text-xs text-white outline-none focus:border-purple-500"
              >
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="needs_info">Needs Info</option>
                <option value="finalist">Finalist</option>
                <option value="rejected">Not Selected</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                Filter Submissions by Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-neutral-800 bg-black px-3 py-2 text-xs text-white outline-none focus:border-purple-500"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={downloading || selectedDatasets.length === 0}
              onClick={() => void triggerDownload()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9333ea] to-[#D50AE7] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(213,10,231,0.4)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <FileSpreadsheet className="h-4 w-4" />
              {downloading ? "Building Excel Workbook..." : "Download Custom Excel (.xlsx)"}
            </button>

            <p className="text-[11px] leading-relaxed text-neutral-500">
              Exports a multi-sheet <code className="text-purple-300">.xlsx</code> workbook with a Summary cover sheet, frozen headers, and auto-filters ready for Excel or Google Sheets.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
