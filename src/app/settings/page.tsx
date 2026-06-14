"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Key, Plus, Trash2, Eye, EyeOff, Check, Loader2, X,
  ToggleLeft, ToggleRight, Globe, FileText, Pencil, Save,
  ChevronDown, ChevronRight, Sliders, Hash, Smile, BookOpen, Clock,
} from "lucide-react";
import { BlurFade } from "@/components/magic-ui/blur-fade";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ApiKey {
  id: string;
  provider: string;
  key_name: string;
  key_value: string;
  is_active: boolean;
  created_at: string;
}

interface Platform {
  id: string;
  platform: string;
  display_name: string;
  api_key: string;
  endpoint: string;
  is_active: boolean;
}

interface SystemPrompt {
  id: string;
  name: string;
  section: string;
  prompt: string;
  is_default: boolean;
  created_at: string;
}

// ─── Provider config ──────────────────────────────────────────────────────────

const PROVIDERS = [
  { value: "claude",   label: "Anthropic Claude", color: "text-orange-400",  bg: "bg-orange-500/10 border-orange-500/25" },
  { value: "openai",   label: "OpenAI GPT",        color: "text-green-400",   bg: "bg-green-500/10 border-green-500/25" },
  { value: "gemini",   label: "Google Gemini",      color: "text-blue-400",    bg: "bg-blue-500/10 border-blue-500/25" },
  { value: "groq",     label: "Groq",               color: "text-violet-400",  bg: "bg-violet-500/10 border-violet-500/25" },
  { value: "mistral",  label: "Mistral AI",          color: "text-cyan-400",    bg: "bg-cyan-500/10 border-cyan-500/25" },
  { value: "cohere",   label: "Cohere",              color: "text-indigo-400",  bg: "bg-indigo-500/10 border-indigo-500/25" },
  { value: "other",    label: "Other",               color: "text-zinc-400",    bg: "bg-zinc-500/10 border-zinc-500/25" },
];

const PLATFORM_ICONS: Record<string, string> = {
  serp_api: "", gdelt: "", newsapi: "", guardian: "", nyt: "", bing_news: "",
};

const SECTIONS = [
  { value: "fetch_news",   label: "Fetch News" },
  { value: "create_post",  label: "Create Post" },
  { value: "generate_post", label: "Generate Post" },
];

// ─── Collapsible section ──────────────────────────────────────────────────────

