"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, BookmarkPlus, Clock, Globe, Loader2 } from "lucide-react";
import { BlurFade } from "@/components/magic-ui/blur-fade";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export interface NewsItem {
  title: string;
  summary: string;
  source: string;
  publishedAt: string;
  tag: "VIRAL" | "TRENDING" | "NEW" | "INSIGHTFUL" | "RISING";
  tagReason: string;
  url: string;
  category: string;
}

export const TAG_CONFIG = {
  VIRAL: { color: "bg-red-500/20 text-red-400 border-red-500/30", emoji: "" },
  TRENDING: { color: "bg-orange-500/20 text-orange-400 border-orange-500/30", emoji: "" },
  NEW: { color: "bg-green-500/20 text-green-400 border-green-500/30", emoji: "" },
  INSIGHTFUL: { color: "bg-blue-500/20 text-blue-400 border-blue-500/30", emoji: "" },
  RISING: { color: "bg-violet-500/20 text-violet-400 border-violet-500/30", emoji: "" },
};

export function getRelativeTime(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "Recently";
  }
}

interface NewsCardProps {
  item: NewsItem;
  index: number;
  /** If true, the card shows as already saved (controlled from parent) */
  isSaved?: boolean;
  onSave?: (item: NewsItem) => Promise<void>;
}

export function NewsCard({ item, index, isSaved = false, onSave }: NewsCardProps) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(isSaved);
  const { toast } = useToast();
  const tagConfig = TAG_CONFIG[item.tag] || TAG_CONFIG.NEW;

  const handleSave = async () => {
    if (saved || saving) return;
    if (onSave) {
      setSaving(true);
      try {
        await onSave(item);
        setSaved(true);
      } catch {
        toast("Failed to save article", "error");
      } finally {
        setSaving(false);
      }
      return;
    }
    // Standalone save (no parent handler)
    setSaving(true);
    try {
      const res = await fetch("/api/sheets/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [item] }),
      });
      if (!res.ok) throw new Error();
      setSaved(true);
      toast("Article saved to Google Sheets ✓", "success");
    } catch {
      toast("Failed to save article", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <BlurFade delay={index * 0.05}>
      <motion.div
        className="relative group h-full"
        whileHover={{ scale: 1.02 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        {/* Glow on hover */}
        <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-indigo-600/0 to-violet-600/0 group-hover:from-indigo-600/20 group-hover:to-violet-600/20 transition-all duration-300 blur-sm" />

        <div className="relative bg-[#12121A] border border-white/8 rounded-xl p-5 h-full flex flex-col gap-3 group-hover:border-indigo-500/30 transition-colors duration-300">
          {/* Header row: tag + time */}
          <div className="flex items-start justify-between gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border",
                tagConfig.color
              )}
              title={item.tagReason}
            >
              <span>{tagConfig.emoji}</span>
              {item.tag}
            </span>
            <span className="flex items-center gap-1 text-xs text-zinc-500 shrink-0">
              <Clock className="w-3 h-3" />
              {getRelativeTime(item.publishedAt)}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2">
            {item.title}
          </h3>

          {/* Source */}
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-4 rounded bg-indigo-600/30 flex items-center justify-center">
              <Globe className="w-2.5 h-2.5 text-indigo-400" />
            </div>
            <span className="text-xs text-zinc-400 font-medium">{item.source}</span>
          </div>

          {/* Summary */}
          <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2 flex-1">
            {item.summary}
          </p>

          {/* Footer: category + save button */}
          <div className="flex items-center justify-between pt-1 border-t border-white/5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 text-xs">
              {item.category}
            </span>

            <motion.button
              onClick={handleSave}
              disabled={saved || saving}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors",
                saved
                  ? "bg-green-500/10 border-green-500/30 text-green-400 cursor-default"
                  : saving
                  ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400 cursor-wait"
                  : "bg-transparent border-white/10 text-zinc-400 hover:border-indigo-500/40 hover:text-indigo-300"
              )}
              whileTap={!saved && !saving ? { scale: 0.95 } : {}}
            >
              {saving ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : saved ? (
                <Check className="w-3 h-3" />
              ) : (
                <BookmarkPlus className="w-3 h-3" />
              )}
              {saved ? "Saved" : saving ? "Saving…" : "Save"}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </BlurFade>
  );
}

export function NewsCardSkeleton() {
  return (
    <div className="bg-[#12121A] border border-white/8 rounded-xl p-5 h-full flex flex-col gap-3 animate-pulse">
      <div className="flex items-start justify-between">
        <div className="h-5 w-20 bg-white/8 rounded-full" />
        <div className="h-4 w-16 bg-white/5 rounded" />
      </div>
      <div className="space-y-1.5">
        <div className="h-4 bg-white/8 rounded w-full" />
        <div className="h-4 bg-white/8 rounded w-4/5" />
      </div>
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 rounded bg-white/8" />
        <div className="h-3 w-24 bg-white/5 rounded" />
      </div>
      <div className="space-y-1.5 flex-1">
        <div className="h-3 bg-white/5 rounded w-full" />
        <div className="h-3 bg-white/5 rounded w-11/12" />
      </div>
      <div className="flex items-center justify-between pt-1 border-t border-white/5">
        <div className="h-5 w-20 bg-white/8 rounded-full" />
        <div className="h-6 w-16 bg-white/5 rounded-lg" />
      </div>
    </div>
  );
}
