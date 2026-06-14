"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Search, ChevronDown, X, Wand2, Loader2, RefreshCw, Copy, Check,
  BookmarkPlus, Globe, Clock, AlertTriangle, TrendingUp, Zap,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { BlurFade } from "@/components/magic-ui/blur-fade";
import { useToast } from "@/components/ui/toast";
import { useGeneratePost, type GeneratedPostItem, type GenerateParams } from "@/hooks/useGeneratePost";
import { TAG_CONFIG, getRelativeTime } from "@/components/news/NewsCard";
import { cn } from "@/lib/utils";
import type { NewsArticle } from "@/lib/supabase";

// ─── Platform config ──────────────────────────────────────────────────────────

const PLATFORMS = [
  { value: "twitter", label: "Twitter/X", icon: "𝕏", color: "data-[on=true]:border-sky-500/50 data-[on=true]:bg-sky-600/10 data-[on=true]:text-sky-300 hover:border-sky-500/30" },
  { value: "linkedin", label: "LinkedIn", icon: "in", color: "data-[on=true]:border-blue-500/50 data-[on=true]:bg-blue-600/10 data-[on=true]:text-blue-300 hover:border-blue-500/30" },
  { value: "instagram", label: "Instagram", icon: "🅾", color: "data-[on=true]:border-pink-500/50 data-[on=true]:bg-pink-600/10 data-[on=true]:text-pink-300 hover:border-pink-500/30" },
  // { value: "whatsapp", label: "WhatsApp", icon: "◎", color: "data-[on=true]:border-green-500/50 data-[on=true]:bg-green-600/10 data-[on=true]:text-green-300 hover:border-green-500/30" },
  { value: "newsletter", label: "Newsletter", icon: "✉️", color: "data-[on=true]:border-amber-500/50 data-[on=true]:bg-amber-600/10 data-[on=true]:text-amber-300 hover:border-amber-500/30" },
];

const REACH_CONFIG = {
  Low: { color: "text-zinc-400 border-zinc-600/40 bg-zinc-800/40", icon: "" },
  Medium: { color: "text-blue-400 border-blue-500/40 bg-blue-900/20", icon: "" },
  High: { color: "text-green-400 border-green-500/40 bg-green-900/20", icon: "" },
  Viral: { color: "text-orange-400 border-orange-500/40 bg-orange-900/20", icon: "" },
};

const LOADING_MSGS = ["Crafting your posts...", "Optimizing for engagement...", "Tuning each platform...", "Almost there..."];

// ─── Step indicator ───────────────────────────────────────────────────────────

