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
  setIsDirty: (dirty: boolean) => void;
  registerDirtyChecker: (id: string, checker: () => boolean) => void;
  unregisterDirtyChecker: (id: string) => void;
  pendingNavigation: string | null;
  confirmNavigation: () => void;
  cancelNavigation: () => void;
  tryNavigate: (targetSection: string, onNavigate: () => void) => void;
}

const SettingsFormDirtyContext = createContext<SettingsFormDirtyContextValue | null>(null);

export function useSettingsFormDirtyContext() {
  const context = useContext(SettingsFormDirtyContext);
  if (!context) {
    return {
      isDirty: false,
      setIsDirty: () => {},
      registerDirtyChecker: () => {},
      unregisterDirtyChecker: () => {},
      pendingNavigation: null,
      confirmNavigation: () => {},
      cancelNavigation: () => {},
      tryNavigate: (_targetSection: string, onNavigate: () => void) => onNavigate(),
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
  const pendingOnNavigateRef = useRef<(() => void) | null>(null);
  const dirtyCheckersRef = useRef<Map<string, () => boolean>>(new Map());

  useEffect(() => {
    const hasAnyDirty = () => {
      for (const checker of dirtyCheckersRef.current.values()) {
        if (checker()) {
          return true;
        }
      }
      return false;
    };

    setIsDirty(hasAnyDirty());
  }, []);

  const registerDirtyChecker = useCallback((id: string, checker: () => boolean) => {
    dirtyCheckersRef.current.set(id, checker);
  }, []);

  const unregisterDirtyChecker = useCallback((id: string) => {
    dirtyCheckersRef.current.delete(id);
  }, []);

  const updateIsDirty = useCallback(() => {
    let hasDirty = false;
    for (const checker of dirtyCheckersRef.current.values()) {
      if (checker()) {
        hasDirty = true;
        break;
      }
    }
    setIsDirty(hasDirty);
  }, []);

  const setIsDirtyWithUpdate = useCallback((dirty: boolean) => {
    setIsDirty(dirty);
  }, []);

  const tryNavigate = useCallback((targetSection: string, onNavigate: () => void) => {
    let hasDirty = false;
    for (const checker of dirtyCheckersRef.current.values()) {
      if (checker()) {
        hasDirty = true;
        break;
      }
    }

    if (hasDirty) {
      setPendingNavigation(targetSection);
      pendingOnNavigateRef.current = onNavigate;
    } else {
      onNavigate();
    }
  }, []);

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
      let hasDirty = false;
      for (const checker of dirtyCheckersRef.current.values()) {
        if (checker()) {
          hasDirty = true;
          break;
        }
      }

      if (hasDirty) {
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
    setIsDirty: setIsDirtyWithUpdate,
    registerDirtyChecker,
    unregisterDirtyChecker,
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
        title="Unsaved Changes"
        description="You have unsaved changes that will be lost if you leave this page. Are you sure you want to continue?"
        confirmText="Leave without saving"
        cancelText="Stay and save"
      />
    </SettingsFormDirtyContext.Provider>
  );
}
