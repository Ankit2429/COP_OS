import { useState, useEffect, useCallback } from "react";
import { db, type HermesFileRecord, hasMasterSessionKey } from "../lib/db";

export interface HermesMemoryState {
  files: HermesFileRecord[];
  isLoading: boolean;
  error: string | null;
}

export function useHermesMemory() {
  const [state, setState] = useState<HermesMemoryState>({
    files: [],
    isLoading: false,
    error: null,
  });

  const loadMemoryFiles = useCallback(async () => {
    if (!hasMasterSessionKey()) {
      setState((prev) => ({ ...prev, files: [], error: "E2EE session key required to unlock memory." }));
      return;
    }
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const records = await db.hermesFiles.toArray();
      setState({ files: records, isLoading: false, error: null });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : "Failed to load memory files",
      }));
    }
  }, []);

  const saveMemoryFile = useCallback(async (path: string, category: string, content: string, annotations: Record<string, unknown> = {}) => {
    if (!hasMasterSessionKey()) {
      throw new Error("Cannot save: Master E2EE session key is missing.");
    }
    try {
      const existing = await db.hermesFiles.where("path").equals(path).first();
      const record: HermesFileRecord = {
        path,
        category,
        content,
        annotations,
        lastModified: Date.now(),
      };
      if (existing?.id) {
        record.id = existing.id;
      }
      await db.hermesFiles.put(record);
      await loadMemoryFiles();
    } catch (err) {
      console.error("[Hermes Memory] Failed to save memory:", err);
      throw err;
    }
  }, [loadMemoryFiles]);

  const deleteMemoryFile = useCallback(async (id: number) => {
    try {
      await db.hermesFiles.delete(id);
      await loadMemoryFiles();
    } catch (err) {
      console.error("[Hermes Memory] Failed to delete memory:", err);
      throw err;
    }
  }, [loadMemoryFiles]);

  useEffect(() => {
    void loadMemoryFiles();
  }, [loadMemoryFiles]);

  return {
    ...state,
    loadMemoryFiles,
    saveMemoryFile,
    deleteMemoryFile,
  };
}
