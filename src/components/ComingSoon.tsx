"use client";
import { motion } from "framer-motion";
import { BlurFade } from "@/components/magic-ui/blur-fade";

export function ComingSoon({ section, icon }: { section: string; icon: string }) {
  return (
    <div className="flex items-center justify-center min-h-full p-8">
      <BlurFade>
        <div className="relative group">
          {/* Card glow */}
          <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl opacity-20 blur-sm group-hover:opacity-30 transition-opacity" />
          <div className="relative bg-[#12121A] border border-white/10 rounded-2xl p-12 text-center max-w-md">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
              className="text-6xl mb-6"
            >
              {icon}
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-2xl font-bold text-white mb-3"
            >
              {section}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-zinc-400 text-sm leading-relaxed"
            >
              This section is under construction. The AI-powered features for{" "}
              <span className="text-indigo-400">{section}</span> will be available soon.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="mt-6 h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent"
            />
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
              Coming Soon
            </motion.div>
          </div>
        </div>
      </BlurFade>
    </div>
  );
}
