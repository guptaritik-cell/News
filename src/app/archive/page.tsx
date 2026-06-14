"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, LayoutGrid, Table2, Download, RefreshCw, Eye, Trash2,
  Archive, Clock, Globe, Filter, ChevronDown, Check, X, Link2,
} from "lucide-react";
import { NumberTicker } from "@/components/magic-ui/number-ticker";
import { BlurFade } from "@/components/magic-ui/blur-fade";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useArchive } from "@/hooks/useArchive";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { NewsArticle, NewsTag } from "@/lib/supabase";

// ─── Constants ────────────────────────────────────────────────────────────────

type SortMode = "newest" | "oldest" | "tag";
type ViewMode = "grid" | "table";
const ALL_TAGS: NewsTag[] = ["VIRAL", "TRENDING", "NEW", "INSIGHTFUL", "RISING"];

const TAG_CONFIG: Record<NewsTag, { color: string; emoji: string }> = {
  VIRAL:     { color: "bg-red-500/20 text-red-400 border-red-500/30",       emoji: "" },
  TRENDING:  { color: "bg-orange-500/20 text-orange-400 border-orange-500/30", emoji: "" },
  NEW:       { color: "bg-green-500/20 text-green-400 border-green-500/30",  emoji: "" },
  INSIGHTFUL:{ color: "bg-blue-500/20 text-blue-400 border-blue-500/30",     emoji: "" },
  RISING:    { color: "bg-violet-500/20 text-violet-400 border-violet-500/30", emoji: "" },
};

function getRelativeTime(dateStr: string): string {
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
  } catch { return "Recently"; }
}

// ─── CSV export ───────────────────────────────────────────────────────────────

