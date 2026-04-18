"use client";

import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export type SaveStatus = "idle" | "saving" | "success" | "error";

interface SaveStatusIndicatorProps {
  status: SaveStatus;
  className?: string;
}

const statusConfig = {
  idle: {
    icon: null,
    text: null,
    color: "text-muted-foreground",
  },
  saving: {
    icon: Loader2,
    text: "Saving…",
    color: "text-primary",
  },
  success: {
    icon: CheckCircle2,
    text: "Saved",
    color: "text-green-600 dark:text-green-400",
  },
  error: {
    icon: XCircle,
    text: "Error",
    color: "text-destructive",
  },
};

export function SaveStatusIndicator({
  status,
  className,
}: SaveStatusIndicatorProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  if (status === "idle") {
    return null;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={status}
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -5 }}
        transition={{ duration: 0.2 }}
        className={`flex items-center gap-2 text-sm font-medium ${config.color} ${className || ""}`}
        role="status"
        aria-live="polite"
      >
        {Icon && (
          <Icon
            className={`h-4 w-4 ${status === "saving" ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
        )}
        {config.text && <span>{config.text}</span>}
      </motion.div>
    </AnimatePresence>
  );
}
