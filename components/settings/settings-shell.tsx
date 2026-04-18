"use client";

import { SettingsFormDirtyProvider } from "./settings-form-dirty-context";
import type { ReactNode } from "react";

interface SettingsShellProps {
  children: ReactNode;
}

export function SettingsShell({ children }: SettingsShellProps) {
  return (
    <SettingsFormDirtyProvider>
      {children}
    </SettingsFormDirtyProvider>
  );
}