function exportCSV(items: NewsArticle[]) {
  const header = ["ID", "Title", "Source", "Source Link", "Content", "Category", "Tag", "Published At", "Fetched At"];
  const rows = items.map((i) =>
    [i.id, i.title, i.source, i.source_link, i.content, i.category, i.tag, i.published_at, i.fetched_at]
      .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
      .join(",")
  );
  const csv = [header.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `news-archive-${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Stats ────────────────────────────────────────────────────────────────────

function getWeekCount(items: NewsArticle[]) {
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return items.filter((i) => new Date(i.fetched_at).getTime() > weekAgo).length;
}

function getTopCategory(items: NewsArticle[]) {
  const counts: Record<string, number> = {};
  items.forEach((i) => { counts[i.category] = (counts[i.category] || 0) + 1; });
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
}

function TagBarChart({ items }: { items: NewsArticle[] }) {
  const BAR_COLOR: Record<NewsTag, string> = {
    VIRAL: "bg-red-500", TRENDING: "bg-orange-500", NEW: "bg-green-500",
    INSIGHTFUL: "bg-blue-500", RISING: "bg-violet-500",
  };
  const counts = ALL_TAGS.map((tag) => ({ tag, count: items.filter((i) => i.tag === tag).length }));
  const max = Math.max(...counts.map((c) => c.count), 1);
  return (
    <div className="flex items-end gap-1 h-8">
      {counts.map(({ tag, count }) => (
        <div key={tag} className="flex-1 flex items-end" title={`${tag}: ${count}`}>
          <motion.div
            className={cn("w-full rounded-sm", BAR_COLOR[tag])}
            initial={{ height: 0 }}
            animate={{ height: `${(count / max) * 28}px` }}
            transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
          />
        </div>
      ))}
    </div>
  );
}

function StatsBar({ items }: { items: NewsArticle[] }) {
  const weekCount = getWeekCount(items);
  const topCat = getTopCategory(items);
  return (
    <div className="grid grid-cols-4 gap-3 mb-5">
      {[
        { label: "Total Saved", value: <NumberTicker value={items.length} className="text-2xl font-bold text-white tabular-nums" /> },
        { label: "This Week",   value: <NumberTicker value={weekCount} className="text-2xl font-bold text-indigo-400 tabular-nums" /> },
        { label: "Top Category", value: <span className="text-sm font-semibold text-violet-300 truncate block max-w-full">{topCat}</span> },
        { label: "Tag Breakdown", value: <TagBarChart items={items} /> },
      ].map((stat, i) => (
        <BlurFade key={stat.label} delay={i * 0.07}>
          <div className="bg-[#12121A] border border-white/8 rounded-xl p-4 flex flex-col gap-1.5">
            <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">{stat.label}</span>
            <div className="mt-1">{stat.value}</div>
          </div>
        </BlurFade>
      ))}
    </div>
  );
}

// ─── Tag filter dropdown ───────────────────────────────────────────────────────

function TagFilterDropdown({ selected, onChange }: { selected: Set<NewsTag>; onChange: (t: Set<NewsTag>) => void }) {
  const [open, setOpen] = useState(false);
  const toggle = (tag: NewsTag) => { const n = new Set(selected); n.has(tag) ? n.delete(tag) : n.add(tag); onChange(n); };
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn("flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors",
          selected.size > 0 ? "bg-indigo-600/15 border-indigo-500/40 text-indigo-300" : "bg-[#12121A] border-white/10 text-zinc-400 hover:border-white/20"
        )}
      >
        <Filter className="w-3.5 h-3.5" />Tags
        {selected.size > 0 && <span className="w-4 h-4 rounded-full bg-indigo-500 text-white text-[10px] flex items-center justify-center font-bold">{selected.size}</span>}
        <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full left-0 mt-1.5 z-20 bg-[#1A1A26] border border-white/10 rounded-xl p-2 min-w-[160px] shadow-xl"
            >
              {ALL_TAGS.map((tag) => (
                <button key={tag} onClick={() => toggle(tag)} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors text-left">
                  <span className="text-sm">{TAG_CONFIG[tag].emoji}</span>
                  <span className="text-xs text-zinc-300 flex-1">{tag}</span>
                  {selected.has(tag) && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </button>
              ))}
              {selected.size > 0 && (
                <button onClick={() => onChange(new Set())} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-500 hover:text-zinc-300 hover:bg-white/5 mt-1 border-t border-white/5 transition-colors">
                  <X className="w-3 h-3" />Clear all
                </button>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Detail modal ─────────────────────────────────────────────────────────────

function DetailModal({ item, open, onClose }: { item: NewsArticle | null; open: boolean; onClose: () => void }) {
  if (!item) return null;
  const tagCfg = TAG_CONFIG[item.tag as NewsTag] || TAG_CONFIG.NEW;
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border", tagCfg.color)}>{tagCfg.emoji} {item.tag}</span>
            <span className="text-xs text-indigo-400 px-2 py-0.5 rounded-full bg-indigo-600/10 border border-indigo-500/20">{item.category}</span>
          </div>
          <DialogTitle className="text-base leading-snug">{item.title}</DialogTitle>
          <DialogDescription className="flex items-center gap-3 mt-1 text-zinc-500 flex-wrap">
            <span className="flex items-center gap-1"><Globe className="w-3 h-3" />{item.source || "Unknown"}</span>
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{getRelativeTime(item.published_at)}</span>
            <span className="font-mono text-zinc-700 text-[10px]">{item.id.slice(0, 8)}…</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <p className="text-xs text-zinc-500 mb-1 uppercase tracking-wider font-medium">Content</p>
            <p className="text-sm text-zinc-300 leading-relaxed">{item.content || "No content available."}</p>
          </div>
          {item.source_link && (
            <div>
              <p className="text-xs text-zinc-500 mb-1 uppercase tracking-wider font-medium">Source Link</p>
              <a href={item.source_link} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 underline underline-offset-2 break-all">
                <Link2 className="w-3 h-3 flex-shrink-0" />{item.source_link}
              </a>
            </div>
          )}
        </div>
        <div className="mt-4 pt-4 border-t border-white/8 flex items-center gap-4 text-xs text-zinc-600">
          <span>Fetched {getRelativeTime(item.fetched_at)}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Grid card ────────────────────────────────────────────────────────────────

function ArchiveCard({ item, index, onView, onDelete }: { item: NewsArticle; index: number; onView: (i: NewsArticle) => void; onDelete: (id: string) => void }) {
  const tagCfg = TAG_CONFIG[item.tag as NewsTag] || TAG_CONFIG.NEW;
  return (
    <BlurFade delay={index * 0.04}>
      <motion.div className="relative group" whileHover={{ scale: 1.01 }} transition={{ duration: 0.2 }} layout>
        <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-indigo-600/0 to-violet-600/0 group-hover:from-indigo-600/15 group-hover:to-violet-600/15 transition-all duration-300 blur-sm" />
        <div className="relative bg-[#12121A] border border-white/8 rounded-xl p-4 h-full flex flex-col gap-3 group-hover:border-indigo-500/25 transition-colors">
          <div className="flex items-start justify-between gap-2">
            <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border shrink-0", tagCfg.color)}>{tagCfg.emoji} {item.tag}</span>
            <span className="text-xs text-zinc-500 shrink-0 flex items-center gap-1"><Clock className="w-3 h-3" />{getRelativeTime(item.published_at)}</span>
          </div>
          <h3 className="text-sm font-semibold text-white line-clamp-2 leading-snug">{item.title}</h3>
          <div className="flex items-center gap-1.5">
            <Globe className="w-3 h-3 text-indigo-400/70" />
            <span className="text-xs text-zinc-400">{item.source || "Unknown"}</span>
          </div>
          {/* Source link */}
          {item.source_link && (
            <a href={item.source_link} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10px] text-indigo-400/70 hover:text-indigo-300 truncate max-w-full transition-colors"
            >
              <Link2 className="w-2.5 h-2.5 flex-shrink-0" />
              <span className="truncate">{item.source_link}</span>
            </a>
          )}
          <p className="text-xs text-zinc-400 line-clamp-2 flex-1 leading-relaxed">{item.content}</p>
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400">{item.category}</span>
            <div className="flex items-center gap-1.5">
              <button onClick={() => onView(item)} className="p-1.5 rounded-lg bg-white/5 hover:bg-indigo-600/20 text-zinc-500 hover:text-indigo-300 transition-colors"><Eye className="w-3.5 h-3.5" /></button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button className="p-1.5 rounded-lg bg-white/5 hover:bg-red-600/20 text-zinc-500 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete article?</AlertDialogTitle>
                    <AlertDialogDescription>This will permanently remove &ldquo;{item.title.slice(0, 80)}&rdquo; from your archive.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onDelete(item.id)}>Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>
      </motion.div>
    </BlurFade>
  );
}

// ─── Table row ────────────────────────────────────────────────────────────────

function TableRow({ item, index, onView, onDelete }: { item: NewsArticle; index: number; onView: (i: NewsArticle) => void; onDelete: (id: string) => void }) {
  const tagCfg = TAG_CONFIG[item.tag as NewsTag] || TAG_CONFIG.NEW;
  return (
    <motion.tr
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.2, delay: index * 0.02 }}
      className="border-b border-white/5 hover:bg-white/3 transition-colors group"
    >
      <td className="py-3 px-4 max-w-[240px]">
        <p className="text-sm text-white font-medium line-clamp-1">{item.title}</p>
        <p className="text-[10px] text-zinc-600 font-mono mt-0.5">{item.id.slice(0, 8)}…</p>
      </td>
      <td className="py-3 px-3 whitespace-nowrap"><span className="text-xs text-zinc-400">{item.source || "—"}</span></td>
      <td className="py-3 px-3 max-w-[140px]">
        {item.source_link ? (
          <a href={item.source_link} target="_blank" rel="noopener noreferrer"
            className="text-xs text-indigo-400/70 hover:text-indigo-300 truncate flex items-center gap-1 max-w-full transition-colors">
            <Link2 className="w-3 h-3 flex-shrink-0" /><span className="truncate">{item.source_link}</span>
          </a>
        ) : <span className="text-xs text-zinc-600">—</span>}
      </td>
      <td className="py-3 px-3 whitespace-nowrap"><span className="text-xs px-2 py-0.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400">{item.category}</span></td>
      <td className="py-3 px-3 whitespace-nowrap"><span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border", tagCfg.color)}>{tagCfg.emoji} {item.tag}</span></td>
      <td className="py-3 px-3 whitespace-nowrap"><span className="text-xs text-zinc-500">{getRelativeTime(item.fetched_at)}</span></td>
      <td className="py-3 px-3 whitespace-nowrap">
        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onView(item)} className="p-1.5 rounded-lg bg-white/5 hover:bg-indigo-600/20 text-zinc-400 hover:text-indigo-300 transition-colors"><Eye className="w-3.5 h-3.5" /></button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button className="p-1.5 rounded-lg bg-white/5 hover:bg-red-600/20 text-zinc-400 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete article?</AlertDialogTitle>
                <AlertDialogDescription>Remove &ldquo;{item.title.slice(0, 80)}&rdquo; from your archive?</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(item.id)}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </td>
    </motion.tr>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="w-20 h-20 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center mb-5">
        <Archive className="w-9 h-9 text-indigo-400/70" />
      </motion.div>
      <h3 className="text-white font-semibold mb-2">{filtered ? "No matching articles" : "Archive is empty"}</h3>
      <p className="text-zinc-500 text-sm max-w-xs">
        {filtered ? "Try adjusting your filters or search query." : "Fetch news from the Fetch News page — articles are automatically saved here."}
      </p>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ArchivePage() {
  const { items, isLoading, error, refresh, deleteItem } = useArchive();
  const { toast } = useToast();

  const [view, setView]                 = useState<ViewMode>("grid");
  const [search, setSearch]             = useState("");
  const [debouncedSearch, setDebounced] = useState("");
  const [selectedTags, setSelectedTags] = useState<Set<NewsTag>>(new Set());
  const [sortMode, setSortMode]         = useState<SortMode>("newest");
  const [detailItem, setDetailItem]     = useState<NewsArticle | null>(null);
  const [detailOpen, setDetailOpen]     = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const filtered = useMemo(() => {
    let result = [...items];
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      result = result.filter((i) => i.title.toLowerCase().includes(q) || i.content.toLowerCase().includes(q) || i.source.toLowerCase().includes(q));
    }
    if (selectedTags.size > 0) result = result.filter((i) => selectedTags.has(i.tag as NewsTag));
    const TAG_ORDER: Record<NewsTag, number> = { VIRAL: 0, TRENDING: 1, RISING: 2, INSIGHTFUL: 3, NEW: 4 };
    result.sort((a, b) => {
      if (sortMode === "newest") return new Date(b.fetched_at).getTime() - new Date(a.fetched_at).getTime();
      if (sortMode === "oldest") return new Date(a.fetched_at).getTime() - new Date(b.fetched_at).getTime();
      return (TAG_ORDER[a.tag as NewsTag] ?? 5) - (TAG_ORDER[b.tag as NewsTag] ?? 5);
    });
    return result;
  }, [items, debouncedSearch, selectedTags, sortMode]);

  const handleDelete = useCallback(async (id: string) => {
    try { await deleteItem(id); toast("Article removed from archive", "success"); }
    catch { toast("Failed to delete article", "error"); }
  }, [deleteItem, toast]);

  const handleView = useCallback((item: NewsArticle) => { setDetailItem(item); setDetailOpen(true); }, []);
  const isFiltered = debouncedSearch.length > 0 || selectedTags.size > 0;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <BlurFade delay={0}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-white">News Archive</h1>
            <p className="text-zinc-500 text-xs mt-0.5">All fetched articles — title, source link, and content</p>
          </div>
          <button onClick={() => refresh()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-zinc-200 hover:border-white/20 transition-colors">
            <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin")} />Refresh
          </button>
        </div>
      </BlurFade>

      {!isLoading && items.length > 0 && <StatsBar items={items} />}

      <BlurFade delay={0.1}>
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input type="text" placeholder="Search title, content, source…" value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#12121A] border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 transition-colors" />
            {search && <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"><X className="w-3.5 h-3.5" /></button>}
          </div>
          <TagFilterDropdown selected={selectedTags} onChange={setSelectedTags} />
          <select value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="bg-[#12121A] border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-indigo-500/50 transition-colors cursor-pointer">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="tag">By tag type</option>
          </select>
          <div className="flex items-center rounded-lg border border-white/10 bg-[#12121A] overflow-hidden">
            {([{ mode: "grid" as ViewMode, Icon: LayoutGrid }, { mode: "table" as ViewMode, Icon: Table2 }] as const).map(({ mode, Icon }) => (
              <button key={mode} onClick={() => setView(mode)}
                className={cn("px-3 py-2 transition-colors", view === mode ? "bg-indigo-600/20 text-indigo-300" : "text-zinc-500 hover:text-zinc-300")}>
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
          <button onClick={() => exportCSV(filtered)} disabled={filtered.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-zinc-200 hover:border-white/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            <Download className="w-3.5 h-3.5" />Export CSV
          </button>
        </div>
      </BlurFade>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="bg-[#12121A] border border-white/8 rounded-xl p-4 h-52 animate-pulse" />)}
        </div>
      )}

      {!isLoading && error && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400">
          <p className="text-sm">{error}</p>
          <button onClick={() => refresh()} className="text-xs underline ml-auto">Retry</button>
        </div>
      )}

      {!isLoading && !error && (
        filtered.length === 0 ? (
          <EmptyState filtered={isFiltered} />
        ) : view === "grid" ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={`grid-${debouncedSearch}-${[...selectedTags].join()}-${sortMode}`}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
            >
              {filtered.map((item, i) => <ArchiveCard key={item.id} item={item} index={i} onView={handleView} onDelete={handleDelete} />)}
            </motion.div>
          </AnimatePresence>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`table-${debouncedSearch}-${[...selectedTags].join()}-${sortMode}`}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              className="bg-[#12121A] border border-white/8 rounded-xl overflow-hidden overflow-x-auto"
            >
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="border-b border-white/8">
                    {["Title / ID", "Source", "Source Link", "Category", "Tag", "Fetched", ""].map((h) => (
                      <th key={h} className="text-left py-3 px-4 text-xs font-medium text-zinc-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {filtered.map((item, i) => <TableRow key={item.id} item={item} index={i} onView={handleView} onDelete={handleDelete} />)}
                  </AnimatePresence>
                </tbody>
              </table>
            </motion.div>
          </AnimatePresence>
        )
      )}

      <DetailModal item={detailItem} open={detailOpen} onClose={() => setDetailOpen(false)} />
    </div>
  );
}
