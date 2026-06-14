"use client";
import React from "react";
import { motion } from "framer-motion";

export function MovingBorder({
  children,
  className,
  containerClassName,
  borderClassName,
  as: Component = "button",
  ...otherProps
}: {
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
  borderClassName?: string;
  as?: React.ElementType;
  [key: string]: unknown;
}) {
  return (
    <Component
      className={`relative p-[1px] overflow-hidden rounded-lg ${containerClassName}`}
      {...otherProps}
    >
      <motion.div
        className={`absolute inset-0 rounded-lg ${borderClassName}`}
        style={{
          background: "linear-gradient(90deg, #4F46E5, #7C3AED, #4F46E5)",
          backgroundSize: "200% 100%",
        }}
        animate={{ backgroundPosition: ["0% 0%", "200% 0%"] }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
      />
      <div className={`relative bg-[#12121A] rounded-lg ${className}`}>
        {children}
      </div>
    </Component>
  );
}
