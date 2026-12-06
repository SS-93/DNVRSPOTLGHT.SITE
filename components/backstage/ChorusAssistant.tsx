"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  ArrowDown02Icon,
  ArrowUp02Icon,
  CheckListIcon,
  FileSearchIcon,
  GitPullRequestIcon,
  SparklesIcon,
  Cancel01Icon,
  Clock01Icon,
  PlusSignIcon,
  Message01Icon,
} from "@hugeicons/core-free-icons";
import { chatWithChorusAction } from "@/lib/actions/chorus";

const cx = (...c: (string | false | null | undefined)[]) =>
  c.filter(Boolean).join(" ");

const text1 = "text-neutral-100";
const text2 = "text-neutral-100/80";
const text3 = "text-neutral-100/60";
const typeBodySm = "text-[13px]/[18px] font-normal";
const focusRingInset =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-purple-500";
const primaryButton =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 active:scale-95 disabled:cursor-not-allowed bg-purple-600 text-white hover:not-disabled:bg-purple-500 disabled:opacity-40 disabled:shadow-none shadow-[0_0_12px_rgba(168,85,247,0.4)]";
const secondaryButton =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none transition duration-150 active:scale-95 disabled:cursor-not-allowed border border-white/10 bg-neutral-900 text-neutral-200 hover:not-disabled:border-white/30 hover:not-disabled:text-white";
const buttonMd = "h-8 gap-2 rounded-lg px-3.5 text-[13px] font-medium";
const iconButtonSm = "size-7 rounded-lg";
const statusWord =
  "inline-flex items-center gap-1.5 text-[12px] font-mono uppercase tracking-wider text-purple-400";
const arcLine = "flex h-lh shrink-0 items-center";
const runningArc =
  "inline-block size-3 shrink-0 rounded-full border-2 border-purple-400 border-t-transparent animate-spin";
const panel =
  "relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-purple-500/30 bg-neutral-950/95 text-white shadow-2xl backdrop-blur-xl";
const panelHead =
  "flex min-h-12 min-w-0 shrink-0 items-center gap-2 px-4 border-b border-white/10";
const panelBody =
  "flex min-w-0 flex-1 flex-col overflow-hidden bg-neutral-950/50";
const frameTitle =
  "min-w-0 truncate text-[14px] font-bold text-white flex items-center gap-2";
const rowsRuled = "divide-y divide-white/10";
const itemRowSm =
  "relative flex min-h-8 w-full min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 py-1.5 text-left text-neutral-200 transition duration-150";
const itemRowInteractive =
  "cursor-pointer hover:bg-white/5 active:bg-white/10 rounded-lg px-2";
const emptyTitle =
  "text-[16px] font-bold tracking-tight text-white";
const emptyDescription =
  "max-w-[48ch] text-[13px]/[18px] text-neutral-400";
const userBubble =
  "w-fit max-w-full rounded-2xl rounded-tr-sm border border-purple-500/30 bg-purple-950/60 px-3.5 py-2.5 text-[13.5px]/[20px] whitespace-pre-wrap text-neutral-100 [overflow-wrap:anywhere] shadow-md";
const prose =
  "flex min-w-0 flex-col gap-3 text-[13.5px]/[22px] text-neutral-200 [overflow-wrap:anywhere] leading-relaxed font-sans";
const activityLine =
  "relative flex w-fit max-w-full min-w-0 items-center gap-2 text-[13px] font-mono text-purple-300";
const composer =
  "relative flex w-full min-w-0 flex-col rounded-xl border border-white/15 bg-neutral-900/90 text-white shadow-inner transition duration-150 focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-500/20";
const composerRow = "flex min-w-0 items-end gap-1.5 p-2";
const composerInput =
  "max-h-36 min-h-6 min-w-0 flex-auto resize-none bg-transparent px-2 py-1 text-[13px]/[20px] text-white outline-none placeholder:text-neutral-500";
const fadeTop =
  "bg-gradient-to-b from-neutral-950 to-transparent transition-opacity duration-150 pointer-events-none absolute inset-x-0 top-0 h-6";
const fadeBottom =
  "bg-gradient-to-t from-neutral-950 to-transparent transition-opacity duration-150 pointer-events-none absolute inset-x-0 bottom-0 h-6";

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type SavedConversation = {
  id: string;
  title: string;
  createdAt: string;
  messages: Message[];
};

