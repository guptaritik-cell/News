"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Copy, Check, Trash2, Loader2, DollarSign, Clock,
  Hash, Smile, TrendingUp, BarChart2, BookMarked, ChevronDown,
  AlertCircle, Newspaper,
} from "lucide-react";
import { BlurFade } from "@/components/magic-ui/blur-fade";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PostArchiveItem {
  id: string;
  platform: string;
  platform_name: string;
  content: string;
  source_title: string;
  character_count: number;
  word_count: number;
  tone: string;
  estimated_reach: string;
  input_tokens: number;
  output_tokens: number;
  cost_usd: number;
  created_at: string;
}

// ─── Platform config ──────────────────────────────────────────────────────────

const PLATFORMS = [
  {
    key: "all",
    label: "All Posts",
    icon: "📋",
    color: "border-white/15 text-zinc-300",
    active: "bg-white/10 border-white/30 text-white",
    badge: "bg-white/10 text-white",
  },
  {
    key: "twitter",
    label: "Twitter / X",
    icon: "𝕏",
    color: "border-sky-500/25 text-sky-400",
    active: "bg-sky-600/20 border-sky-500/60 text-sky-300",
    badge: "bg-sky-500/20 text-sky-300",
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    icon: "in",
    color: "border-blue-500/25 text-blue-400",
    active: "bg-blue-600/20 border-blue-500/60 text-blue-300",
    badge: "bg-blue-500/20 text-blue-300",
  },
  {
    key: "instagram",
    label: "Instagram",
    icon: "◈",
    color: "border-pink-500/25 text-pink-400",
    active: "bg-pink-600/20 border-pink-500/60 text-pink-300",
    badge: "bg-pink-500/20 text-pink-300",
  },
  {
    key: "thread",
    label: "Thread",
    icon: "🧵",
    color: "border-orange-500/25 text-orange-400",
    active: "bg-orange-600/20 border-orange-500/60 text-orange-300",
    badge: "bg-orange-500/20 text-orange-300",
  },
  {
    key: "newsletter",
    label: "Newsletter",
    icon: "✉",
    color: "border-amber-500/25 text-amber-400",
    active: "bg-amber-600/20 border-amber-500/60 text-amber-300",
    badge: "bg-amber-500/20 text-amber-300",
  },
];

const REACH_STYLE: Record<string, string> = {
  Low:    "text-zinc-400 border-zinc-600/40 bg-zinc-800/50",
  Medium: "text-blue-400 border-blue-500/40 bg-blue-900/20",
  High:   "text-green-400 border-green-500/40 bg-green-900/20",
  Viral:  "text-orange-400 border-orange-500/40 bg-orange-900/20",
};

