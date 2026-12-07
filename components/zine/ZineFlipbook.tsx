"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useReducedMotion } from "motion/react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export interface ZineFlipbookProps {
  title: string;
  coverUrl: string;
  imagePages: string[];
  pdfUrl?: string;
  preferPdf?: boolean;
}

interface FlipState {
  dir: "next" | "prev";
  fromIndex: number;
  toIndex: number;
  active: boolean;
}

interface SpreadPair {
  left: string | null;
  right: string | null;
  leftNum: number | null;
  rightNum: number | null;
}

const FLIP_DURATION_MS = 680;

function getSpreadPair(pages: string[], spreadIdx: number): SpreadPair {
  if (pages.length === 0) {
    return { left: null, right: null, leftNum: null, rightNum: null };
  }
  if (spreadIdx <= 0) {
    return {
      left: null,
      right: pages[0] ?? null,
      leftNum: null,
      rightNum: 1,
    };
  }
  const leftIdx = spreadIdx * 2 - 1;
  const rightIdx = spreadIdx * 2;
  return {
    left: pages[leftIdx] ?? null,
    right: pages[rightIdx] ?? null,
    leftNum: pages[leftIdx] ? leftIdx + 1 : null,
    rightNum: pages[rightIdx] ? rightIdx + 1 : null,
  };
}

function pageIndexToSpread(pageIdx: number): number {
  if (pageIdx <= 0) return 0;
  return Math.floor((pageIdx + 1) / 2);
}

interface PdfBookState {
  url: string | null;
  pages: string[];
  totalPages: number;
  aspectRatio: number | null;
  loading: boolean;
  error: string | null;
}

const EMPTY_PDF_STATE: PdfBookState = {
  url: null,
  pages: [],
  totalPages: 0,
  aspectRatio: null,
  loading: false,
  error: null,
};

/**
 * Renders every page of a remote PDF directly in the browser using Mozilla pdfjs-dist.
 * Streams pages progressively so the cover & first spreads open immediately.
 */
function usePdfBookPages(pdfUrl: string | undefined, enabled: boolean) {
  const [state, setState] = useState<PdfBookState>(EMPTY_PDF_STATE);

  useEffect(() => {
    if (!enabled || !pdfUrl) return;

    let cancelled = false;
    const createdUrls: string[] = [];
    const targetUrl = pdfUrl;

    async function loadPdf() {
      await Promise.resolve();
      if (cancelled) return;

      setState({
        url: targetUrl,
        pages: [],
        totalPages: 0,
        aspectRatio: null,
        loading: true,
        error: null,
      });

      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        let doc;
        let activeTask: { destroy: () => Promise<void> } | null = null;
        try {
          const loadingTask = pdfjs.getDocument({
            url: targetUrl,
            cMapPacked: true,
          });
          activeTask = loadingTask;
          doc = await loadingTask.promise;
        } catch {
          // Fallback: fetch bytes directly if range requests or streaming fail
          const res = await fetch(targetUrl);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const buf = await res.arrayBuffer();
          const fallbackTask = pdfjs.getDocument({ data: new Uint8Array(buf) });
          activeTask = fallbackTask;
          doc = await fallbackTask.promise;
        }

        if (cancelled) {
          void activeTask?.destroy();
          return;
        }

        const numPages = doc.numPages;
        let detectedAspect: number | null = null;
        setState((prev) => ({ ...prev, url: targetUrl, totalPages: numPages }));

        const rendered: string[] = [];
        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          if (cancelled) break;
          const page = await doc.getPage(pageNum);
          if (cancelled) break;

          const baseViewport = page.getViewport({ scale: 1 });
          if (pageNum === 1 && baseViewport.height > 0) {
            detectedAspect = baseViewport.width / baseViewport.height;
          }

          // Target crisp ~1350px on the longest edge for legible zine typography
          const maxDim = Math.max(baseViewport.width, baseViewport.height);
          const scale = Math.min(2.2, Math.max(1.15, 1350 / Math.max(1, maxDim)));
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);

          const ctx = canvas.getContext("2d", { alpha: false });
          if (ctx) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          await page.render({
            canvas,
            canvasContext: ctx ?? undefined,
            viewport,
          }).promise;

          if (cancelled) break;

          const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob(
              (b) => {
                if (b) {
                  resolve(b);
                } else {
                  canvas.toBlob((jb) => resolve(jb), "image/jpeg", 0.9);
                }
              },
              "image/webp",
              0.9,
            );
          });

          const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL("image/jpeg", 0.9);
          if (blob) createdUrls.push(url);
          rendered.push(url);

          // Release canvas memory promptly
          canvas.width = 0;
          canvas.height = 0;

          // Flush cover + initial spreads immediately, then every 2 pages
          if (pageNum <= 4 || pageNum % 2 === 0 || pageNum === numPages) {
            const snapshot = [...rendered];
            const stillLoading = pageNum < 2 && pageNum < numPages;
            setState({
              url: targetUrl,
              pages: snapshot,
              totalPages: numPages,
              aspectRatio: detectedAspect,
              loading: stillLoading,
              error: null,
            });
          }
        }

        if (!cancelled) {
          setState((prev) => ({ ...prev, loading: false }));
        }
        void activeTask?.destroy();
      } catch (err) {
        if (!cancelled) {
          console.error("[ZineFlipbook] PDF render error:", err);
          setState({
            url: targetUrl,
            pages: [],
            totalPages: 0,
            aspectRatio: null,
            loading: false,
            error: "Could not render PDF pages in browser; showing available spreads instead.",
          });
        }
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      for (const u of createdUrls) {
        URL.revokeObjectURL(u);
      }
    };
  }, [pdfUrl, enabled]);

  if (!enabled || !pdfUrl || state.url !== pdfUrl) {
    return {
      pages: [],
      totalPages: 0,
      aspectRatio: null,
      loading: Boolean(enabled && pdfUrl),
      error: null,
    };
  }

  return state;
}