const SCREEN_PROMPTS: Record<string, { icon: IconSvgElement; label: string }[]> = {
  "/backstage/categories": [
    { icon: FileSearchIcon, label: "How do I adopt a community category?" },
    { icon: CheckListIcon, label: "What are the standard 8 award categories?" },
    { icon: GitPullRequestIcon, label: "How does category display order work?" },
  ],
  "/backstage/nominations": [
    { icon: FileSearchIcon, label: "How do I review performer submissions?" },
    { icon: CheckListIcon, label: "When should I mark a nominee as a Finalist?" },
    { icon: GitPullRequestIcon, label: "How do status tokens and receipts work?" },
  ],
  "/backstage/media": [
    { icon: FileSearchIcon, label: "What photo sizes and file types are supported?" },
    { icon: CheckListIcon, label: "How do I publish approved photos to /gallery?" },
    { icon: GitPullRequestIcon, label: "How are photographer credits displayed?" },
  ],
  "/backstage/zine": [
    { icon: FileSearchIcon, label: "How do I upload a multi-page PDF or video zine?" },
    { icon: CheckListIcon, label: "How does the carousel flip viewer work?" },
    { icon: GitPullRequestIcon, label: "Where do published zines appear on the site?" },
  ],
  "/backstage/hall-of-fame": [
    { icon: FileSearchIcon, label: "How do artist self-service invites work?" },
    { icon: CheckListIcon, label: "How do I polish an artist bio with Chorus AI?" },
    { icon: GitPullRequestIcon, label: "How do winners appear in the public archive?" },
  ],
  "/backstage/team": [
    { icon: FileSearchIcon, label: "Who is authorized to remove team members?" },
    { icon: CheckListIcon, label: "How do uninvited signups get approved?" },
    { icon: GitPullRequestIcon, label: "What permissions do the different roles have?" },
  ],
};

const DEFAULT_PROMPTS = [
  { icon: FileSearchIcon, label: "Explain what I can do on this screen" },
  { icon: CheckListIcon, label: "How do voting rules and ballots connect?" },
  { icon: GitPullRequestIcon, label: "How do live updates sync to the public site?" },
];

const CATCH_UP_MS = 160;
const FLOOR_CPS = 50;

function lastWordBoundary(source: string, cut: number) {
  if (cut >= source.length) return source.length;
  const i = source.lastIndexOf(" ", cut);
  return i === -1 ? 0 : i;
}

function useSmoothedText() {
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const targetRef = useRef("");
  const shownRef = useRef(0);
  const endedRef = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const target = targetRef.current;
      const behind = target.length - shownRef.current;
      if (behind > 0) {
        shownRef.current = reduceMotion
          ? target.length
          : Math.min(
              target.length,
              shownRef.current +
                behind * (1 - Math.exp(-dt / CATCH_UP_MS)) +
                (FLOOR_CPS * dt) / 1000,
            );
        const cut = Math.floor(shownRef.current);
        const finished = endedRef.current && cut >= target.length;
        const safe = finished ? target.length : lastWordBoundary(target, cut);
        setText(target.slice(0, safe));
        if (finished) setDone(true);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduceMotion]);

  const push = useCallback((chunk: string) => {
    targetRef.current += chunk;
  }, []);
  const end = useCallback(() => {
    endedRef.current = true;
  }, []);
  const reset = useCallback(() => {
    targetRef.current = "";
    shownRef.current = 0;
    endedRef.current = false;
    setText("");
    setDone(false);
  }, []);
  return { text, done, push, end, reset };
}

function useScrollFade<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    setEdges({
      start: scrollTop > 1,
      end: Math.ceil(scrollTop + clientHeight) < scrollHeight - 1,
    });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    const view = el?.ownerDocument.defaultView;
    if (!el || !view?.ResizeObserver) return;
    const observer = new view.ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update]);

  return { ref, edges, onScroll: update };
}

