"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap, Loader2, AlertCircle, BookmarkCheck, X, ChevronDown, Search,
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { NewsCard, NewsCardSkeleton } from "@/components/news/NewsCard";
import { useFetchNews } from "@/hooks/useFetchNews";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { NewsItem } from "@/components/news/NewsCard";

// ─── Config ───────────────────────────────────────────────────────────────────

const PRESET_CATEGORIES = [
  "Technology", "AI & Machine Learning", "Design", "Marketing",
  "Business", "Science", "Crypto & Web3", "Gaming", "Health",
  "Climate & Energy", "Finance", "Politics",
];

const FRESHNESS_OPTIONS = [
  { label: "Last 1 day",   value: "Last 1 day" },
  { label: "Last 2 days",  value: "Last 2 days" },
  { label: "Last 3 days",  value: "Last 3 days" },
  { label: "Last 5 days",  value: "Last 5 days" },
  { label: "Last 7 days",  value: "Last 7 days" },
  { label: "Last 14 days", value: "Last 14 days" },
  { label: "Last 30 days", value: "Last 30 days" },
  { label: "Any time",     value: "Any time period" },
];

const LOADING_MESSAGES = [
  "Scanning feeds...",
  "Analyzing trends...",
  "Ranking stories...",
  "Curating results...",
  "Almost there...",
];

// ─── Category chip multi-select ───────────────────────────────────────────────

function CategoryChip({
  label, selected, onClick,
}: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.95 }}
      className={cn(
        "px-3 py-1.5 rounded-lg border text-xs font-medium transition-all flex items-center gap-1.5",
        selected
          ? "bg-indigo-600/25 border-indigo-500/50 text-indigo-200"
          : "bg-[#12121A] border-white/8 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
      )}
    >
      {selected && <Check className="w-3 h-3" />}
      {label}
    </motion.button>
  );
}