export default function ZineFlipbook({
  title,
  coverUrl,
  imagePages,
  pdfUrl,
  preferPdf = true,
}: ZineFlipbookProps) {
  const prefersReduced = useReducedMotion();
  const hasPdf = Boolean(pdfUrl && pdfUrl.toLowerCase().includes(".pdf"));
  const hasMultipleImageSpreads = imagePages.length > 1;

  const [sourceMode, setSourceMode] = useState<"pdf" | "images">(
    hasPdf && preferPdf ? "pdf" : "images",
  );
  const [userLayoutPref, setUserLayoutPref] = useState<"auto" | "book" | "single">("auto");
  const [isDesktop, setIsDesktop] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [imageAspect, setImageAspect] = useState<number>(0.72);

  // Track desktop vs mobile for automatic 2-page spread vs single-page layout
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const pdfState = usePdfBookPages(pdfUrl, hasPdf && sourceMode === "pdf");

  // Active ordered pages list
  const pages = useMemo(() => {
    if (sourceMode === "pdf" && hasPdf && !pdfState.error) {
      if (pdfState.pages.length > 0) return pdfState.pages;
      return coverUrl ? [coverUrl] : imagePages;
    }
    return imagePages.length > 0 ? imagePages : coverUrl ? [coverUrl] : [];
  }, [sourceMode, hasPdf, pdfState.error, pdfState.pages, coverUrl, imagePages]);

  const activeAspect =
    sourceMode === "pdf" && pdfState.aspectRatio
      ? pdfState.aspectRatio
      : imageAspect;

  // Wide landscape pages (>1.25) look best in single-spread mode by default
  const isTwoPageBook = useMemo(() => {
    if (!isDesktop) return false;
    if (userLayoutPref === "book") return true;
    if (userLayoutPref === "single") return false;
    return activeAspect <= 1.25 && pages.length > 1;
  }, [isDesktop, userLayoutPref, activeAspect, pages.length]);

  const totalPositions = isTwoPageBook
    ? Math.floor(pages.length / 2) + 1
    : Math.max(1, pages.length);

  const [position, setPosition] = useState<number>(0);
  const [flip, setFlip] = useState<FlipState | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const dragStartXRef = useRef<number | null>(null);
  const dragMovedRef = useRef<boolean>(false);

  // Clamp position if pages/layout change
  const safePosition = Math.min(position, Math.max(0, totalPositions - 1));

  const handleSwitchSource = useCallback((next: "pdf" | "images") => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    setFlip(null);
    setPosition(0);
    setSourceMode(next);
  }, []);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  const triggerFlip = useCallback(
    (dir: "next" | "prev") => {
      if (flip) return;
      const target = dir === "next" ? safePosition + 1 : safePosition - 1;
      if (target < 0 || target >= totalPositions) return;

      if (prefersReduced) {
        setPosition(target);
        return;
      }

      setFlip({ dir, fromIndex: safePosition, toIndex: target, active: false });

      // Two animation frames guarantee initial 0deg transform paints before transitioning
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlip((prev) => (prev ? { ...prev, active: true } : null));
        });
      });

      flipTimerRef.current = window.setTimeout(() => {
        setPosition(target);
        setFlip(null);
        flipTimerRef.current = null;
      }, FLIP_DURATION_MS + 20);
    },
    [flip, safePosition, totalPositions, prefersReduced],
  );

  const goNext = useCallback(() => triggerFlip("next"), [triggerFlip]);
  const goPrev = useCallback(() => triggerFlip("prev"), [triggerFlip]);

  const jumpToPage = useCallback(
    (pageIdx: number) => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = null;
      }
      setFlip(null);
      const targetPos = isTwoPageBook ? pageIndexToSpread(pageIdx) : pageIdx;
      setPosition(Math.max(0, Math.min(totalPositions - 1, targetPos)));
    },
    [isTwoPageBook, totalPositions],
  );

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "Escape" && isFullscreen) {
        e.preventDefault();
        setIsFullscreen(false);
        setZoom(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, isFullscreen]);

  // Lock body scroll in fullscreen reading mode
  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isFullscreen]);

  // Drag / swipe to turn pages
  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragStartXRef.current = e.clientX;
    dragMovedRef.current = false;
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    if (Math.abs(e.clientX - dragStartXRef.current) > 12) {
      dragMovedRef.current = true;
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const delta = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(delta) >= 48) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const canGoPrev = safePosition > 0 && !flip;
  const canGoNext = safePosition < totalPositions - 1 && !flip;

  // Spread pairs for current & flipping views
  const currentSpread = useMemo(
    () => getSpreadPair(pages, safePosition),
    [pages, safePosition],
  );
  const targetSpread = useMemo(
    () => (flip ? getSpreadPair(pages, flip.toIndex) : null),
    [pages, flip],
  );

  // Underlay pages during a 2-page flip
  const baseLeftUrl =
    flip && targetSpread
      ? flip.dir === "next"
        ? currentSpread.left
        : targetSpread.left
      : currentSpread.left;
  const baseRightUrl =
    flip && targetSpread
      ? flip.dir === "next"
        ? targetSpread.right
        : currentSpread.right
      : currentSpread.right;

  // Determine closed-cover horizontal centering offset for authentic book feel
  const visualSpreadForOffset =
    flip && flip.active && targetSpread ? targetSpread : currentSpread;
  const isClosedFront = Boolean(!visualSpreadForOffset.left && visualSpreadForOffset.right);
  const isClosedBack = Boolean(visualSpreadForOffset.left && !visualSpreadForOffset.right);
  const bookShiftX = !isTwoPageBook
    ? "0%"
    : isClosedFront
      ? "-25%"
      : isClosedBack
        ? "25%"
        : "0%";

  // Human-readable page counter label
  const totalDisplayPages = Math.max(pages.length, pdfState.totalPages);
  const statusLabel = useMemo(() => {
    if (pages.length === 0) return "Loading…";
    if (!isTwoPageBook) {
      return `Page ${safePosition + 1} of ${totalDisplayPages}`;
    }
    if (currentSpread.leftNum && currentSpread.rightNum) {
      return `Pages ${currentSpread.leftNum}–${currentSpread.rightNum} of ${totalDisplayPages}`;
    }
    if (currentSpread.rightNum === 1) {
      return `Front Cover · ${totalDisplayPages} Pages`;
    }
    if (currentSpread.leftNum === pages.length) {
      return `Back Cover · Page ${currentSpread.leftNum} of ${totalDisplayPages}`;
    }
    const p = currentSpread.leftNum ?? currentSpread.rightNum ?? 1;
    return `Page ${p} of ${totalDisplayPages}`;
  }, [pages.length, isTwoPageBook, safePosition, totalDisplayPages, currentSpread]);

  // Compute clamped page aspect for container sizing
  const clampedPageAspect = Math.min(1.6, Math.max(0.58, activeAspect));
  const stageAspectStyle: CSSProperties = isTwoPageBook
    ? { aspectRatio: `${(clampedPageAspect * 2).toFixed(3)} / 1` }
    : { aspectRatio: `${clampedPageAspect.toFixed(3)} / 1` };

  // Paper stack shadow thickness proportional to pages on left & right
  const leftStackCount = isTwoPageBook ? Math.min(6, safePosition) : 0;
  const rightStackCount = isTwoPageBook
    ? Math.min(6, Math.max(0, totalPositions - 1 - safePosition))
    : 0;

  const isStreamingPdf =
    sourceMode === "pdf" &&
    hasPdf &&
    !pdfState.error &&
    pdfState.totalPages > 0 &&
    pdfState.pages.length < pdfState.totalPages;

  const renderBookStage = (fullscreenMode: boolean) => (
    <div
      className={`relative flex flex-col ${
        fullscreenMode
          ? "h-full w-full justify-between bg-black/95 p-4 sm:p-8"
          : "overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-neutral-950 via-[#07050c] to-black shadow-2xl"
      }`}
    >
      {/* Top Reader Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/70 px-4 py-2.5 backdrop-blur-md ${
          fullscreenMode ? "rounded-xl border" : ""
        }`}
      >
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-4 w-4 text-[#D50AE7]" />
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#d8b4fe]">
            {statusLabel}
          </span>
          {pdfState.loading || isStreamingPdf ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/35 bg-purple-950/50 px-2.5 py-0.5 font-mono text-[10px] text-purple-200">
              <Loader2 className="h-3 w-3 animate-spin text-[#D50AE7]" />
              {pdfState.totalPages > 0
                ? `Rendering ${pdfState.pages.length}/${pdfState.totalPages}`
                : "Opening PDF…"}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* PDF vs Image Spreads Toggle (when both exist) */}
          {hasPdf && hasMultipleImageSpreads ? (
            <div className="flex items-center rounded-full border border-white/15 bg-black/80 p-0.5">
              <button
                type="button"
                onClick={() => handleSwitchSource("pdf")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
                  sourceMode === "pdf"
                    ? "bg-[#D50AE7] font-semibold text-white"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                <FileText className="h-3 w-3" />
                PDF Book
              </button>
              <button
                type="button"
                onClick={() => handleSwitchSource("images")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
                  sourceMode === "images"
                    ? "bg-[#D50AE7] font-semibold text-white"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                <Layers className="h-3 w-3" />
                Spreads
              </button>
            </div>
          ) : null}

          {/* 2-Page Spread vs Single Page Toggle on desktop */}
          {isDesktop && pages.length > 1 ? (
            <button
              type="button"
              onClick={() => {
                setFlip(null);
                setUserLayoutPref(isTwoPageBook ? "single" : "book");
              }}
              className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-neutral-300 transition hover:border-[#a855f7] hover:text-white"
              title="Switch between 2-page book spread and single page"
            >
              {isTwoPageBook ? "Single Page" : "2-Page Book"}
            </button>
          ) : null}

          {/* Zoom controls in fullscreen */}
          {fullscreenMode ? (
            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-1.5 py-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                disabled={zoom <= 1}
                className="cursor-pointer p-1 text-neutral-300 hover:text-white disabled:opacity-35"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-[10px] text-neutral-300 w-9 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.25).toFixed(2))))}
                disabled={zoom >= 1.75}
                className="cursor-pointer p-1 text-neutral-300 hover:text-white disabled:opacity-35"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          {safePosition > 0 ? (
            <button
              type="button"
              onClick={() => jumpToPage(0)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-neutral-300 transition hover:border-[#a855f7] hover:text-white"
              title="Back to Front Cover"
            >
              <RotateCcw className="h-3 w-3" />
              Cover
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setIsFullscreen((prev) => !prev);
              setZoom(1);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-purple-500/40 bg-purple-950/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#d8b4fe] transition hover:bg-purple-800/50 hover:text-white"
            aria-label={fullscreenMode ? "Exit fullscreen" : "Fullscreen reading mode"}
          >
            {fullscreenMode ? (
              <>
                <Minimize2 className="h-3 w-3" />
                Exit
              </>
            ) : (
              <>
                <Maximize2 className="h-3 w-3" />
                Fullscreen
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive 3D Book Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`relative flex flex-1 select-none items-center justify-center overflow-auto px-4 py-6 sm:px-10 sm:py-9 ${
          fullscreenMode ? "min-h-0" : "min-h-[420px] sm:min-h-[540px]"
        }`}
        style={{ touchAction: "pan-y" }}
      >
        {/* Ambient cosmic spotlight under the physical book */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(213,10,231,0.16)_0%,rgba(147,51,234,0.06)_42%,transparent_72%)]"
        />

        {/* Hidden aspect probe for non-PDF image spreads */}
        {sourceMode === "images" && pages[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pages[0]}
            alt=""
            aria-hidden="true"
            className="pointer-events-none fixed h-0 w-0 opacity-0"
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                setImageAspect(img.naturalWidth / img.naturalHeight);
              }
            }}
          />
        ) : null}

        {/* 3D Perspective Viewport */}
        <div
          className="relative mx-auto flex w-full items-center justify-center"
          style={{
            perspective: "2400px",
            maxWidth: fullscreenMode ? `${Math.round(1120 * zoom)}px` : "820px",
            transition: "max-width 250ms ease",
          }}
        >
          {isTwoPageBook ? (
            /* ── 2-PAGE OPEN BOOK SPREAD WITH TRUE 3D LEAF TURN ── */
            <div
              className="relative w-full"
              style={{
                ...stageAspectStyle,
                maxHeight: fullscreenMode ? "76vh" : "560px",
                transform: `translateX(${bookShiftX})`,
                transition: `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.645, 0.045, 0.355, 1)`,
                transformStyle: "preserve-3d",
              }}
            >
              {/* Soft grounded desk shadow beneath the book */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-5 left-[4%] right-[4%] h-8 rounded-full bg-black/80 blur-xl transition-all duration-500"
                style={{
                  left: isClosedFront ? "52%" : "4%",
                  right: isClosedBack ? "52%" : "4%",
                }}
              />

              {/* LEFT HALF (Static Underlay) */}
              <div
                onClick={() => {
                  if (!dragMovedRef.current && canGoPrev) goPrev();
                }}
                className={`group/left absolute inset-y-0 left-0 w-1/2 overflow-hidden rounded-l-md ${
                  baseLeftUrl ? "bg-[#0d0b12]" : "pointer-events-none bg-transparent"
                } ${canGoPrev && baseLeftUrl ? "cursor-pointer" : ""}`}
                style={{
                  boxShadow: baseLeftUrl
                    ? `${Array.from({ length: leftStackCount }, (_, i) => `-${(i + 1) * 2}px 0 0 rgba(216,180,254,${0.18 - i * 0.025})`).join(", ")}${leftStackCount > 0 ? ", " : ""}-12px 18px 36px rgba(0,0,0,0.65)`
                    : "none",
                }}
              >
                {baseLeftUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={baseLeftUrl}
                      alt={`${title} — Page ${currentSpread.leftNum ?? ""}`}
                      draggable={false}
                      className="h-full w-full object-contain bg-neutral-950"
                    />
                    {/* Inner spine gutter crease shadow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-black/55 via-black/20 to-transparent"
                    />
                    {/* Subtle paper border */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-l-md ring-1 ring-inset ring-white/10"
                    />
                    {/* Interactive Bottom-Left Page Corner Curl Hint */}
                    {canGoPrev ? (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-0 h-14 w-14 origin-bottom-left opacity-0 transition-all duration-300 group-hover/left:opacity-100"
                        style={{
                          background:
                            "linear-gradient(45deg, rgba(213,10,231,0.35) 0%, rgba(255,255,255,0.28) 46%, rgba(0,0,0,0.35) 50%, transparent 55%)",
                        }}
                      />
                    ) : null}
                  </>
                ) : null}
              </div>

              {/* RIGHT HALF (Static Underlay) */}
              <div
                onClick={() => {
                  if (!dragMovedRef.current && canGoNext) goNext();
                }}
                className={`group/right absolute inset-y-0 right-0 w-1/2 overflow-hidden rounded-r-md ${
                  baseRightUrl ? "bg-[#0d0b12]" : "pointer-events-none bg-transparent"
                } ${canGoNext && baseRightUrl ? "cursor-pointer" : ""}`}
                style={{
                  boxShadow: baseRightUrl
                    ? `${Array.from({ length: rightStackCount }, (_, i) => `${(i + 1) * 2}px 0 0 rgba(216,180,254,${0.18 - i * 0.025})`).join(", ")}${rightStackCount > 0 ? ", " : ""}12px 18px 36px rgba(0,0,0,0.65)`
                    : "none",
                }}
              >
                {baseRightUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={baseRightUrl}
                      alt={`${title} — Page ${currentSpread.rightNum ?? ""}`}
                      draggable={false}
                      className="h-full w-full object-contain bg-neutral-950"
                    />
                    {/* Inner spine gutter crease shadow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-black/55 via-black/20 to-transparent"
                    />
                    {/* Cast shadow from lifting forward leaf */}
                    {flip?.dir === "next" ? (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent transition-opacity"
                        style={{
                          transitionDuration: `${FLIP_DURATION_MS}ms`,
                          opacity: flip.active ? 0 : 0.75,
                        }}
                      />
                    ) : null}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-r-md ring-1 ring-inset ring-white/10"
                    />
                    {/* Interactive Bottom-Right Page Corner Curl Hint */}
                    {canGoNext ? (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 h-14 w-14 origin-bottom-right opacity-0 transition-all duration-300 group-hover/right:opacity-100"
                        style={{
                          background:
                            "linear-gradient(-45deg, rgba(213,10,231,0.35) 0%, rgba(255,255,255,0.28) 46%, rgba(0,0,0,0.35) 50%, transparent 55%)",
                        }}
                      />
                    ) : null}
                  </>
                ) : null}
              </div>

              {/* Center Spine Binding Seam */}
              {!isClosedFront && !isClosedBack ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-3 -translate-x-1/2 bg-gradient-to-r from-black/40 via-white/10 to-black/40"
                />
              ) : null}

              {/* ── 3D TURNING PAGE LEAF (FORWARD: RIGHT -> LEFT) ── */}
              {flip && flip.dir === "next" && targetSpread ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-1/2"
                  style={{
                    transformOrigin: "left center",
                    transformStyle: "preserve-3d",
                    transform: flip.active ? "rotateY(-180deg)" : "rotateY(0deg)",
                    transition: `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.645, 0.045, 0.355, 1)`,
                  }}
                >
                  {/* Front of lifting sheet (current right page) */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-r-md bg-neutral-950 shadow-2xl"
                    style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
                  >
                    {currentSpread.right ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={currentSpread.right}
                        alt=""
                        draggable={false}
                        className="h-full w-full object-contain bg-neutral-950"
                      />
                    ) : null}
                    {/* Spine shadow + turning light sweep */}
                    <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-black/55 via-black/15 to-transparent" />
                    <div
                      className="absolute inset-0 bg-gradient-to-l from-black/45 via-white/10 to-transparent transition-opacity"
                      style={{
                        transitionDuration: `${FLIP_DURATION_MS}ms`,
                        opacity: flip.active ? 0.9 : 0,
                      }}
                    />
                  </div>

                  {/* Back of turning sheet (next left page) */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-l-md bg-neutral-950 shadow-2xl"
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    {targetSpread.left ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={targetSpread.left}
                        alt=""
                        draggable={false}
                        className="h-full w-full object-contain bg-neutral-950"
                      />
                    ) : null}
                    <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-black/55 via-black/15 to-transparent" />
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-black/35 via-white/10 to-transparent transition-opacity"
                      style={{
                        transitionDuration: `${FLIP_DURATION_MS}ms`,
                        opacity: flip.active ? 0 : 0.85,
                      }}
                    />
                  </div>
                </div>
              ) : null}

              {/* ── 3D TURNING PAGE LEAF (BACKWARD: LEFT -> RIGHT) ── */}
              {flip && flip.dir === "prev" && targetSpread ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2"
                  style={{
                    transformOrigin: "right center",
                    transformStyle: "preserve-3d",
                    transform: flip.active ? "rotateY(180deg)" : "rotateY(0deg)",
                    transition: `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.645, 0.045, 0.355, 1)`,
                  }}
                >
                  {/* Front of lifting sheet (current left page) */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-l-md bg-neutral-950 shadow-2xl"
                    style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
                  >
                    {currentSpread.left ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={currentSpread.left}
                        alt=""
                        draggable={false}
                        className="h-full w-full object-contain bg-neutral-950"
                      />
                    ) : null}
                    <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-black/55 via-black/15 to-transparent" />
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-black/45 via-white/10 to-transparent transition-opacity"
                      style={{
                        transitionDuration: `${FLIP_DURATION_MS}ms`,
                        opacity: flip.active ? 0.9 : 0,
                      }}
                    />
                  </div>

                  {/* Back of turning sheet (previous right page) */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-r-md bg-neutral-950 shadow-2xl"
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    {targetSpread.right ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={targetSpread.right}
                        alt=""
                        draggable={false}
                        className="h-full w-full object-contain bg-neutral-950"
                      />
                    ) : null}
                    <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-black/55 via-black/15 to-transparent" />
                    <div
                      className="absolute inset-0 bg-gradient-to-l from-black/35 via-white/10 to-transparent transition-opacity"
                      style={{
                        transitionDuration: `${FLIP_DURATION_MS}ms`,
                        opacity: flip.active ? 0 : 0.85,
                      }}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            /* ── SINGLE-PAGE 3D BOOK FLIP (MOBILE OR WIDE LANDSCAPE SPREADS) ── */
            <div
              className="relative mx-auto w-full"
              style={{
                ...stageAspectStyle,
                maxWidth: activeAspect > 1.25 ? "820px" : "460px",
                maxHeight: fullscreenMode ? "76vh" : "560px",
                transformStyle: "preserve-3d",
              }}
            >
              {/* Underlying page */}
              <div
                onClick={(e) => {
                  if (dragMovedRef.current) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const isRight = e.clientX - rect.left >= rect.width / 2;
                  if (isRight && canGoNext) goNext();
                  else if (!isRight && canGoPrev) goPrev();
                }}
                className="relative h-full w-full cursor-pointer overflow-hidden rounded-lg border border-white/15 bg-neutral-950 shadow-[0_22px_50px_rgba(0,0,0,0.85)]"
              >
                {pages[flip ? (flip.dir === "next" ? flip.toIndex : flip.fromIndex) : safePosition] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={
                      pages[
                        flip ? (flip.dir === "next" ? flip.toIndex : flip.fromIndex) : safePosition
                      ]
                    }
                    alt={`${title} — Page ${safePosition + 1}`}
                    draggable={false}
                    className="h-full w-full object-contain bg-neutral-950"
                  />
                ) : null}
                {/* Spine crease */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-black/50 to-transparent"
                />
              </div>

              {/* Animated turning leaf hinged on the left spine */}
              {flip ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-lg border border-white/15 bg-neutral-950 shadow-2xl"
                  style={{
                    transformOrigin: "left center",
                    transform:
                      flip.dir === "next"
                        ? flip.active
                          ? "rotateY(-112deg)"
                          : "rotateY(0deg)"
                        : flip.active
                          ? "rotateY(0deg)"
                          : "rotateY(-112deg)",
                    opacity:
                      flip.dir === "next" ? (flip.active ? 0 : 1) : flip.active ? 1 : 0,
                    transition: `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.645, 0.045, 0.355, 1), opacity ${Math.round(FLIP_DURATION_MS * 0.85)}ms ease`,
                  }}
                >
                  {pages[flip.dir === "next" ? flip.fromIndex : flip.toIndex] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pages[flip.dir === "next" ? flip.fromIndex : flip.toIndex]}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-contain bg-neutral-950"
                    />
                  ) : null}
                  <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/55 to-transparent" />
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Floating Prev / Next Page Turn Arrows (desktop; mobile uses swipe + larger bottom controls) */}
        {totalPositions > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              disabled={!canGoPrev}
              className="hidden sm:flex absolute left-4 top-1/2 z-30 -translate-y-1/2 cursor-pointer rounded-full border border-white/20 bg-black/75 p-3 text-white backdrop-blur-md transition hover:scale-105 hover:border-[#D50AE7] hover:bg-purple-950/70 disabled:cursor-not-allowed disabled:opacity-25"
              aria-label="Turn to previous page"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={!canGoNext}
              className="hidden sm:flex absolute right-4 top-1/2 z-30 -translate-y-1/2 cursor-pointer rounded-full border border-white/20 bg-black/75 p-3 text-white backdrop-blur-md transition hover:scale-105 hover:border-[#D50AE7] hover:bg-purple-950/70 disabled:cursor-not-allowed disabled:opacity-25"
              aria-label="Turn to next page"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}
      </div>

      {/* Subtle Error Notice if PDF fell back to images */}
      {pdfState.error ? (
        <div className="border-t border-white/10 bg-purple-950/30 px-4 py-2 text-center font-mono text-[11px] text-purple-200">
          {pdfState.error}
        </div>
      ) : null}

      {/* Bottom Hint Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/70 px-4 py-3 text-[11px] text-neutral-400">
        <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 sm:text-[11px]">
          <span className="sm:hidden">Swipe or tap Prev / Next to flip</span>
          <span className="hidden sm:inline">Click a page, drag, or use &larr; / &rarr; keys to flip</span>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={!canGoPrev}
            className="cursor-pointer rounded-lg border border-white/15 px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider text-neutral-200 transition hover:border-[#a855f7] disabled:cursor-not-allowed disabled:opacity-30 sm:px-3 sm:py-1.5"
          >
            &larr; Prev
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={!canGoNext}
            className="cursor-pointer rounded-lg border border-white/15 bg-purple-950/40 px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider text-[#d8b4fe] transition hover:border-[#D50AE7] hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:px-3 sm:py-1.5"
          >
            Next &rarr;
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {renderBookStage(false)}

      {/* Thumbnail Strip */}
      {pages.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {pages.map((p, idx) => {
            const isActive = isTwoPageBook
              ? currentSpread.leftNum === idx + 1 || currentSpread.rightNum === idx + 1
              : safePosition === idx;
            return (
              <button
                key={`${idx}-${p.slice(-18)}`}
                type="button"
                onClick={() => jumpToPage(idx)}
                className={`group relative h-16 w-14 shrink-0 cursor-pointer overflow-hidden rounded-md border bg-neutral-950 transition sm:h-20 sm:w-16 ${
                  isActive
                    ? "border-[#D50AE7] ring-2 ring-[#D50AE7]/40"
                    : "border-white/10 opacity-60 hover:border-purple-400/50 hover:opacity-100"
                }`}
                title={`Jump to page ${idx + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p}
                  alt={`Page ${idx + 1} thumbnail`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 px-1 font-mono text-[9px] text-neutral-200">
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Fullscreen Flipbook Overlay */}
      {isFullscreen ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} fullscreen flipbook`}
        >
          {renderBookStage(true)}
        </div>
      ) : null}
    </div>
  );
}
