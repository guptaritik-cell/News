"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Zap, PenLine, Archive, BookMarked, Sliders, FileText,
  ArrowRight, ChevronRight, Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const LOGO = "https://aiworld-summit.com/wp-content/uploads/2023/12/AI-NEWS-logo.png";

const FEATURES = [
  {
    icon: <Zap className="w-5 h-5" />,
    color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
    title: "Fetch News",
    desc: "Pull AI-curated articles across 12+ categories. Multi-select topics, set freshness filters, auto-saved to your archive.",
  },
  {
    icon: <PenLine className="w-5 h-5" />,
    color: "text-violet-400 bg-violet-500/10 border-violet-500/20",
    title: "Create Post",
    desc: "Turn any news article into platform-native social posts for Twitter, LinkedIn, Instagram, and Newsletter in one click.",
  },
  {
    icon: <Archive className="w-5 h-5" />,
    color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
    title: "News Archive",
    desc: "Every article auto-saved with UUID, filterable by category and tag. Export to CSV, view full content, manage your library.",
  },
  {
    icon: <BookMarked className="w-5 h-5" />,
    color: "text-pink-400 bg-pink-500/10 border-pink-500/20",
    title: "Post Archive",
    desc: "Track every generated post across all platforms. See cost per post, token usage, reach estimates and timestamps.",
  },
  {
    icon: <Sliders className="w-5 h-5" />,
    color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    title: "Platform Settings",
    desc: "Configure tone, style, hashtags, word count, references and past posts separately for each social platform.",
  },
  {
    icon: <FileText className="w-5 h-5" />,
    color: "text-green-400 bg-green-500/10 border-green-500/20",
    title: "System Prompts",
    desc: "Manage custom AI prompts per feature section. Set defaults, add references and maintain brand voice across all outputs.",
  },
];

const STATS = [
  { value: "12+", label: "News Categories" },
  { value: "5",   label: "Social Platforms" },
  { value: "AI",  label: "Real-time Fetch" },
  { value: "∞",   label: "Posts Generated" },
];

export default function LandingPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white overflow-x-hidden">
      {/* Ambient background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <motion.div
          className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-indigo-600/10 blur-[120px]"
          animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.6, 0.4] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-violet-600/10 blur-[120px]"
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        />
        <motion.div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full bg-indigo-900/20 blur-[100px]"
          animate={{ opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        />
      </div>

      {/* Nav bar */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 flex items-center justify-between px-6 md:px-12 h-16 border-b border-white/5"
      >
        <img src={LOGO} alt="AI News" className="h-8 object-contain" />
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/fetch-news")}
            className="px-3 py-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
          >
            Dashboard
          </button>
          <motion.button
            onClick={() => router.push("/login")}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 transition-colors"
          >
            Sign In <ChevronRight className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      </motion.nav>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center text-center px-6 pt-20 pb-16 md:pt-28 md:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <img src={LOGO} alt="AI News" className="h-20 md:h-28 object-contain mx-auto mb-8" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-6"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Powered by Claude AI
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-tight mb-6 max-w-4xl"
        >
          Your{" "}
          <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
            AI-Powered
          </span>{" "}
          News Intelligence Hub
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35 }}
          className="text-lg md:text-xl text-zinc-400 max-w-2xl mb-10 leading-relaxed"
        >
          Fetch trending news with AI, instantly transform articles into platform-native
          social posts, and track every piece of content — all in one intelligent dashboard.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45 }}
          className="flex flex-col sm:flex-row items-center gap-3"
        >
          <motion.button
            onClick={() => router.push("/login")}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold text-base hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/20"
          >
            Get Started <ArrowRight className="w-4 h-4" />
          </motion.button>
          <motion.button
            onClick={() => router.push("/fetch-news")}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 px-7 py-3.5 rounded-xl border border-white/15 text-zinc-300 font-semibold text-base hover:border-white/30 hover:text-white transition-colors"
          >
            View Dashboard
          </motion.button>
        </motion.div>
      </section>

      {/* Stats bar */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6 }}
        className="relative z-10 mx-6 md:mx-12 mb-16"
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="flex flex-col items-center gap-1 py-5 px-4 rounded-2xl bg-white/3 border border-white/8"
            >
              <span className="text-3xl font-extrabold text-white">{s.value}</span>
              <span className="text-xs text-zinc-500 font-medium">{s.label}</span>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Features grid */}
      <section className="relative z-10 px-6 md:px-12 pb-20 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
            Everything you need to stay informed
          </h2>
          <p className="text-zinc-500 text-sm max-w-xl mx-auto">
            From AI-fetched news to ready-to-publish social posts — the complete workflow in one platform.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.07 }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group p-5 rounded-2xl bg-[#12121A] border border-white/8 hover:border-white/15 transition-colors cursor-default"
            >
              <div className={cn("inline-flex items-center justify-center w-10 h-10 rounded-xl border mb-4", f.color)}>
                {f.icon}
              </div>
              <h3 className="text-sm font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-xs text-zinc-500 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 px-6 md:px-12 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <img src={LOGO} alt="AI News" className="h-7 object-contain" />
        <p className="text-xs text-zinc-600">
          Powered by{" "}
          <span className="text-indigo-400 font-medium">Claude AI</span>
          {" "}· Built for news intelligence
        </p>
      </footer>
    </div>
  );
}