function Check({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 12 12" fill="none">
      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─── Freshness dropdown ───────────────────────────────────────────────────────

function FreshnessDropdown({
  value, onChange,
}: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const selected = FRESHNESS_OPTIONS.find((o) => o.value === value);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-white/10 bg-[#12121A] text-sm text-zinc-200 hover:border-white/20 transition-colors"
      >
        <span>{selected?.label ?? "Select freshness"}</span>
        <ChevronDown className={cn("w-4 h-4 text-zinc-500 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.97 }}
              transition={{ duration: 0.14 }}
              className="absolute top-full left-0 right-0 mt-1.5 z-20 bg-[#1A1A26] border border-white/10 rounded-xl overflow-hidden shadow-2xl"
            >
              {FRESHNESS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className={cn(
                    "w-full text-left px-3 py-2.5 text-sm transition-colors flex items-center justify-between",
                    opt.value === value
                      ? "bg-indigo-600/20 text-indigo-200"
                      : "text-zinc-300 hover:bg-white/5"
                  )}
                >
                  {opt.label}
                  {opt.value === value && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Loading message ──────────────────────────────────────────────────────────

function LoadingMessage({ isLoading }: { isLoading: boolean }) {
  const [msgIndex, setMsgIndex] = useState(0);
  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(() => setMsgIndex((i) => (i + 1) % LOADING_MESSAGES.length), 1500);
    return () => clearInterval(interval);
  }, [isLoading]);

  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={msgIndex}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.3 }}
        className="text-sm text-zinc-300"
      >
        {LOADING_MESSAGES[msgIndex]}
      </motion.span>
    </AnimatePresence>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FetchNewsPage() {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [customCategory, setCustomCategory] = useState("");
  const [count, setCount] = useState(10);
  const [freshness, setFreshness] = useState("Last 1 day");
  const [categorySearch, setCategorySearch] = useState("");

  const { items, isLoading, error, fetchNews } = useFetchNews();
  const { toast } = useToast();

  const effectiveCategories = [
    ...selectedCategories,
    ...(customCategory.trim() ? [customCategory.trim()] : []),
  ];

  const filteredPresets = PRESET_CATEGORIES.filter((c) =>
    c.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleFetch = async () => {
    if (effectiveCategories.length === 0) return;
    const result = await fetchNews({ categories: effectiveCategories, count, freshness });
    if (result?.savedCount) {
      toast(`${result.savedCount} articles saved to archive ✓`, "success");
    }
  };

  const canFetch = effectiveCategories.length > 0 && !isLoading;

  return (
    <div className="flex h-full min-h-0">
      {/* ── Left panel ── */}
      <motion.aside
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="w-[400px] flex-shrink-0 border-r border-white/5 p-6 flex flex-col gap-5 overflow-y-auto"
        style={{ backgroundColor: "#0D0D14" }}
      >
        <div>
          <h2 className="text-white font-semibold text-base mb-1">Fetch News</h2>
          <p className="text-zinc-500 text-xs">Multi-category AI-curated headlines, auto-saved to archive</p>
        </div>

        {/* ── Categories ── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-zinc-300 uppercase tracking-wider">
              Categories
            </label>
            {selectedCategories.length > 0 && (
              <button
                onClick={() => setSelectedCategories([])}
                className="text-[10px] text-zinc-600 hover:text-zinc-400 flex items-center gap-0.5 transition-colors"
              >
                <X className="w-2.5 h-2.5" />
                Clear all
              </button>
            )}
          </div>

          {/* Selected chips */}
          {selectedCategories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedCategories.map((cat) => (
                <motion.span
                  key={cat}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-600/20 border border-indigo-500/40 text-indigo-200 text-xs"
                >
                  {cat}
                  <button onClick={() => toggleCategory(cat)} className="hover:text-white transition-colors">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </motion.span>
              ))}
            </div>
          )}

          {/* Search filter */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-600" />
            <input
              type="text"
              placeholder="Filter categories..."
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              className="w-full bg-[#12121A] border border-white/8 rounded-lg pl-7 pr-3 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/40"
            />
          </div>

          {/* Category grid */}
          <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
            {filteredPresets.map((cat) => (
              <CategoryChip
                key={cat}
                label={cat}
                selected={selectedCategories.includes(cat)}
                onClick={() => toggleCategory(cat)}
              />
            ))}
          </div>

          {/* Custom category */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-px bg-white/8" />
            <span className="text-[10px] text-zinc-600">+ custom</span>
            <div className="flex-1 h-px bg-white/8" />
          </div>
          <Input
            placeholder="Add custom category..."
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && customCategory.trim()) {
                if (!selectedCategories.includes(customCategory.trim())) {
                  setSelectedCategories((prev) => [...prev, customCategory.trim()]);
                }
                setCustomCategory("");
              }
            }}
            className="bg-[#12121A] border-white/10 text-zinc-200 placeholder:text-zinc-600 focus:border-indigo-500 focus-visible:ring-indigo-500/20 text-sm"
          />
          {customCategory.trim() && (
            <p className="text-xs text-zinc-600">Press Enter to add &ldquo;{customCategory.trim()}&rdquo;</p>
          )}

          {/* Active summary */}
          {effectiveCategories.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-wrap gap-1 pt-1"
            >
              <span className="text-xs text-indigo-400 mr-1">Fetching:</span>
              {effectiveCategories.map((c) => (
                <span key={c} className="text-xs text-zinc-300 bg-white/5 px-1.5 py-0.5 rounded">{c}</span>
              ))}
            </motion.div>
          )}
        </div>

        {/* ── Article count ── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-zinc-300 uppercase tracking-wider">
              Article Count
            </label>
            <span className="text-sm font-bold text-indigo-400 tabular-nums">{count}</span>
          </div>
          <Slider min={5} max={50} step={1} value={[count]} onValueChange={(v) => setCount(v[0])} />
          <div className="flex justify-between text-xs text-zinc-600"><span>5</span><span>50</span></div>
        </div>

        {/* ── Freshness ── */}
        <div className="space-y-2.5">
          <label className="text-xs font-medium text-zinc-300 uppercase tracking-wider">Freshness</label>
          <FreshnessDropdown value={freshness} onChange={setFreshness} />
        </div>

        {/* ── Fetch button ── */}
        <div className="mt-auto pt-2">
          <motion.button
            onClick={handleFetch}
            disabled={!canFetch}
            whileTap={canFetch ? { scale: 0.97 } : {}}
            className={cn(
              "w-full relative overflow-hidden rounded-lg px-4 py-3 text-sm font-semibold text-white transition-all flex items-center justify-center gap-2",
              canFetch
                ? "bg-indigo-600 hover:bg-indigo-500 cursor-pointer"
                : "bg-indigo-600/40 cursor-not-allowed"
            )}
          >
            {canFetch && !isLoading && (
              <motion.div
                className="absolute inset-0 -translate-x-full"
                animate={{ translateX: "200%" }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)" }}
              />
            )}
            {isLoading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /><LoadingMessage isLoading={isLoading} /></>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                {effectiveCategories.length > 0
                  ? `Fetch ${count} Articles (${effectiveCategories.length} categor${effectiveCategories.length > 1 ? "ies" : "y"})`
                  : "Select a category first"}
              </>
            )}
          </motion.button>
          {effectiveCategories.length > 0 && (
            <p className="text-[10px] text-zinc-600 text-center mt-2">Articles auto-saved to News Archive</p>
          )}
        </div>
      </motion.aside>

      {/* ── Right panel ── */}
      <div className="flex-1 overflow-y-auto p-6">
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6 text-red-400"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium">Failed to fetch news</p>
                <p className="text-xs text-red-400/70 mt-0.5">{error}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {isLoading && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <p className="text-xs text-zinc-500">
                Fetching <span className="text-zinc-300">{count} articles</span> across{" "}
                <span className="text-zinc-300">{effectiveCategories.join(", ")}</span>…
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <NewsCardSkeleton key={i} />)}
            </div>
          </div>
        )}

        {!isLoading && items.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <p className="text-xs text-zinc-400">
                  <span className="text-white font-medium">{items.length}</span> articles fetched
                  {" · "}
                  <span className="text-green-400 flex-inline items-center gap-0.5">
                    <BookmarkCheck className="w-3 h-3 inline mr-0.5" />saved to archive
                  </span>
                </p>
              </div>
              <span className="text-xs text-zinc-600">{freshness}</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {items.map((item, index) => (
                <NewsCard key={`${item.title}-${index}`} item={item} index={index} isSaved={true} />
              ))}
            </div>
          </motion.div>
        )}

        {!isLoading && items.length === 0 && !error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center h-full min-h-[400px] text-center"
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center mb-4"
            >
              <Zap className="w-7 h-7 text-indigo-400" />
            </motion.div>
            <h3 className="text-white font-semibold mb-2">Ready to fetch</h3>
            <p className="text-zinc-500 text-sm max-w-xs">
              Select one or more categories, configure freshness, and click{" "}
              <span className="text-indigo-400 font-medium">Fetch News</span>.
              Articles are automatically saved to your archive.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