function Section({ title, icon, badge, children, defaultOpen = true }: {
  title: string; icon: React.ReactNode; badge?: string | number; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-[#12121A] border border-white/8 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/3 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-indigo-400">{icon}</span>
          <span className="text-sm font-semibold text-white">{title}</span>
          {badge !== undefined && (
            <span className="px-2 py-0.5 rounded-full bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
              {badge}
            </span>
          )}
        </div>
        {open ? <ChevronDown className="w-4 h-4 text-zinc-500" /> : <ChevronRight className="w-4 h-4 text-zinc-500" />}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 border-t border-white/5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── API Keys section ─────────────────────────────────────────────────────────

function ApiKeysSection() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ provider: "claude", key_name: "", key_value: "" });
  const [showValue, setShowValue] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings/api-keys");
      const data = await res.json();
      setKeys(data.keys ?? []);
    } catch { toast("Failed to load API keys", "error"); }
    finally { setLoading(false); }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!form.key_name || !form.key_value) { toast("Fill all fields", "error"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/settings/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      toast("API key saved ✓", "success");
      setShowAdd(false);
      setForm({ provider: "claude", key_name: "", key_value: "" });
      load();
    } catch { toast("Failed to save key", "error"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch("/api/settings/api-keys", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      setKeys((prev) => prev.filter((k) => k.id !== id));
      toast("Key deleted", "success");
    } catch { toast("Delete failed", "error"); }
  };

  const handleToggle = async (id: string, is_active: boolean) => {
    try {
      await fetch("/api/settings/api-keys", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, is_active }) });
      setKeys((prev) => prev.map((k) => k.id === id ? { ...k, is_active } : k));
    } catch { toast("Toggle failed", "error"); }
  };

  return (
    <Section title="API Keys" icon={<Key className="w-4 h-4" />} badge={keys.length}>
      <div className="pt-4 space-y-3">
        {loading ? (
          <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-14 bg-white/5 rounded-xl animate-pulse" />)}</div>
        ) : keys.length === 0 && !showAdd ? (
          <p className="text-xs text-zinc-600 py-2">No API keys saved yet. Add one below.</p>
        ) : (
          <AnimatePresence>
            {keys.map((key) => {
              const prov = PROVIDERS.find((p) => p.value === key.provider);
              return (
                <motion.div
                  key={key.id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white/3 border border-white/6 group"
                >
                  <span className={cn("px-2 py-1 rounded-lg text-xs font-bold border shrink-0", prov?.bg ?? "bg-zinc-500/10 border-zinc-500/25", prov?.color ?? "text-zinc-400")}>
                    {prov?.label ?? key.provider}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-zinc-200 font-medium truncate">{key.key_name}</p>
                    <p className="text-xs text-zinc-600 font-mono">{key.key_value}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleToggle(key.id, !key.is_active)}
                      className={cn("transition-colors", key.is_active ? "text-green-400 hover:text-green-300" : "text-zinc-600 hover:text-zinc-400")}
                      title={key.is_active ? "Active — click to disable" : "Inactive — click to enable"}
                    >
                      {key.is_active ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                    </button>
                    <button onClick={() => handleDelete(key.id)} className="p-1 rounded text-zinc-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        {/* Add form */}
        <AnimatePresence>
          {showAdd && (
            <motion.div
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              className="border border-indigo-500/30 rounded-xl p-4 bg-indigo-600/5 space-y-3"
            >
              <p className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Add New Key</p>
              {/* Provider */}
              <div className="flex flex-wrap gap-1.5">
                {PROVIDERS.map((p) => (
                  <button key={p.value} onClick={() => setForm((f) => ({ ...f, provider: p.value }))}
                    className={cn("px-2.5 py-1 rounded-lg border text-xs font-medium transition-all", form.provider === p.value ? `${p.bg} ${p.color}` : "border-white/8 text-zinc-500 hover:text-zinc-300")}>
                    {p.label}
                  </button>
                ))}
              </div>
              <input
                placeholder="Key name (e.g. Primary Claude Key)"
                value={form.key_name} onChange={(e) => setForm((f) => ({ ...f, key_name: e.target.value }))}
                className="w-full bg-[#0D0D14] border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
              />
              <div className="relative">
                <input
                  type={showValue["new"] ? "text" : "password"}
                  placeholder="sk-ant-... or API key value"
                  value={form.key_value} onChange={(e) => setForm((f) => ({ ...f, key_value: e.target.value }))}
                  className="w-full bg-[#0D0D14] border border-white/10 rounded-lg px-3 py-2 pr-10 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 font-mono"
                />
                <button onClick={() => setShowValue((s) => ({ ...s, new: !s.new }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
                  {showValue["new"] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <motion.button onClick={handleAdd} disabled={saving} whileTap={{ scale: 0.97 }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors disabled:opacity-50">
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  Save Key
                </motion.button>
                <button onClick={() => { setShowAdd(false); setForm({ provider: "claude", key_name: "", key_value: "" }); }}
                  className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-zinc-200 transition-colors">
                  Cancel
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!showAdd && (
          <motion.button onClick={() => setShowAdd(true)} whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-white/15 text-xs text-zinc-500 hover:text-zinc-300 hover:border-white/25 transition-colors w-full">
            <Plus className="w-3.5 h-3.5" />Add API Key
          </motion.button>
        )}
      </div>
    </Section>
  );
}

// ─── Platform Integration section ─────────────────────────────────────────────

function PlatformSection() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, { api_key: string; endpoint: string }>>({});
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings/platforms");
      const data = await res.json();
      setPlatforms(data.platforms ?? []);
    } catch { toast("Failed to load platforms", "error"); }
    finally { setLoading(false); }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleToggle = async (id: string, is_active: boolean) => {
    try {
      await fetch("/api/settings/platforms", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, is_active }) });
      setPlatforms((prev) => prev.map((p) => p.id === id ? { ...p, is_active } : p));
      toast(is_active ? "Platform enabled" : "Platform disabled", "success");
    } catch { toast("Failed to update", "error"); }
  };

  const handleSave = async (id: string) => {
    const vals = editValues[id];
    if (!vals) return;
    try {
      await fetch("/api/settings/platforms", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...vals }) });
      setPlatforms((prev) => prev.map((p) => p.id === id ? { ...p, ...vals } : p));
      setEditing(null);
      toast("Platform updated ✓", "success");
    } catch { toast("Failed to save", "error"); }
  };

  const startEdit = (p: Platform) => {
    setEditing(p.id);
    setEditValues((prev) => ({ ...prev, [p.id]: { api_key: "", endpoint: p.endpoint } }));
  };

  return (
    <Section title="Platform Integration" icon={<Globe className="w-4 h-4" />} badge={platforms.filter((p) => p.is_active).length + " active"}>
      <div className="pt-4 space-y-3">
        {loading ? (
          <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />)}</div>
        ) : (
          platforms.map((p) => (
            <div key={p.id} className="border border-white/8 rounded-xl overflow-hidden">
              {/* Header */}
              <div className="flex items-center gap-3 p-3.5 bg-white/2">
                <span className="text-xl">{PLATFORM_ICONS[p.platform] ?? "🔗"}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-zinc-200 font-medium">{p.display_name}</p>
                  <p className="text-[10px] text-zinc-600 font-mono">{p.platform}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", p.is_active ? "bg-green-500/10 border-green-500/25 text-green-400" : "bg-zinc-800/60 border-zinc-700/40 text-zinc-500")}>
                    {p.is_active ? "Active" : "Inactive"}
                  </span>
                  <button onClick={() => startEdit(p)} className="p-1.5 rounded-lg bg-white/5 hover:bg-indigo-600/20 text-zinc-500 hover:text-indigo-300 transition-colors">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleToggle(p.id, !p.is_active)}
                    className={cn("transition-colors", p.is_active ? "text-green-400 hover:text-green-300" : "text-zinc-600 hover:text-zinc-400")}>
                    {p.is_active ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Edit panel */}
              <AnimatePresence>
                {editing === p.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                    className="overflow-hidden border-t border-white/8"
                  >
                    <div className="p-3.5 space-y-2.5">
                      <div className="relative">
                        <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">API Key</label>
                        <input
                          type="password"
                          placeholder="Enter API key…"
                          value={editValues[p.id]?.api_key ?? ""}
                          onChange={(e) => setEditValues((prev) => ({ ...prev, [p.id]: { ...prev[p.id], api_key: e.target.value } }))}
                          className="w-full bg-[#0D0D14] border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/40 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1 block">Endpoint (optional)</label>
                        <input
                          placeholder="https://..."
                          value={editValues[p.id]?.endpoint ?? ""}
                          onChange={(e) => setEditValues((prev) => ({ ...prev, [p.id]: { ...prev[p.id], endpoint: e.target.value } }))}
                          className="w-full bg-[#0D0D14] border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/40"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <motion.button onClick={() => handleSave(p.id)} whileTap={{ scale: 0.97 }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors">
                          <Save className="w-3 h-3" />Save
                        </motion.button>
                        <button onClick={() => setEditing(null)} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-zinc-200 transition-colors">
                          Cancel
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))
        )}
      </div>
    </Section>
  );
}

// ─── System Prompt section ────────────────────────────────────────────────────

function SystemPromptSection() {
  const [prompts, setPrompts] = useState<SystemPrompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editName, setEditName] = useState("");
  const [form, setForm] = useState({ name: "", section: "fetch_news", prompt: "" });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings/prompts");
      const data = await res.json();
      setPrompts(data.prompts ?? []);
    } catch { toast("Failed to load prompts", "error"); }
    finally { setLoading(false); }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!form.name || !form.prompt) { toast("Name and prompt are required", "error"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/settings/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      toast("Prompt saved ✓", "success");
      setShowAdd(false);
      setForm({ name: "", section: "fetch_news", prompt: "" });
      load();
    } catch { toast("Failed to save", "error"); }
    finally { setSaving(false); }
  };

  const handleSaveEdit = async (id: string) => {
    try {
      await fetch("/api/settings/prompts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, name: editName, prompt: editText }) });
      setPrompts((prev) => prev.map((p) => p.id === id ? { ...p, name: editName, prompt: editText } : p));
      setEditingId(null);
      toast("Prompt updated ✓", "success");
    } catch { toast("Update failed", "error"); }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch("/api/settings/prompts", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      setPrompts((prev) => prev.filter((p) => p.id !== id));
      toast("Prompt deleted", "success");
    } catch { toast("Delete failed", "error"); }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await fetch("/api/settings/prompts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, is_default: true }) });
      setPrompts((prev) => prev.map((p) => ({ ...p, is_default: p.id === id })));
      toast("Set as default ✓", "success");
    } catch { toast("Failed", "error"); }
  };

  return (
    <Section title="System Prompts" icon={<FileText className="w-4 h-4" />} badge={prompts.length}>
      <div className="pt-4 space-y-3">
        <p className="text-xs text-zinc-500 leading-relaxed">
          Customize the AI system prompts used for each feature. Set one as default per section and it will be used automatically.
        </p>

        {loading ? (
          <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-20 bg-white/5 rounded-xl animate-pulse" />)}</div>
        ) : (
          <AnimatePresence>
            {prompts.map((p) => {
              const sec = SECTIONS.find((s) => s.value === p.section);
              return (
                <motion.div key={p.id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }}
                  className="border border-white/8 rounded-xl overflow-hidden group"
                >
                  <div className="flex items-start gap-3 p-3.5">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        {editingId === p.id ? (
                          <input value={editName} onChange={(e) => setEditName(e.target.value)}
                            className="bg-transparent border-b border-indigo-500/50 text-sm text-white font-medium focus:outline-none w-full max-w-[200px]" />
                        ) : (
                          <p className="text-sm text-zinc-200 font-medium">{p.name}</p>
                        )}
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-zinc-500">{sec?.label ?? p.section}</span>
                        {p.is_default && <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 font-bold">DEFAULT</span>}
                      </div>
                      {editingId === p.id ? (
                        <textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={4}
                          className="w-full bg-[#0D0D14] border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-300 font-mono focus:outline-none focus:border-indigo-500/40 resize-none mt-2" />
                      ) : (
                        <p className="text-xs text-zinc-500 line-clamp-2 font-mono leading-relaxed">{p.prompt}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      {editingId === p.id ? (
                        <>
                          <button onClick={() => handleSaveEdit(p.id)} className="p-1.5 rounded bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 transition-colors"><Check className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setEditingId(null)} className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"><X className="w-3.5 h-3.5" /></button>
                        </>
                      ) : (
                        <>
                          {!p.is_default && (
                            <button onClick={() => handleSetDefault(p.id)} className="px-2 py-1 rounded text-[10px] bg-white/5 hover:bg-indigo-600/20 text-zinc-500 hover:text-indigo-300 transition-colors whitespace-nowrap">Set default</button>
                          )}
                          <button onClick={() => { setEditingId(p.id); setEditText(p.prompt); setEditName(p.name); }}
                            className="p-1.5 rounded bg-white/5 hover:bg-indigo-600/20 text-zinc-500 hover:text-indigo-300 transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded bg-white/5 hover:bg-red-600/20 text-zinc-500 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        <AnimatePresence>
          {showAdd && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="border border-indigo-500/30 rounded-xl p-4 bg-indigo-600/5 space-y-3">
              <p className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">New Prompt</p>
              <input placeholder="Prompt name…" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full bg-[#0D0D14] border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
              <div className="flex gap-2">
                {SECTIONS.map((s) => (
                  <button key={s.value} onClick={() => setForm((f) => ({ ...f, section: s.value }))}
                    className={cn("px-2.5 py-1 rounded-lg border text-xs font-medium transition-all", form.section === s.value ? "bg-indigo-600/20 border-indigo-500/40 text-indigo-200" : "border-white/8 text-zinc-500 hover:text-zinc-300")}>
                    {s.label}
                  </button>
                ))}
              </div>
              <textarea placeholder="Enter system prompt…" rows={5} value={form.prompt} onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
                className="w-full bg-[#0D0D14] border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 resize-none font-mono" />
              <div className="flex items-center gap-2">
                <motion.button onClick={handleAdd} disabled={saving} whileTap={{ scale: 0.97 }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors disabled:opacity-50">
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}Save Prompt
                </motion.button>
                <button onClick={() => setShowAdd(false)} className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-zinc-200 transition-colors">Cancel</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!showAdd && (
          <motion.button onClick={() => setShowAdd(true)} whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-white/15 text-xs text-zinc-500 hover:text-zinc-300 hover:border-white/25 transition-colors w-full">
            <Plus className="w-3.5 h-3.5" />Add System Prompt
          </motion.button>
        )}
      </div>
    </Section>
  );
}

// ─── Platform Post Settings ───────────────────────────────────────────────────

interface PlatformPostSetting {
  id: string;
  platform: string;
  display_name: string;
  icon: string;
  color: string;
  system_prompt: string;
  word_count: number;
  tone: string;
  include_hashtags: boolean;
  include_emoji: boolean;
  references: string;
  past_posts: string;
  custom_instructions: string;
  is_active: boolean;
}

const POST_TONES = [
  { value: "professional",   label: "Professional" },
  { value: "casual",         label: "Casual" },
  { value: "witty",          label: "Witty" },
  { value: "urgent",         label: "Urgent" },
  { value: "inspirational",  label: "Inspirational" },
];

const PLATFORM_COLOR: Record<string, string> = {
  twitter:    "border-sky-500/40 bg-sky-600/10 text-sky-300",
  linkedin:   "border-blue-500/40 bg-blue-600/10 text-blue-300",
  instagram:  "border-pink-500/40 bg-pink-600/10 text-pink-300",
  newsletter: "border-amber-500/40 bg-amber-600/10 text-amber-300",
};

const PLATFORM_ACTIVE: Record<string, string> = {
  twitter:    "bg-sky-600 border-sky-500 text-white",
  linkedin:   "bg-blue-600 border-blue-500 text-white",
  instagram:  "bg-pink-600 border-pink-500 text-white",
  newsletter: "bg-amber-600 border-amber-500 text-white",
};

const WORD_COUNT_LIMITS: Record<string, [number, number]> = {
  twitter:    [50,  280],
  linkedin:   [100, 700],
  instagram:  [50,  500],
  newsletter: [200, 1000],
};

function PlatformPostSection() {
  const [settings, setSettings] = useState<PlatformPostSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, PlatformPostSetting>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings/platform-post-settings");
      const data = await res.json();
      const list: PlatformPostSetting[] = data.settings ?? [];
      setSettings(list);
      // initialise drafts
      const d: Record<string, PlatformPostSetting> = {};
      list.forEach((s) => { d[s.platform] = { ...s }; });
      setDrafts(d);
    } catch { toast("Failed to load platform post settings", "error"); }
    finally { setLoading(false); }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const current = settings[activeTab];
  const draft = current ? (drafts[current.platform] ?? current) : null;

  const setDraft = (field: keyof PlatformPostSetting, value: unknown) => {
    if (!current) return;
    setDrafts((prev) => ({ ...prev, [current.platform]: { ...prev[current.platform], [field]: value } }));
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving((s) => ({ ...s, [draft.platform]: true }));
    try {
      const res = await fetch("/api/settings/platform-post-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!res.ok) throw new Error();
      // optimistically update settings list
      setSettings((prev) => prev.map((s) => s.platform === draft.platform ? { ...draft } : s));
      setSaved((s) => ({ ...s, [draft.platform]: true }));
      toast(`${draft.display_name} settings saved ✓`, "success");
      setTimeout(() => setSaved((s) => ({ ...s, [draft.platform]: false })), 2000);
    } catch { toast("Failed to save", "error"); }
    finally { setSaving((s) => ({ ...s, [draft.platform]: false })); }
  };

  const [min, max] = WORD_COUNT_LIMITS[current?.platform ?? "twitter"] ?? [50, 500];

  return (
    <Section
      title="Platform Post Settings"
      icon={<Sliders className="w-4 h-4" />}
      badge={settings.filter((s) => s.is_active).length || undefined}
      defaultOpen={false}
    >
      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="w-5 h-5 animate-spin text-zinc-600" />
        </div>
      ) : settings.length === 0 ? (
        <div className="py-8 text-center text-xs text-zinc-600">No platform settings found. Run the schema SQL first.</div>
      ) : (
        <div className="pt-4 space-y-5">
          {/* ── Platform tabs ── */}
          <div className="flex gap-2 flex-wrap">
            {settings.map((s, i) => (
              <button
                key={s.platform}
                onClick={() => setActiveTab(i)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
                  i === activeTab
                    ? PLATFORM_ACTIVE[s.platform] ?? "bg-indigo-600 border-indigo-500 text-white"
                    : (PLATFORM_COLOR[s.platform] ?? "border-white/10 text-zinc-400 hover:border-white/20")
                )}
              >
                <span className="text-sm leading-none">{s.icon}</span>
                {s.display_name}
              </button>
            ))}
          </div>

          {draft && (
            <AnimatePresence mode="wait">
              <motion.div
                key={draft.platform}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                {/* Active toggle */}
                <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/3 border border-white/8">
                  <span className="text-xs text-zinc-400 font-medium">Enable {draft.display_name} generation</span>
                  <button
                    onClick={() => setDraft("is_active", !draft.is_active)}
                    className="flex items-center gap-1.5 transition-colors"
                  >
                    {draft.is_active
                      ? <ToggleRight className="w-5 h-5 text-indigo-400" />
                      : <ToggleLeft className="w-5 h-5 text-zinc-600" />}
                    <span className={cn("text-xs font-medium", draft.is_active ? "text-indigo-300" : "text-zinc-600")}>
                      {draft.is_active ? "On" : "Off"}
                    </span>
                  </button>
                </div>

                {/* System prompt */}
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                    <FileText className="w-3.5 h-3.5" />System Prompt
                  </label>
                  <textarea
                    value={draft.system_prompt}
                    onChange={(e) => setDraft("system_prompt", e.target.value)}
                    rows={4}
                    placeholder="Describe how Claude should write posts for this platform..."
                    className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 resize-none leading-relaxed"
                  />
                </div>

                {/* Word count slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                      <Clock className="w-3.5 h-3.5" />
                      {draft.platform === "twitter" ? "Character" : "Word"} Count
                    </label>
                    <span className="text-xs font-mono font-bold text-indigo-300">{draft.word_count}</span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={draft.word_count}
                    onChange={(e) => setDraft("word_count", Number(e.target.value))}
                    className="w-full h-1.5 rounded-full appearance-none bg-white/10 accent-indigo-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-600">
                    <span>{min}</span><span>{max}</span>
                  </div>
                </div>

                {/* Tone */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400">Tone</label>
                  <div className="flex gap-2 flex-wrap">
                    {POST_TONES.map((t) => (
                      <button
                        key={t.value}
                        onClick={() => setDraft("tone", t.value)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-medium border transition-all",
                          draft.tone === t.value
                            ? "bg-indigo-600/20 border-indigo-500/50 text-indigo-300"
                            : "border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300"
                        )}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hashtags + Emoji toggles */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setDraft("include_hashtags", !draft.include_hashtags)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-all",
                      draft.include_hashtags
                        ? "bg-indigo-600/10 border-indigo-500/30 text-indigo-300"
                        : "border-white/8 text-zinc-500 hover:border-white/15"
                    )}
                  >
                    <Hash className="w-3.5 h-3.5" />
                    Hashtags {draft.include_hashtags ? "On" : "Off"}
                  </button>
                  <button
                    onClick={() => setDraft("include_emoji", !draft.include_emoji)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-all",
                      draft.include_emoji
                        ? "bg-violet-600/10 border-violet-500/30 text-violet-300"
                        : "border-white/8 text-zinc-500 hover:border-white/15"
                    )}
                  >
                    <Smile className="w-3.5 h-3.5" />
                    Emoji {draft.include_emoji ? "On" : "Off"}
                  </button>
                </div>

                {/* References */}
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                    <BookOpen className="w-3.5 h-3.5" />References
                    <span className="text-zinc-600 font-normal">(URLs, key facts, or stats to include)</span>
                  </label>
                  <textarea
                    value={draft.references}
                    onChange={(e) => setDraft("references", e.target.value)}
                    rows={3}
                    placeholder={"https://example.com/study\n'42% of users prefer short-form content'\nCompany blog: https://..."}
                    className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 resize-none leading-relaxed font-mono"
                  />
                </div>

                {/* Past posts */}
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                    <Pencil className="w-3.5 h-3.5" />Past Posts
                    <span className="text-zinc-600 font-normal">(examples for style + voice matching)</span>
                  </label>
                  <textarea
                    value={draft.past_posts}
                    onChange={(e) => setDraft("past_posts", e.target.value)}
                    rows={4}
                    placeholder={"Paste 1-3 example posts that represent your voice:\n\n---\nExample post 1...\n---\nExample post 2..."}
                    className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 resize-none leading-relaxed"
                  />
                </div>

                {/* Custom instructions */}
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                    <Globe className="w-3.5 h-3.5" />Custom Instructions
                    <span className="text-zinc-600 font-normal">(always injected into this platform's prompt)</span>
                  </label>
                  <textarea
                    value={draft.custom_instructions}
                    onChange={(e) => setDraft("custom_instructions", e.target.value)}
                    rows={2}
                    placeholder="e.g. Always mention our product name. Avoid mentioning competitors. Use our brand tagline."
                    className="w-full bg-[#0A0A0F] border border-white/10 rounded-lg px-3 py-2.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 resize-none leading-relaxed"
                  />
                </div>

                {/* Save button */}
                <div className="flex justify-end pt-1">
                  <motion.button
                    onClick={handleSave}
                    disabled={saving[draft.platform] || saved[draft.platform]}
                    whileTap={!saving[draft.platform] ? { scale: 0.97 } : {}}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-all",
                      saved[draft.platform]
                        ? "bg-green-500/10 border-green-500/30 text-green-400"
                        : saving[draft.platform]
                        ? "bg-white/5 border-white/10 text-zinc-400 cursor-wait"
                        : "bg-indigo-600/20 border-indigo-500/40 text-indigo-300 hover:bg-indigo-600/30"
                    )}
                  >
                    {saving[draft.platform] ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : saved[draft.platform] ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    {saved[draft.platform] ? "Saved!" : saving[draft.platform] ? "Saving…" : "Save Changes"}
                  </motion.button>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      )}
    </Section>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  return (
    <div className="p-6 max-w-2xl mx-auto">
      <BlurFade delay={0}>
        <div className="mb-8">
          <h1 className="text-xl font-bold text-white">Settings</h1>
          <p className="text-zinc-500 text-xs mt-0.5">Manage API keys, platform integrations, and system prompts</p>
        </div>
      </BlurFade>

      <div className="space-y-4">
        <BlurFade delay={0.05}><ApiKeysSection /></BlurFade>
        <BlurFade delay={0.1}><PlatformSection /></BlurFade>
        <BlurFade delay={0.15}><PlatformPostSection /></BlurFade>
        <BlurFade delay={0.2}><SystemPromptSection /></BlurFade>
      </div>
    </div>
  );
}
