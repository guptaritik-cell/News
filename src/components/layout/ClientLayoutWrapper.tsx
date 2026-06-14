"use client";

import { usePathname } from "next/navigation";
import { Sidebar, MobileNav } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { BackgroundBeams } from "@/components/aceternity/background-beams";

const FULL_SCREEN_PATHS = ["/", "/login"];

export function ClientLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFullScreen = FULL_SCREEN_PATHS.includes(pathname);

  if (isFullScreen) {
    return (
      <div className="min-h-screen bg-[#0A0A0F]">
        {children}
      </div>
    );
  }

  return (
    <>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-auto relative pb-16 md:pb-0">
            <BackgroundBeams className="opacity-[0.08]" />
            <div className="relative z-10">{children}</div>
          </main>
        </div>
      </div>
      <MobileNav />
    </>
  );
}
