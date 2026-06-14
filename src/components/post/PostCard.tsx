"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Copy, Check, AlertTriangle, Sparkles, Hash } from "lucide-react";
import { BlurFade } from "@/components/magic-ui/blur-fade";
import { cn } from "@/lib/utils";
import type { GeneratedPost } from "@/hooks/useCreatePost";

const VARIANT_COLORS = [
  { border: "border-indigo-500/30", glow: "from-indigo-600/20 to-violet-600/10", accent: "text-indigo-400", badge: "bg-indigo-600/15 border-indigo-500/25 text-indigo-400" },
  { border: "border-violet-500/30", glow: "from-violet-600/20 to-purple-600/10", accent: "text-violet-400", badge: "bg-violet-600/15 border-violet-500/25 text-violet-400" },
  { border: "border-cyan-500/30", glow: "from-cyan-600/15 to-indigo-600/10", accent: "text-cyan-400", badge: "bg-cyan-600/15 border-cyan-500/25 text-cyan-400" },
];

function CharacterBar({ count, limit }: { count: number; limit: number }) {
  const pct = Math.min((count / limit) * 100, 100);
  const isOver = count > limit;
  const isNear = pct > 85;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-500">Characters</span>
        <span className={cn("text-xs font-mono font-semibold tabular-nums", isOver ? "text-red-400" : isNear ? "text-amber-400" : "text-zinc-400")}>
          {count}/{limit}
        </span>
      </div>
      <div className="h-1 rounded-full bg-white/5 overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full", isOver ? "bg-red-500" : isNear ? "bg-amber-500" : "bg-indigo-500")}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

interface PostCardProps {
  post: GeneratedPost;
  index: number;
  characterLimit: number;
  platform: string;
}

export function PostCard({ post, index, characterLimit, platform }: PostCardProps) {
  const [copied, setCopied] = useState(false);
  const colors = VARIANT_COLORS[index % VARIANT_COLORS.length];
  const isThread = platform === "X Thread";

  const handleCopy = async () => {
    const textToCopy = post.hashtags.length > 0
      ? `${post.content}\n\n${post.hashtags.map((h) => `#${h}`).join(" ")}`
      : post.content;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <BlurFade delay={index * 0.08}>
      <motion.div
        className="relative group"
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        {/* Glow */}
        <div className={cn("absolute -inset-0.5 rounded-xl bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm", colors.glow)} />

        <div className={cn("relative bg-[#12121A] border rounded-xl p-5 flex flex-col gap-4 transition-colors duration-300", colors.border)}>
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border", colors.badge)}>
                <Sparkles className="w-3 h-3" />
                {post.label}
              </span>
              {!post.isWithinLimit && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/10 border border-red-500/25 text-red-400">
                  <AlertTriangle className="w-3 h-3" />
                  Over limit
                </span>
              )}
            </div>

            <motion.button
              onClick={handleCopy}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors shrink-0",
                copied
                  ? "bg-green-500/10 border-green-500/30 text-green-400"
                  : "bg-white/5 border-white/10 text-zinc-400 hover:border-indigo-500/40 hover:text-indigo-300"
              )}
              whileTap={{ scale: 0.95 }}
            >
              <AnimatePresence mode="wait">
                {copied ? (
                  <motion.div key="check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Copied!
                  </motion.div>
                ) : (
                  <motion.div key="copy" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1">
                    <Copy className="w-3 h-3" />
                    Copy
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>

          {/* Content */}
          <div className={cn("text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap", isThread && "font-mono")}>
            {post.content}
          </div>

          {/* Hashtags */}
          {post.hashtags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.hashtags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-indigo-600/8 border border-indigo-500/15 text-indigo-400/80 text-xs"
                >
                  <Hash className="w-2.5 h-2.5" />
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Character bar */}
          <CharacterBar count={post.characterCount} limit={characterLimit} />

          {/* Engagement angle */}
          <div className="pt-1 border-t border-white/5">
            <p className="text-xs text-zinc-500 leading-relaxed">
              <span className={cn("font-medium mr-1", colors.accent)}>Strategy:</span>
              {post.engagementAngle}
            </p>
          </div>
        </div>
      </motion.div>
    </BlurFade>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="bg-[#12121A] border border-white/8 rounded-xl p-5 flex flex-col gap-4 animate-pulse">
      <div className="flex items-start justify-between">
        <div className="h-6 w-28 bg-white/8 rounded-full" />
        <div className="h-7 w-16 bg-white/5 rounded-lg" />
      </div>
      <div className="space-y-2">
        <div className="h-3.5 bg-white/8 rounded w-full" />
        <div className="h-3.5 bg-white/8 rounded w-11/12" />
        <div className="h-3.5 bg-white/6 rounded w-4/5" />
        <div className="h-3.5 bg-white/6 rounded w-full" />
        <div className="h-3.5 bg-white/5 rounded w-3/4" />
      </div>
      <div className="flex gap-1.5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-5 w-16 bg-white/5 rounded-md" />
        ))}
      </div>
      <div className="space-y-1">
        <div className="flex justify-between">
          <div className="h-3 w-16 bg-white/5 rounded" />
          <div className="h-3 w-14 bg-white/5 rounded" />
        </div>
        <div className="h-1 bg-white/5 rounded-full">
          <div className="h-full w-2/3 bg-indigo-500/30 rounded-full" />
        </div>
      </div>
      <div className="pt-1 border-t border-white/5">
        <div className="h-3 bg-white/5 rounded w-full" />
        <div className="h-3 bg-white/5 rounded w-4/5 mt-1" />
      </div>
    </div>
  );
}
