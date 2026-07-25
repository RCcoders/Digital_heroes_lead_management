"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { STATUS_CONFIG } from "@/types";
import type { LeadStatus } from "@/types";

interface StatusBadgeProps {
  status: LeadStatus;
  /** Set to true to trigger the "stamp" animation */
  animate?: boolean;
  size?: "sm" | "md";
}

// ── Signature moment: the "stamp" transition ─────────────────────────────────
// When status changes, we animate a clip-path wipe from left to right,
// giving a satisfying physical stamp-like feel. Uses CSS animation, 
// respects prefers-reduced-motion via the global CSS rule.
export default function StatusBadge({
  status,
  animate = false,
  size = "md",
}: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const [isAnimating, setIsAnimating] = useState(false);
  const prevStatus = useRef<LeadStatus>(status);

  useEffect(() => {
    if (status !== prevStatus.current) {
      setIsAnimating(true);
      prevStatus.current = status;
      const timer = setTimeout(() => setIsAnimating(false), 350);
      return () => clearTimeout(timer);
    }
  }, [status]);

  return (
    <span
      role="status"
      aria-label={`Status: ${config.label}`}
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        config.bgClass,
        config.colorClass,
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
        isAnimating && "status-badge is-animating"
      )}
      style={{
        transition: "background-color 0.3s ease, color 0.3s ease",
      }}
    >
      <span
        className={clsx(
          "rounded-full flex-shrink-0",
          config.dotClass,
          size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2"
        )}
      />
      {config.label}
    </span>
  );
}