const REACH_ICON: Record<string, string> = {
  Low: "📉", Medium: "📊", High: "📈", Viral: "🔥",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    + " · "
    + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function formatCost(usd: number) {
  if (usd < 0.001) return `$${(usd * 1000).toFixed(4)}m`;
  return `$${usd.toFixed(5)}`;
}

// ─── Post Card ────────────────────────────────────────────────────────────────

function PostCard({
  item,
  platformCfg,
  onDelete,
  index,
}: {
  item: PostArchiveItem;
  platformCfg: (typeof PLATFORMS)[number];
  onDelete: (id: string) => void;
  index: number;
}) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const shouldReduce = useReducedMotion();
  const { toast } = useToast();

  const handleCopy = async () => {
    await navigator.clipboard.writeText(item.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/post-archive", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      if (!res.ok) throw new Error();
      onDelete(item.id);
      toast("Post deleted", "success");
    } catch {
      toast("Failed to delete", "error");
    } finally {
      setDeleting(false);
    }
  };

  const PREVIEW_LENGTH = 180;
  const isLong = item.content.length > PREVIEW_LENGTH;
  const displayContent = expanded || !isLong
    ? item.content
    : item.content.slice(0, PREVIEW_LENGTH) + "…";

  return (
    <BlurFade delay={index * 0.04}>
      <motion.div
        layout
        className="bg-[#12121A] border border-white/8 rounded-2xl overflow-hidden hover:border-white/12 transition-colors"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-white/5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={cn(
                "inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold border flex-shrink-0",
                platformCfg.active
              )}
            >
              {platformCfg.icon}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{item.platform_name}</p>
              {item.source_title && (
                <p className="text-[10px] text-zinc-600 truncate">
                  <Newspaper className="w-2.5 h-2.5 inline mr-0.5" />
                  {item.source_title}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            {/* Reach badge */}
            <span
              className={cn(
                "hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border",
                REACH_STYLE[item.estimated_reach] ?? REACH_STYLE.Medium
              )}
            >
              {REACH_ICON[item.estimated_reach] ?? "📊"} {item.estimated_reach}
            </span>

            {/* Copy */}
            <motion.button
              onClick={handleCopy}
              whileTap={!shouldReduce ? { scale: 0.9 } : {}}
              title="Copy post"
              className={cn(
                "p-1.5 rounded-lg border text-xs transition-colors",
                copied
                  ? "bg-green-500/10 border-green-500/30 text-green-400"
                  : "bg-white/4 border-white/10 text-zinc-500 hover:text-zinc-300 hover:border-white/20"
              )}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </motion.button>

            {/* Delete */}
            <motion.button
              onClick={handleDelete}
              disabled={deleting}
              whileTap={!shouldReduce ? { scale: 0.9 } : {}}
              title="Delete post"
              className="p-1.5 rounded-lg border bg-white/4 border-white/10 text-zinc-600 hover:text-red-400 hover:border-red-500/30 transition-colors"
            >
              {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            </motion.button>
          </div>
        </div>

        {/* Content */}
        <div className="px-4 py-3 space-y-3">
          <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{displayContent}</p>
          {isLong && (
            <button
              onClick={() => setExpanded((e) => !e)}
              className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              <ChevronDown className={cn("w-3 h-3 transition-transform", expanded && "rotate-180")} />
              {expanded ? "Show less" : "Show more"}
            </button>
          )}
        </div>

        {/* Footer stats */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 pb-4 border-t border-white/5 pt-3">
          <span className="flex items-center gap-1 text-[10px] text-zinc-600">
            <Clock className="w-3 h-3" />{formatDate(item.created_at)}
          </span>
          <span className="flex items-center gap-1 text-[10px] text-zinc-600">
            <Hash className="w-3 h-3" />{item.character_count.toLocaleString()} chars
          </span>
          <span className="flex items-center gap-1 text-[10px] text-zinc-600">
            <Smile className="w-3 h-3" />{item.word_count} words
          </span>
          <span className="flex items-center gap-1 text-[10px] text-zinc-500 ml-auto font-mono">
            <DollarSign className="w-3 h-3 text-green-500/70" />
            {formatCost(item.cost_usd)}
          </span>
        </div>
      </motion.div>
    </BlurFade>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({ platform }: { platform: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/8 flex items-center justify-center text-2xl mb-4">
        {PLATFORMS.find((p) => p.key === platform)?.icon ?? "📋"}
      </div>
      <p className="text-sm font-semibold text-white mb-1">No posts yet</p>
      <p className="text-xs text-zinc-600 max-w-xs leading-relaxed">
        Posts generated via <span className="text-indigo-400">Create Post</span> will
        appear here automatically, sorted by platform.
      </p>
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PostArchivePage() {
  const [allItems, setAllItems] = useState<PostArchiveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/post-archive");
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? "Failed to load");
      }
      const data = await res.json();
      setAllItems(data.items ?? []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = useCallback((id: string) => {
    setAllItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  // ── Counts per platform ──────────────────────────────────────────────────
  const counts = PLATFORMS.reduce<Record<string, number>>((acc, p) => {
    acc[p.key] = p.key === "all"
      ? allItems.length
      : allItems.filter((i) => i.platform === p.key).length;
    return acc;
  }, {});

  const filtered = activeTab === "all"
    ? allItems
    : allItems.filter((i) => i.platform === activeTab);

  const platformCfgFor = (platform: string) =>
    PLATFORMS.find((p) => p.key === platform) ?? PLATFORMS[0];

  // ── Stats ────────────────────────────────────────────────────────────────
  const totalCost  = allItems.reduce((s, i) => s + (i.cost_usd ?? 0), 0);
  const totalTokens = allItems.reduce((s, i) => s + (i.input_tokens ?? 0) + (i.output_tokens ?? 0), 0);
  const viralCount = allItems.filter((i) => i.estimated_reach === "Viral" || i.estimated_reach === "High").length;

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <BlurFade delay={0}>
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-indigo-400" />
              Post Archive
            </h1>
            <p className="text-zinc-500 text-xs mt-0.5">All generated posts across every platform</p>
          </div>
        </div>
      </BlurFade>

      {/* Stats bar */}
      {!loading && allItems.length > 0 && (
        <BlurFade delay={0.05}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              {
                icon: <BookMarked className="w-3.5 h-3.5 text-indigo-400" />,
                label: "Total Posts",
                value: <NumberTicker value={allItems.length} className="text-white font-bold text-lg" />,
              },
              {
                icon: <DollarSign className="w-3.5 h-3.5 text-green-400" />,
                label: "Total Cost",
                value: <span className="text-white font-bold text-lg font-mono">{formatCost(totalCost)}</span>,
              },
              {
                icon: <BarChart2 className="w-3.5 h-3.5 text-violet-400" />,
                label: "Tokens Used",
                value: <NumberTicker value={totalTokens} className="text-white font-bold text-lg" />,
              },
              {
                icon: <TrendingUp className="w-3.5 h-3.5 text-orange-400" />,
                label: "High/Viral",
                value: <NumberTicker value={viralCount} className="text-white font-bold text-lg" />,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-[#12121A] border border-white/8 rounded-xl p-3 flex flex-col gap-1"
              >
                <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-medium">
                  {stat.icon}{stat.label}
                </div>
                {stat.value}
              </div>
            ))}
          </div>
        </BlurFade>
      )}

      {/* Platform tabs */}
      <BlurFade delay={0.08}>
        <div className="flex gap-2 flex-wrap mb-5">
          {PLATFORMS.map((p) => (
            <button
              key={p.key}
              onClick={() => setActiveTab(p.key)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
                activeTab === p.key ? p.active : cn("border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300", "bg-transparent")
              )}
            >
              <span className="text-sm leading-none">{p.icon}</span>
              <span>{p.label}</span>
              {counts[p.key] > 0 && (
                <span className={cn(
                  "px-1.5 py-0.5 rounded-full text-[10px] font-bold",
                  activeTab === p.key ? p.badge : "bg-white/8 text-zinc-500"
                )}>
                  {counts[p.key]}
                </span>
              )}
            </button>
          ))}
        </div>
      </BlurFade>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
          >
            <Loader2 className="w-6 h-6 text-indigo-500" />
          </motion.div>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <AlertCircle className="w-8 h-8 text-red-400" />
          <p className="text-sm text-red-400">{error}</p>
          <button
            onClick={load}
            className="text-xs text-indigo-400 hover:text-indigo-300 border border-indigo-500/30 px-3 py-1.5 rounded-lg transition-colors"
          >
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState platform={activeTab} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((item, i) => (
              <PostCard
                key={item.id}
                item={item}
                platformCfg={platformCfgFor(item.platform)}
                onDelete={handleDelete}
                index={i}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
