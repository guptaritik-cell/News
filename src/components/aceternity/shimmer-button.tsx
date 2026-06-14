"use client";
import React from "react";
import { cn } from "@/lib/utils";

export function ShimmerButton({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative inline-flex items-center justify-center px-6 py-2 overflow-hidden rounded-lg",
        "bg-indigo-600 text-white font-medium",
        "before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite]",
        "before:bg-gradient-to-r before:from-transparent before:via-white/10 before:to-transparent",
        className
      )}
    >
      {children}
    </button>
  );
}