function useStickToBottom(scrollRef: RefObject<HTMLDivElement | null>) {
  const stickRef = useRef(true);
  const [showJump, setShowJump] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const sync = () => {
      const overflowing = el.scrollHeight - el.clientHeight > 1;
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      const atBottom = !overflowing || distance < 24;
      stickRef.current = atBottom;
      setShowJump(overflowing && !atBottom);
    };

    const onIntent = (e: WheelEvent | TouchEvent) => {
      const up = "deltaY" in e ? e.deltaY < 0 : true;
      if (!up) return;
      if (el.scrollHeight - el.clientHeight > 1 && el.scrollTop > 0) {
        stickRef.current = false;
      }
    };

    const observer = new ResizeObserver(() => {
      if (stickRef.current) el.scrollTop = el.scrollHeight;
      sync();
    });
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);

    el.addEventListener("wheel", onIntent, { passive: true });
    el.addEventListener("touchmove", onIntent, { passive: true });
    el.addEventListener("scroll", sync, { passive: true });

    el.scrollTop = el.scrollHeight;
    sync();
    return () => {
      observer.disconnect();
      el.removeEventListener("wheel", onIntent);
      el.removeEventListener("touchmove", onIntent);
      el.removeEventListener("scroll", sync);
    };
  }, [scrollRef]);

  const jumpToLatest = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    stickRef.current = true;
    setShowJump(false);
    el.scrollTop = el.scrollHeight;
  }, [scrollRef]);

  return { showJump, jumpToLatest };
}

