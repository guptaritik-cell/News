"use client";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";

const BREADCRUMB_MAP: Record<string, string> = {
  "/fetch-news": "Fetch News",
  "/create-post": "Create Post",
  "/archive": "News Archive",
  "/trending": "Trending Topics",
  "/settings": "Settings",
};

export function Header() {
  const pathname = usePathname();
  const pageName = BREADCRUMB_MAP[pathname] ?? "Dashboard";

  return (
    <header className="h-16 border-b border-white/5 flex items-center px-6 bg-[#0A0A0F]/80 backdrop-blur-sm">
      <div className="flex items-center gap-2 text-sm text-zinc-400">
        <Home className="w-3.5 h-3.5" />
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-zinc-200 font-medium">{pageName}</span>
      </div>
    </header>
  );
}