function StepIndicator({ step }: { step: number }) {
  const steps = ["Source", "Configure", "Generate", "Results"];
  const shouldReduce = useReducedMotion();

  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((label, i) => {
        const num = i + 1;
        const done = step > num;
        const active = step === num;
        return (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <motion.div
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors",
                  done ? "bg-indigo-600 border-indigo-600 text-white"
                    : active ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                    : "bg-white/5 border-white/15 text-zinc-500"
                )}
                animate={active && !shouldReduce ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              >
                {done ? <Check className="w-3.5 h-3.5" /> : num}
              </motion.div>
              <span className={cn("text-[10px] font-medium whitespace-nowrap", active ? "text-indigo-300" : done ? "text-zinc-400" : "text-zinc-600")}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="flex-1 h-0.5 mx-2 mb-4 rounded-full overflow-hidden bg-white/8">
                <motion.div
                  className="h-full bg-indigo-500 rounded-full"
                  initial={{ width: "0%" }}
                  animate={{ width: step > num ? "100%" : "0%" }}
                  transition={shouldReduce ? { duration: 0 } : { duration: 0.4, ease: "easeOut" }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── News source picker ───────────────────────────────────────────────────────

function NewsPicker({ onSelect }: { onSelect: (item: NewsArticle | null) => void }) {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<NewsArticle | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/archive")
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setNews(d.items ?? []); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return news;
    const q = search.toLowerCase();
    return news.filter((n) => n.title.toLowerCase().includes(q) || (n.source ?? "").toLowerCase().includes(q));
  }, [news, search]);

  const handleSelect = (item: NewsArticle) => {
    setSelected(item);
    onSelect(item);
    setOpen(false);
    setSearch("");
  };

  const handleClear = () => {
    setSelected(null);
    onSelect(null);
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <button
          onClick={() => setOpen((o) => !o)}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border text-left transition-colors",
            open ? "border-indigo-500/50 bg-indigo-600/5" : "border-white/10 bg-[#12121A] hover:border-white/20"
          )}
        >
          <Search className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
          <span className={cn("flex-1 text-sm truncate", selected ? "text-zinc-200" : "text-zinc-500")}>
            {loading ? "Loading saved articles…" : selected ? selected.title : `Search ${news.length} saved articles…`}
          </span>
          {selected ? (
            <X
              className="w-3.5 h-3.5 text-zinc-500 hover:text-zinc-300 flex-shrink-0"
              onClick={(e) => { e.stopPropagation(); handleClear(); }}
            />
          ) : (
            <ChevronDown className={cn("w-3.5 h-3.5 text-zinc-500 transition-transform flex-shrink-0", open && "rotate-180")} />
          )}
        </button>

        <AnimatePresence>
          {open && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full left-0 right-0 mt-1.5 z-20 bg-[#1A1A26] border border-white/10 rounded-xl shadow-2xl overflow-hidden"
              >
                <div className="p-2 border-b border-white/5">
                  <input
                    autoFocus
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Type to filter…"
                    className="w-full bg-transparent text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none px-2 py-1"
                  />
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {filtered.length === 0 ? (
                    <div className="py-6 text-center text-xs text-zinc-600">No articles found</div>
                  ) : (
                    filtered.slice(0, 20).map((item) => {
                      const tagCfg = TAG_CONFIG[item.tag ?? "NEW"] || TAG_CONFIG.NEW;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleSelect(item)}
                          className="w-full flex items-start gap-3 px-3 py-2.5 hover:bg-white/5 transition-colors text-left"
                        >
                          <span className="text-sm mt-0.5">{tagCfg.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-zinc-200 font-medium line-clamp-1">{item.title}</p>
                            <p className="text-[10px] text-zinc-600 mt-0.5">{item.source ?? "Unknown"} · {getRelativeTime(item.published_at ?? item.fetched_at)}</p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Preview card */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25 }}
            className="bg-[#12121A] border border-indigo-500/25 rounded-xl p-4 space-y-2"
          >
            <div className="flex items-center gap-2">
              <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border", (TAG_CONFIG[selected.tag ?? "NEW"] || TAG_CONFIG.NEW).color)}>
                {(TAG_CONFIG[selected.tag ?? "NEW"] || TAG_CONFIG.NEW).emoji} {selected.tag ?? "NEW"}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400">{selected.category}</span>
            </div>
            <p className="text-sm font-semibold text-white leading-snug line-clamp-2">{selected.title}</p>
            <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{selected.content}</p>
            <div className="flex items-center gap-3 text-xs text-zinc-500">
              <span className="flex items-center gap-1"><Globe className="w-3 h-3" />{selected.source ?? "Unknown"}</span>
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{getRelativeTime(selected.published_at ?? selected.fetched_at)}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Typewriter ───────────────────────────────────────────────────────────────

function Typewriter({ text, speed = 12 }: { text: string; speed?: number }) {
  const [displayed, setDisplayed] = useState("");
  const shouldReduce = useReducedMotion();

  useEffect(() => {
    if (shouldReduce) { setDisplayed(text); return; }
    setDisplayed("");
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) clearInterval(interval);
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed, shouldReduce]);

  return <>{displayed}</>;
}

// ─── Particle burst on copy ───────────────────────────────────────────────────

function ParticleBurst({ trigger }: { trigger: boolean }) {
  const shouldReduce = useReducedMotion();
  if (!trigger || shouldReduce) return null;
  const particles = Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * 360;
    const rad = (angle * Math.PI) / 180;
    const dist = 28 + Math.random() * 14;
    return { x: Math.cos(rad) * dist, y: Math.sin(rad) * dist, id: i };
  });
  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute top-1/2 left-1/2 w-1.5 h-1.5 rounded-full bg-indigo-400"
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

// ─── Generated post card ──────────────────────────────────────────────────────

interface PostResultCardProps {
  post: GeneratedPostItem;
  index: number;
  params: GenerateParams;
  onRegenerate: (platform: string) => Promise<void>;
}

function PostResultCard({ post, index, params, onRegenerate }: PostResultCardProps) {
  const [content, setContent] = useState(post.content);
  const [copied, setCopied] = useState(false);
  const [burst, setBurst] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();
  const shouldReduce = useReducedMotion();
  const reachCfg = REACH_CONFIG[post.estimatedReach] || REACH_CONFIG.Medium;
  const charPct = Math.min((content.length / post.characterLimit) * 100, 100);
  const isOver = content.length > post.characterLimit;

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [content]);

  // Show initial content via typewriter
  const [showTypewriter, setShowTypewriter] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShowTypewriter(false), post.content.length * 12 + 300);
    return () => clearTimeout(t);
  }, [post.content]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setBurst(true);
    setTimeout(() => { setCopied(false); setBurst(false); }, 2000);
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    await onRegenerate(post.platform);
    setRegenerating(false);
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/sheets/save-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: post.platformName,
          content,
          sourceTitle: params.title,
        }),
      });
      if (res.ok) { setSaved(true); toast("Draft saved ✓", "success"); }
      else throw new Error();
    } catch { toast("Failed to save draft", "error"); }
    finally { setSaving(false); }
  };

  const COLORS = ["border-indigo-500/30", "border-violet-500/30", "border-cyan-500/30", "border-green-500/30", "border-amber-500/30"];
  const GLOWS = ["from-indigo-600/15", "from-violet-600/15", "from-cyan-600/12", "from-green-600/12", "from-amber-600/12"];

  return (
    <BlurFade delay={index * 0.1}>
      <motion.div
        className="relative group"
        whileHover={!shouldReduce ? { y: -3 } : {}}
        transition={{ duration: 0.2 }}
      >
        <div className={cn("absolute -inset-0.5 rounded-2xl bg-gradient-to-br to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm", GLOWS[index % GLOWS.length])} />
        <div className={cn("relative bg-[#12121A] border rounded-2xl p-5 flex flex-col gap-4 transition-colors", COLORS[index % COLORS.length])}>

          {/* Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-white">{post.platformName}</span>
              <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border", reachCfg.color)}>
                {reachCfg.icon} {post.estimatedReach}
              </span>
              {isOver && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border bg-red-500/10 border-red-500/25 text-red-400">
                  <AlertTriangle className="w-3 h-3" /> Over limit
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <motion.button
                onClick={handleRegenerate}
                disabled={regenerating}
                whileTap={!shouldReduce ? { scale: 0.9 } : {}}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-indigo-600/20 text-zinc-400 hover:text-indigo-300 transition-colors disabled:opacity-50"
                title="Regenerate"
              >
                <RefreshCw className={cn("w-3.5 h-3.5", regenerating && "animate-spin")} />
              </motion.button>
              <motion.button
                onClick={handleCopy}
                whileTap={!shouldReduce ? { scale: 0.9 } : {}}
                className={cn(
                  "relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors overflow-visible",
                  copied ? "bg-green-500/10 border-green-500/30 text-green-400" : "bg-white/5 border-white/10 text-zinc-400 hover:border-indigo-500/40 hover:text-indigo-300"
                )}
              >
                <ParticleBurst trigger={burst} />
                <AnimatePresence mode="wait">
                  {copied ? (
                    <motion.span key="check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1">
                      <Check className="w-3 h-3" />Copied!
                    </motion.span>
                  ) : (
                    <motion.span key="copy" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1">
                      <Copy className="w-3 h-3" />Copy
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>
          </div>

          {/* Editable content */}
          <div className="relative">
            {showTypewriter ? (
              <div className="min-h-[80px] text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap font-mono bg-transparent">
                <Typewriter text={post.content} />
                <span className="inline-block w-0.5 h-4 bg-indigo-400 animate-pulse ml-0.5 align-middle" />
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full bg-transparent text-sm text-zinc-200 leading-relaxed resize-none focus:outline-none min-h-[80px] font-mono"
                style={{ height: "auto" }}
              />
            )}
          </div>

          {/* Char progress */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-600">Characters</span>
              <span className={cn("font-mono font-semibold tabular-nums", isOver ? "text-red-400" : charPct > 85 ? "text-amber-400" : "text-zinc-400")}>
                {content.length}/{post.characterLimit}
              </span>
            </div>
            <div className="h-1 rounded-full bg-white/5 overflow-hidden">
              <motion.div
                className={cn("h-full rounded-full", isOver ? "bg-red-500" : charPct > 85 ? "bg-amber-500" : "bg-indigo-500")}
                animate={{ width: `${charPct}%` }}
                transition={shouldReduce ? { duration: 0 } : { duration: 0.4, ease: "easeOut" }}
              />
            </div>
          </div>

          {/* Reach reason + save */}
          <div className="flex items-center justify-between pt-1 border-t border-white/5">
            <p className="text-xs text-zinc-500 line-clamp-1 flex-1 mr-3">{post.reachReason}</p>
            <motion.button
              onClick={handleSaveDraft}
              disabled={saving || saved}
              whileTap={!shouldReduce && !saved ? { scale: 0.95 } : {}}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors shrink-0",
                saved ? "bg-green-500/10 border-green-500/30 text-green-400 cursor-default"
                  : saving ? "bg-white/5 border-white/10 text-zinc-400 cursor-wait"
                  : "bg-white/5 border-white/10 text-zinc-400 hover:border-violet-500/40 hover:text-violet-300"
              )}
            >
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : saved ? <Check className="w-3 h-3" /> : <BookmarkPlus className="w-3 h-3" />}
              {saved ? "Saved" : "Save Draft"}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </BlurFade>
  );
}