export default function ChorusAssistant() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<"chat" | "history">("chat");
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const [currentConvId, setCurrentConvId] = useState<string>("");
  const [liveId, setLiveId] = useState<string | null>(null);
  const [stopped, setStopped] = useState(false);
  const [value, setValue] = useState("");

  const { text: streamText, done, push, end, reset } = useSmoothedText();
  const {
    ref: transcriptRef,
    edges: transcriptEdges,
    onScroll: onTranscriptScroll,
  } = useScrollFade<HTMLDivElement>();
  const { showJump, jumpToLatest } = useStickToBottom(transcriptRef);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const streaming = liveId !== null && !done && !stopped;
  const pending = streaming && streamText === "";

  // Load chat history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("chorus_conversations");
      if (saved) {
        const parsed = JSON.parse(saved) as SavedConversation[];
        setConversations(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  // Save current conversation
  const persistConversation = (newMessages: Message[]) => {
    if (newMessages.length === 0) return;
    const convId = currentConvId || `conv-${Date.now()}`;
    if (!currentConvId) setCurrentConvId(convId);

    const firstUserMsg = newMessages.find((m) => m.role === "user")?.text || "Conversation";
    const title = firstUserMsg.length > 40 ? firstUserMsg.slice(0, 40) + "…" : firstUserMsg;

    setConversations((prev) => {
      const existingIdx = prev.findIndex((c) => c.id === convId);
      const updated: SavedConversation = {
        id: convId,
        title,
        createdAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
        messages: newMessages,
      };

      let nextList: SavedConversation[];
      if (existingIdx !== -1) {
        nextList = [...prev];
        nextList[existingIdx] = updated;
      } else {
        nextList = [updated, ...prev];
      }

      try {
        localStorage.setItem("chorus_conversations", JSON.stringify(nextList));
      } catch {
        // ignore
      }
      return nextList;
    });
  };

  const handleStartNewChat = () => {
    setMessages([]);
    setCurrentConvId("");
    reset();
    setLiveId(null);
    setValue("");
    setView("chat");
  };

  const handleLoadConversation = (conv: SavedConversation) => {
    setMessages(conv.messages);
    setCurrentConvId(conv.id);
    reset();
    setLiveId(null);
    setView("chat");
  };

  const handleDeleteConversation = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setConversations((prev) => {
      const nextList = prev.filter((c) => c.id !== id);
      try {
        localStorage.setItem("chorus_conversations", JSON.stringify(nextList));
      } catch {
        // ignore
      }
      return nextList;
    });
    if (currentConvId === id) {
      handleStartNewChat();
    }
  };

  const handleSend = async (text: string) => {
    const t = text.trim();
    if (!t || streaming) return;

    const uid = `u-${Date.now()}`;
    const aid = `a-${Date.now()}`;

    const userMsg: Message = { id: uid, role: "user", text: t };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setValue("");
    reset();
    setStopped(false);
    setLiveId(aid);

    // Prepare history for Gemini
    const geminiHistory = messages.map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("model" as const),
      text: m.text,
    }));

    try {
      const res = await chatWithChorusAction(t, geminiHistory, pathname);
      if (res.success && res.answer) {
        const reply = res.answer;
        // Stream out chunks smoothly
        const chunks = reply.match(/\S+\s*/g) ?? [reply];
        let i = 0;
        const interval = window.setInterval(() => {
          const n = 1 + Math.floor(Math.random() * 2);
          push(chunks.slice(i, i + n).join(""));
          i += n;
          if (i >= chunks.length) {
            end();
            window.clearInterval(interval);
            const finalMessages = [...nextMessages, { id: aid, role: "assistant" as const, text: reply }];
            setMessages(finalMessages);
            persistConversation(finalMessages);
          }
        }, 80);
      } else {
        const errorReply = res.error || "Unable to reach Chorus right now.";
        push(errorReply);
        end();
        const finalMessages = [...nextMessages, { id: aid, role: "assistant" as const, text: errorReply }];
        setMessages(finalMessages);
        persistConversation(finalMessages);
      }
    } catch (err: any) {
      const failReply = err.message || "Failed to generate answer.";
      push(failReply);
      end();
      const finalMessages = [...nextMessages, { id: aid, role: "assistant" as const, text: failReply }];
      setMessages(finalMessages);
      persistConversation(finalMessages);
    }
  };

  const handleStop = () => {
    end();
    setStopped(true);
  };

  const autosize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  };

  const currentPrompts = SCREEN_PROMPTS[pathname] || DEFAULT_PROMPTS;
  const empty = messages.length === 0;

  return (
    <>
      {/* Floating Toggle Pill */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`group flex items-center gap-2.5 rounded-full border px-4 py-2.5 font-mono text-xs font-semibold shadow-2xl transition duration-300 ${
            isOpen
              ? "border-purple-400 bg-purple-600 text-white shadow-[0_0_24px_rgba(168,85,247,0.5)]"
              : "border-purple-500/40 bg-neutral-950/90 text-purple-300 hover:border-purple-400 hover:text-white backdrop-blur-md"
          }`}
          aria-label="Toggle Chorus AI Assistant"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-500" />
          </span>
          <HugeiconsIcon icon={SparklesIcon} size={15} strokeWidth={2} className="text-purple-300" />
          <span>Chorus AI</span>
        </button>
      </div>

      {/* Sizable Modal / Chat Pane */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-20 right-4 sm:right-6 z-40 h-[580px] w-[calc(100vw-32px)] sm:w-[420px] max-w-full"
          >
            <div className={cx(panel, "h-full w-full")}>
              {/* Panel Header */}
              <div className={panelHead}>
                <span className={frameTitle}>
                  <HugeiconsIcon icon={SparklesIcon} size={16} strokeWidth={2} className="text-purple-400" />
                  <span>Chorus Assistant</span>
                </span>

                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setView(view === "chat" ? "history" : "chat")}
                    title={view === "chat" ? "Conversation History" : "Back to Chat"}
                    className="rounded-lg p-1.5 text-neutral-400 hover:text-white hover:bg-white/10 transition"
                  >
                    <HugeiconsIcon
                      icon={view === "chat" ? Clock01Icon : Message01Icon}
                      size={16}
                      strokeWidth={1.8}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleStartNewChat}
                    title="Start New Chat"
                    className="rounded-lg p-1.5 text-neutral-400 hover:text-white hover:bg-white/10 transition"
                  >
                    <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={1.8} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    title="Close"
                    className="rounded-lg p-1.5 text-neutral-400 hover:text-white hover:bg-white/10 transition"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
                  </button>
                </div>
              </div>

              {/* View 1: History Drawer */}
              {view === "history" ? (
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">
                      Saved Conversations
                    </span>
                    <button
                      type="button"
                      onClick={handleStartNewChat}
                      className="text-xs text-purple-400 font-semibold hover:underline"
                    >
                      + New Conversation
                    </button>
                  </div>

                  {conversations.length === 0 ? (
                    <div className="py-16 text-center text-xs text-neutral-500 space-y-1">
                      <p>No saved conversations yet.</p>
                      <p>Your chat threads with Chorus will be stored here automatically.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {conversations.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => handleLoadConversation(c)}
                          className={`group flex items-center justify-between rounded-xl border p-3 cursor-pointer transition ${
                            currentConvId === c.id
                              ? "border-purple-500/50 bg-purple-950/30 text-white"
                              : "border-white/10 bg-neutral-900/40 text-neutral-300 hover:border-white/25 hover:bg-neutral-900"
                          }`}
                        >
                          <div className="space-y-0.5 max-w-[280px]">
                            <p className="text-xs font-semibold truncate text-white">{c.title}</p>
                            <p className="text-[11px] font-mono text-neutral-500">{c.createdAt} · {c.messages.length} msgs</p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteConversation(e, c.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-neutral-500 hover:text-red-400 transition"
                            title="Delete thread"
                          >
                            <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.8} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* View 2: Active Chat */
                <>
                  <div className={panelBody}>
                    <div className="relative flex min-h-0 flex-1 flex-col">
                      <div
                        ref={transcriptRef}
                        onScroll={onTranscriptScroll}
                        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 [overflow-anchor:none]"
                      >
                        {empty ? (
                          <div className="my-auto py-4 space-y-4">
                            <div className="space-y-1">
                              <h2 className={emptyTitle}>How can Chorus help?</h2>
                              <p className={emptyDescription}>
                                Ask anything about Backstage operations, categories, nominee reviews, or grammar.
                              </p>
                            </div>

                            <div className={cx(rowsRuled, "mt-4 pt-2 border-t border-white/10")}>
                              {currentPrompts.map(({ icon, label }) => (
                                <div key={label} className="py-1">
                                  <button
                                    type="button"
                                    onClick={() => handleSend(label)}
                                    className={cx(itemRowSm, itemRowInteractive, focusRingInset)}
                                  >
                                    <HugeiconsIcon
                                      icon={icon}
                                      size={15}
                                      strokeWidth={1.8}
                                      className="text-purple-400 shrink-0"
                                    />
                                    <span className={cx(typeBodySm, text2, "min-w-0 flex-1 truncate")}>
                                      {label}
                                    </span>
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-4">
                            {messages.map((message) => {
                              if (message.role === "user") {
                                return (
                                  <div key={message.id} className="flex">
                                    <div className="ml-auto max-w-[85%]">
                                      <div className={userBubble}>{message.text}</div>
                                    </div>
                                  </div>
                                );
                              }
                              const isLive = message.id === liveId;
                              const showSkeleton = isLive && pending;
                              return (
                                <div key={message.id} className="min-h-[1.25rem]">
                                  {showSkeleton ? (
                                    <div className={activityLine}>
                                      <span className={arcLine}>
                                        <span className={runningArc} aria-hidden="true" />
                                      </span>
                                      Thinking...
                                    </div>
                                  ) : (
                                    <div className={prose}>
                                      <p className="whitespace-pre-wrap leading-relaxed">
                                        {isLive && streaming ? streamText : message.text}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div
                        aria-hidden="true"
                        className={cx(fadeTop, transcriptEdges.start ? "opacity-100" : "opacity-0")}
                      />
                      <div
                        aria-hidden="true"
                        className={cx(fadeBottom, transcriptEdges.end ? "opacity-100" : "opacity-0")}
                      />

                      {showJump && (
                        <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2">
                          <motion.button
                            type="button"
                            onClick={jumpToLatest}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.15 }}
                            className={cx(secondaryButton, buttonMd)}
                          >
                            <HugeiconsIcon icon={ArrowDown02Icon} size={15} strokeWidth={1.8} />
                            Jump to latest
                          </motion.button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Composer */}
                  <div className="shrink-0 p-2.5 border-t border-white/10 bg-neutral-950">
                    <div className={composer}>
                      <div className={composerRow}>
                        <textarea
                          ref={textareaRef}
                          rows={1}
                          value={value}
                          onChange={(e) => {
                            setValue(e.target.value);
                            autosize();
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSend(value);
                            }
                          }}
                          placeholder="Ask Chorus anything..."
                          className={composerInput}
                        />
                        {streaming ? (
                          <button
                            type="button"
                            onClick={handleStop}
                            key="stop"
                            aria-label="Stop generating"
                            className={cx(primaryButton, iconButtonSm)}
                          >
                            <span aria-hidden="true" className="size-2.5 rounded-[1px] bg-white" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSend(value)}
                            key="send"
                            aria-label="Send"
                            disabled={value.trim().length === 0}
                            className={cx(primaryButton, iconButtonSm)}
                          >
                            <HugeiconsIcon icon={ArrowUp02Icon} size={16} strokeWidth={2} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
