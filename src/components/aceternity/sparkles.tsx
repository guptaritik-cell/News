"use client";
import React from "react";
import { motion } from "framer-motion";

const random = (min: number, max: number) => Math.random() * (max - min) + min;

function Sparkle({ style }: { style: React.CSSProperties }) {
  return (
    <motion.span
      style={style}
      className="absolute block w-1 h-1 rounded-full bg-indigo-400"
      initial={{ scale: 0, opacity: 1 }}
      animate={{ scale: [0, 1, 0], opacity: [1, 1, 0] }}
      transition={{ duration: random(0.6, 1.2), repeat: Infinity, delay: random(0, 2) }}
    />
  );
}

export function SparklesCore({ className }: { className?: string }) {
  const sparkles = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    style: {
      top: `${random(0, 100)}%`,
      left: `${random(0, 100)}%`,
    } as React.CSSProperties,
  }));

  return (
    <span className={`relative inline-block ${className}`}>
      {sparkles.map((s) => (
        <Sparkle key={s.id} style={s.style} />
      ))}
    </span>
  );
}
