"use client";

import { CheckCircle2, XCircle, Loader2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export type SaveStatus = "idle" | "saving" | "success" | "error";

interface SaveStatusIndicatorProps {
  status: SaveStatus;
  savingText?: string;
  successText?: string;
  errorText?: string;
  idleText?: string;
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
    color: "text-primary",
  },
  success: {
    icon: CheckCircle2,
    color: "text-green-600 dark:text-green-400",
  },
  error: {
    icon: XCircle,
    color: "text-destructive",
  },
};

export function SaveStatusIndicator({
  status,
  savingText = "Saving…",
  successText = "Saved",
  errorText = "Failed to save",
  idleText,
  className,
}: SaveStatusIndicatorProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  const getText = () => {
    switch (status) {
      case "saving":
        return savingText;
      case "success":
        return successText;
      case "error":
        return errorText;
      case "idle":
        return idleText;
      default:
        return null;
    }
  };

  const text = getText();

  if (status === "idle" && !idleText) {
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
        className={`flex items-center gap-2 text-sm ${config.color} ${className || ""}`}
      >
        {Icon && <Icon className={`h-4 w-4 ${status === "saving" ? "animate-spin" : ""}`} />}
        {text && <span>{text}</span>}
      </motion.div>
    </AnimatePresence>
  );
}

interface UnsavedChangesBadgeProps {
  isDirty: boolean;
  className?: string;
}

export function UnsavedChangesBadge({
  isDirty,
  className,
}: UnsavedChangesBadgeProps) {
  if (!isDirty) return null;

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 ${className || ""}`}
    >
      <AlertCircle className="h-3 w-3" />
      Unsaved changes
    </motion.span>
  );
}
