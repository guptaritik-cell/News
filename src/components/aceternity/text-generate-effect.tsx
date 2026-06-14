"use client";
import { motion, stagger, useAnimate } from "framer-motion";
import { useEffect } from "react";

export function TextGenerateEffect({ words, className }: { words: string; className?: string }) {
  const [scope, animate] = useAnimate();
  const wordsArray = words.split(" ");

  useEffect(() => {
    animate(
      "span",
      { opacity: 1 },
      { duration: 0.2, delay: stagger(0.1) }
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div ref={scope} className={className}>
      {wordsArray.map((word, idx) => (
        <motion.span key={idx} className="opacity-0 mr-1">
          {word}
        </motion.span>
      ))}
    </motion.div>
  );
}