// ─── Loading messages ─────────────────────────────────────────────────────────

function LoadingMsg({ on }: { on: boolean }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % LOADING_MSGS.length), 1500);
    return () => clearInterval(t);
  }, [on]);
  return (
    <AnimatePresence mode="wait">
      <motion.span key={idx} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25 }}>
        {LOADING_MSGS[idx]}
      </motion.span>
    </AnimatePresence>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CreatePostPage() {
  const [step, setStep] = useState(1);
  const [sourceMode, setSourceMode] = useState<"sheet" | "custom">("sheet");
  const [selectedNews, setSelectedNews] = useState<NewsArticle | null>(null);
  const [customText, setCustomText] = useState("");
  const [platforms, setPlatforms] = useState<string[]>(["twitter"]);
  const [customInstructions, setCustomInstructions] = useState("");
  const shouldReduce = useReducedMotion();

  const { posts, isLoading, error, generate, regenerateSingle } = useGeneratePost();
  const { toast } = useToast();

  const hasSource = sourceMode === "sheet" ? selectedNews !== null : customText.trim().length > 20;
  const hasPlatforms = platforms.length > 0;

  const getParams = useCallback((): GenerateParams => ({
    title: sourceMode === "sheet" ? (selectedNews?.title ?? "") : customText.trim().slice(0, 120),
    summary: sourceMode === "sheet" ? (selectedNews?.content ?? "") : customText.trim(),
    platforms,
    customInstructions,
  }), [sourceMode, selectedNews, customText, platforms, customInstructions]);

  const handleGenerate = async () => {
    if (!hasSource || !hasPlatforms) return;
    setStep(4);
    await generate(getParams());
  };

  const handleRegenerate = useCallback(async (platform: string) => {
    const result = await regenerateSingle(platform, getParams());
    if (!result) toast("Failed to regenerate", "error");
  }, [regenerateSingle, getParams, toast]);

  const togglePlatform = (val: string) => {
    setPlatforms((prev) => prev.includes(val) ? prev.filter((p) => p !== val) : [...prev, val]);
  };

  // Advance step when source is chosen
  useEffect(() => { if (hasSource && step === 1) setStep(2); }, [hasSource, step]);

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <BlurFade delay={0}>
        <div className="mb-6">
          <h1 className="text-xl font-bold text-white">Create Post</h1>
          <p className="text-zinc-500 text-xs mt-0.5">Turn saved news into platform-native social posts</p>
        </div>
      </BlurFade>

      <BlurFade delay={0.05}>
        <StepIndicator step={step} />
      </BlurFade>

      <div className="space-y-6">

        {/* ── Step 1: Source ── */}
        <BlurFade delay={0.08}>
          <div className="bg-[#12121A] border border-white/8 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className={cn("w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold border-2", step > 1 ? "bg-indigo-600 border-indigo-600 text-white" : "border-indigo-500 text-indigo-400")}>
                {step > 1 ? <Check className="w-3 h-3" /> : "1"}
              </div>
              <h2 className="text-sm font-semibold text-white">Select News Source</h2>
            </div>

            {/* Source mode tabs */}
            <div className="flex gap-2 mb-4">
              {(["sheet", "custom"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => { setSourceMode(m); setSelectedNews(null); setCustomText(""); setStep(1); }}
                  className={cn("px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors", sourceMode === m ? "bg-indigo-600/20 border-indigo-500/40 text-indigo-300" : "border-white/8 text-zinc-500 hover:text-zinc-300")}
                >
                  {m === "sheet" ? "From Archive" : "Custom Text"}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {sourceMode === "sheet" ? (
                <motion.div key="sheet" initial={shouldReduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <NewsPicker onSelect={(item) => { setSelectedNews(item); if (item) setStep(2); else setStep(1); }} />
                </motion.div>
              ) : (
                <motion.div key="custom" initial={shouldReduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Textarea
                    placeholder="Paste a news headline, article summary, or any text you want to turn into a social post…"
                    value={customText}
                    onChange={(e) => { setCustomText(e.target.value); if (e.target.value.trim().length > 20) setStep(2); else setStep(1); }}
                    rows={4}
                    className="bg-[#0D0D14] border-white/10 text-zinc-200 placeholder:text-zinc-600 focus:border-indigo-500 focus-visible:ring-indigo-500/20 resize-none text-sm"
                  />
                  {customText.trim().length > 0 && customText.trim().length <= 20 && (
                    <p className="text-xs text-amber-500/80 mt-1.5">Add a bit more text for better results (20+ characters)</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </BlurFade>

        {/* ── Step 2: Configure ── */}
        <AnimatePresence>
          {step >= 2 && (
            <motion.div
              initial={shouldReduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <BlurFade delay={0}>
                <div className="bg-[#12121A] border border-white/8 rounded-2xl p-5 space-y-5">
                  <div className="flex items-center gap-2">
                    <div className={cn("w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold border-2", step > 2 ? "bg-indigo-600 border-indigo-600 text-white" : "border-indigo-500 text-indigo-400")}>
                      {step > 2 ? <Check className="w-3 h-3" /> : "2"}
                    </div>
                    <h2 className="text-sm font-semibold text-white">Configure Post</h2>
                  </div>

                  {/* Platform multi-select */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Platforms</label>
                    <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                      {PLATFORMS.map((p) => {
                        const on = platforms.includes(p.value);
                        return (
                          <motion.button
                            key={p.value}
                            data-on={on}
                            onClick={() => { togglePlatform(p.value); if (step < 3) setStep(2); }}
                            whileTap={!shouldReduce ? { scale: 0.95 } : {}}
                            className={cn("flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl border border-white/8 bg-transparent transition-all text-zinc-500", p.color)}
                          >
                            <span className="font-bold text-sm leading-none">{p.icon}</span>
                            <span className="text-[10px] font-medium leading-tight text-center">{p.label}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                    {platforms.length === 0 && <p className="text-xs text-amber-500/80">Select at least one platform</p>}
                  </div>

                  {/* Custom instructions */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Custom Instructions <span className="text-zinc-600 normal-case">(optional)</span></label>
                    <Textarea
                      placeholder="e.g. Make it sound more technical, add a call to action, focus on the business impact…"
                      value={customInstructions}
                      onChange={(e) => setCustomInstructions(e.target.value)}
                      rows={2}
                      className="bg-[#0D0D14] border-white/10 text-zinc-200 placeholder:text-zinc-600 focus:border-indigo-500 focus-visible:ring-indigo-500/20 resize-none text-sm"
                    />
                  </div>

                  {/* Advance step marker */}
                  {hasPlatforms && step === 2 && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pt-1">
                      <button onClick={() => setStep(3)} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                        <TrendingUp className="w-3 h-3" /> Looks good — ready to generate →
                      </button>
                    </motion.div>
                  )}
                </div>
              </BlurFade>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Step 3: Generate button ── */}
        <AnimatePresence>
          {step >= 3 && (
            <motion.div
              initial={shouldReduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, delay: 0.05 }}
            >
              <motion.button
                onClick={handleGenerate}
                disabled={isLoading || !hasSource || !hasPlatforms}
                whileHover={!shouldReduce && !isLoading ? { scale: 1.01 } : {}}
                whileTap={!shouldReduce && !isLoading ? { scale: 0.97 } : {}}
                className={cn(
                  "w-full relative overflow-hidden rounded-2xl py-4 text-base font-bold text-white transition-all flex items-center justify-center gap-3",
                  isLoading || !hasSource || !hasPlatforms
                    ? "bg-indigo-600/30 cursor-not-allowed"
                    : "bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 bg-[length:200%] hover:bg-right-center shadow-lg shadow-indigo-500/25 cursor-pointer"
                )}
                style={{ backgroundSize: "200%" }}
              >
                {/* Shimmer sweep */}
                {!isLoading && hasSource && hasPlatforms && (
                  <motion.div
                    className="absolute inset-0 -translate-x-full"
                    animate={{ translateX: "200%" }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent)" }}
                  />
                )}
                {isLoading ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /><LoadingMsg on={isLoading} /></>
                ) : (
                  <><Zap className="w-5 h-5" />Generate {platforms.length} Post{platforms.length > 1 ? "s" : ""} with AI</>
                )}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Step 4: Results ── */}
        <AnimatePresence>
          {step >= 4 && (
            <motion.div
              initial={shouldReduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {/* Error */}
              {error && (
                <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-4 text-red-400">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <p className="text-sm">{error}</p>
                </div>
              )}

              {/* Skeletons */}
              {isLoading && (
                <div className="space-y-4">
                  {platforms.map((p) => (
                    <div key={p} className="bg-[#12121A] border border-white/8 rounded-2xl p-5 space-y-4 animate-pulse">
                      <div className="flex items-center justify-between">
                        <div className="flex gap-2"><div className="h-5 w-24 bg-white/8 rounded-full" /><div className="h-5 w-16 bg-white/5 rounded-full" /></div>
                        <div className="flex gap-1.5"><div className="h-7 w-7 bg-white/5 rounded-lg" /><div className="h-7 w-16 bg-white/5 rounded-lg" /></div>
                      </div>
                      <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className={cn("h-3.5 bg-white/8 rounded", i === 3 ? "w-2/3" : "w-full")} />)}</div>
                      <div className="h-1 bg-white/5 rounded-full"><div className="h-full w-1/2 bg-indigo-500/30 rounded-full" /></div>
                    </div>
                  ))}
                </div>
              )}

              {/* Results */}
              {!isLoading && posts.length > 0 && (
                <>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <p className="text-xs text-zinc-400"><span className="text-white font-medium">{posts.length} post{posts.length > 1 ? "s" : ""}</span> generated · click content to edit</p>
                  </div>
                  <div className="space-y-4">
                    {posts.map((post, i) => (
                      <PostResultCard
                        key={post.platform}
                        post={post}
                        index={i}
                        params={getParams()}
                        onRegenerate={handleRegenerate}
                      />
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
