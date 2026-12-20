import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/services/api";
import type { AIStatus } from "@/types";

interface AIStatusContextValue {
  status: AIStatus | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

const AIStatusContext = createContext<AIStatusContextValue | null>(null);

export function AIStatusProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AIStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAIStatus();
      setStatus(data);
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <AIStatusContext.Provider value={{ status, loading, refresh }}>
      {children}
    </AIStatusContext.Provider>
  );
}

export function useAIStatus(): AIStatusContextValue {
  const ctx = useContext(AIStatusContext);
  if (!ctx) throw new Error("useAIStatus must be used inside AIStatusProvider");
  return ctx;
}
