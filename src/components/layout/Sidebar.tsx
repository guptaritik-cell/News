"use client";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion, type Transition } from "framer-motion";
import { Zap, PenLine, Archive, BookMarked, Settings, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Fetch News", icon: Zap, href: "/fetch-news", showPulse: true },
  { label: "Create Post", icon: PenLine, href: "/create-post" },
  { label: "News Archive", icon: Archive, href: "/archive", showBadge: true },
  { label: "Post Archive", icon: BookMarked, href: "/post-archive" },
  { label: "Settings", icon: Settings, href: "/settings" },
];

function useArchiveCount() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchCount = async () => {
      try {
        const res = await fetch("/api/archive?count=1");
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setCount(data.count ?? 0);
      } catch {
        // silently fail — badge is non-critical
      }
    };
    fetchCount();
    return () => { cancelled = true; };
  }, []);

  return count;
}

// Desktop sidebar
export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const archiveCount = useArchiveCount();
  const shouldReduceMotion = useReducedMotion();

  const transition: Transition = shouldReduceMotion ? { duration: 0 } : { duration: 0.3, ease: "easeInOut" as const };

  return (
    <motion.aside
      layout
      animate={{ width: collapsed ? 64 : 240 }}
      transition={transition}
      className="relative flex-shrink-0 h-screen bg-[#0D0D14] border-r border-white/5 flex-col overflow-hidden hidden md:flex"
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-3 border-b border-white/5">
        <AnimatePresence mode="wait">
          {collapsed ? (
            <motion.div
              key="collapsed"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-center w-full"
            >
              {/* Small square logo crop when collapsed */}
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-white/5 flex-shrink-0">
                <img
                  src="https://aiworld-summit.com/wp-content/uploads/2023/12/AI-NEWS-logo.png"
                  alt="AI News"
                  className="w-full h-full object-cover object-left"
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="expanded"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full"
            >
              <img
                src="https://aiworld-summit.com/wp-content/uploads/2023/12/AI-NEWS-logo.png"
                alt="AI News"
                className="h-9 w-auto object-contain object-left"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1">
        {NAV_ITEMS.map((item, index) => {
          const isActive = pathname === item.href || (pathname === "/" && item.href === "/fetch-news");
          const Icon = item.icon;
          const showCount = item.showBadge && archiveCount !== null && archiveCount > 0;

          return (
            <motion.button
              key={item.href}
              initial={shouldReduceMotion ? false : { opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05, duration: 0.3 }}
              onClick={() => router.push(item.href)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors relative group",
                isActive
                  ? "bg-indigo-600/20 text-indigo-300"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"
              )}
              whileHover={!isActive && !shouldReduceMotion ? { x: 2 } : {}}
              whileTap={!shouldReduceMotion ? { scale: 0.97 } : {}}
            >
              {isActive && (
                <motion.div
                  layoutId="activeNav"
                  className="absolute inset-0 rounded-lg bg-indigo-600/10 border-l-2 border-indigo-500"
                  transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 30 }}
                />
              )}

              {/* Icon + pulse dot */}
              <span className="relative flex-shrink-0 z-10">
                <Icon className="w-4 h-4" />
                {item.showPulse && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-green-400">
                    <span className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-75" />
                  </span>
                )}
              </span>

              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={shouldReduceMotion ? false : { opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden whitespace-nowrap relative z-10 flex-1 text-left"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>

              {/* Archive count badge */}
              {!collapsed && showCount && (
                <motion.span
                  key={archiveCount}
                  initial={shouldReduceMotion ? false : { scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 25 }}
                  className="relative z-10 flex-shrink-0 min-w-[18px] h-[18px] rounded-full bg-indigo-500/30 border border-indigo-500/50 text-indigo-300 text-[10px] font-bold flex items-center justify-center px-1"
                >
                  {archiveCount! > 99 ? "99+" : archiveCount}
                </motion.span>
              )}
            </motion.button>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="p-2 border-t border-white/5">
        <motion.button
          onClick={() => setCollapsed(!collapsed)}
          whileTap={!shouldReduceMotion ? { scale: 0.95 } : {}}
          className="w-full flex items-center justify-center p-2 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-white/5 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </motion.button>
      </div>
    </motion.aside>
  );
}

// Mobile bottom nav (visible on < md)
export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const archiveCount = useArchiveCount();
  const shouldReduceMotion = useReducedMotion();

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0D0D14]/95 backdrop-blur-md border-t border-white/8 flex items-center justify-around px-2 py-2 safe-area-pb">
      {NAV_ITEMS.map((item) => {
        const isActive = pathname === item.href || (pathname === "/" && item.href === "/fetch-news");
        const Icon = item.icon;
        const showCount = item.showBadge && archiveCount !== null && archiveCount > 0;

        return (
          <motion.button
            key={item.href}
            onClick={() => router.push(item.href)}
            whileTap={!shouldReduceMotion ? { scale: 0.9 } : {}}
            className={cn(
              "flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl relative transition-colors",
              isActive ? "text-indigo-400" : "text-zinc-500"
            )}
          >
            {isActive && (
              <motion.div
                layoutId="mobileActiveNav"
                className="absolute inset-0 rounded-xl bg-indigo-600/15"
                transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative">
              <Icon className="w-5 h-5 relative z-10" />
              {item.showPulse && (
                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-green-400">
                  <span className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-75" />
                </span>
              )}
              {showCount && (
                <span className="absolute -top-1 -right-1.5 min-w-[14px] h-[14px] rounded-full bg-indigo-500 text-white text-[9px] font-bold flex items-center justify-center px-0.5 z-20">
                  {archiveCount! > 9 ? "9+" : archiveCount}
                </span>
              )}
            </span>
            <span className={cn("text-[10px] font-medium relative z-10", isActive ? "text-indigo-300" : "text-zinc-600")}>
              {item.label.split(" ")[0]}
            </span>
          </motion.button>
        );
      })}
    </nav>
  );
}
