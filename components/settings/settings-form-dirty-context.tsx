"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { UnsavedChangesDialog } from "./unsaved-changes-dialog";

interface SettingsFormDirtyContextValue {
  isDirty: boolean;
  setFormDirty: (formId: string, dirty: boolean) => void;
  pendingNavigation: string | null;
  confirmNavigation: () => void;
  cancelNavigation: () => void;
  tryNavigate: (targetSection: string, onNavigate: () => void) => boolean;
}

const SettingsFormDirtyContext = createContext<SettingsFormDirtyContextValue | null>(null);

export function useSettingsFormDirtyContext() {
  const context = useContext(SettingsFormDirtyContext);
  if (!context) {
    return {
      isDirty: false,
      setFormDirty: () => {},
      pendingNavigation: null,
      confirmNavigation: () => {},
      cancelNavigation: () => {},
      tryNavigate: (_targetSection: string, onNavigate: () => void) => {
        onNavigate();
        return true;
      },
    };
  }
  return context;
}

interface SettingsFormDirtyProviderProps {
  children: ReactNode;
}

export function SettingsFormDirtyProvider({ children }: SettingsFormDirtyProviderProps) {
  const [isDirty, setIsDirty] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);
  const dirtyFormsRef = useRef<Set<string>>(new Set());
  const pendingOnNavigateRef = useRef<(() => void) | null>(null);

  const updateIsDirty = useCallback(() => {
    const hasDirty = dirtyFormsRef.current.size > 0;
    setIsDirty(hasDirty);
  }, []);

  const setFormDirty = useCallback(
    (formId: string, dirty: boolean) => {
      if (dirty) {
        dirtyFormsRef.current.add(formId);
      } else {
        dirtyFormsRef.current.delete(formId);
      }
      updateIsDirty();
    },
    [updateIsDirty]
  );

  const tryNavigate = useCallback(
    (targetSection: string, onNavigate: () => void): boolean => {
      const hasDirty = dirtyFormsRef.current.size > 0;

      if (hasDirty) {
        setPendingNavigation(targetSection);
        pendingOnNavigateRef.current = onNavigate;
        return false;
      }

      onNavigate();
      return true;
    },
    []
  );

  const confirmNavigation = useCallback(() => {
    setPendingNavigation(null);
    if (pendingOnNavigateRef.current) {
      const onNavigate = pendingOnNavigateRef.current;
      pendingOnNavigateRef.current = null;
      onNavigate();
    }
  }, []);

  const cancelNavigation = useCallback(() => {
    setPendingNavigation(null);
    pendingOnNavigateRef.current = null;
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirtyFormsRef.current.size > 0) {
        const message = "You have unsaved changes. Are you sure you want to leave?";
        event.preventDefault();
        event.returnValue = message;
        return message;
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const value: SettingsFormDirtyContextValue = {
    isDirty,
    setFormDirty,
    pendingNavigation,
    confirmNavigation,
    cancelNavigation,
    tryNavigate,
  };

  return (
    <SettingsFormDirtyContext.Provider value={value}>
      {children}
      <UnsavedChangesDialog
        open={pendingNavigation !== null}
        onConfirm={confirmNavigation}
        onCancel={cancelNavigation}
      />
    </SettingsFormDirtyContext.Provider>
  );
}
