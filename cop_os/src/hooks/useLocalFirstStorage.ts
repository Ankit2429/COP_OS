import { useState, useEffect, useCallback } from "react";
import {
  db,
  setMasterSessionKey,
  clearMasterSessionKey,
  hasMasterSessionKey,
  type UserPersonaRecord,
  type WorkspaceFileRecord,
  type InteractionHistoryRecord,
} from "../lib/db";

export function useLocalFirstStorage() {
  const [isUnlocked, setIsUnlocked] = useState(hasMasterSessionKey());
  const [persona, setPersona] = useState<UserPersonaRecord | null>(null);

  const unlockVault = useCallback((key: string) => {
    setMasterSessionKey(key);
    setIsUnlocked(true);
  }, []);

  const lockVault = useCallback(() => {
    clearMasterSessionKey();
    setIsUnlocked(false);
    setPersona(null);
  }, []);

  const loadPersona = useCallback(async () => {
    if (!hasMasterSessionKey()) return null;
    try {
      let record = await db.userPersona.where("userId").equals("COP-Operator-01").first();
      if (!record) {
        // Initialize default persona if empty
        record = {
          userId: "COP-Operator-01",
          updatedTimestamp: Date.now(),
          profileName: "Operator",
          bio: "COP_OS Operator seeking calm, premium AI collaboration.",
          habits: {},
          metadata: {},
        };
        await db.userPersona.add(record);
      }
      setPersona(record);
      return record;
    } catch (error) {
      console.warn("[Local Storage] Persona loading failed.", error);
      return null;
    }
  }, []);

  const savePersona = useCallback(async (updated: Partial<UserPersonaRecord>) => {
    if (!hasMasterSessionKey()) throw new Error("Vault is locked.");
    try {
      const current = await loadPersona();
      const next: UserPersonaRecord = {
        ...(current ?? { userId: "COP-Operator-01", profileName: "Operator", bio: "", habits: {}, metadata: {} }),
        ...updated,
        updatedTimestamp: Date.now(),
      };
      await db.userPersona.put(next);
      setPersona(next);
    } catch (error) {
      console.error("[Local Storage] Persona saving failed.", error);
      throw error;
    }
  }, [loadPersona]);

  const saveWorkspaceFile = useCallback(async (filePath: string, content: string, status: "active" | "archived" | "modified" = "active") => {
    if (!hasMasterSessionKey()) throw new Error("Vault is locked.");
    try {
      const existing = await db.workspaceFiles.where("filePath").equals(filePath).first();
      const record: WorkspaceFileRecord = {
        filePath,
        content,
        status,
        updated: Date.now(),
        fileTreeStructure: {},
      };
      if (existing?.id) record.id = existing.id;
      await db.workspaceFiles.put(record);
    } catch (error) {
      console.error("[Local Storage] Workspace file saving failed.", error);
      throw error;
    }
  }, []);

  const addInteraction = useCallback(async (channel: "voice" | "text", userInput: string, agentOutput: string) => {
    if (!hasMasterSessionKey()) return;
    try {
      const record: InteractionHistoryRecord = {
        sessionId: `session_${new Date().toISOString().slice(0, 10)}`,
        channel,
        timestamp: Date.now(),
        userInput,
        agentOutput,
        rawTranscript: `${userInput}\n---\n${agentOutput}`,
      };
      await db.interactionHistory.add(record);
    } catch (error) {
      console.warn("[Local Storage] Interaction recording failed.", error);
    }
  }, []);

  useEffect(() => {
    if (isUnlocked) {
      void loadPersona();
    }
  }, [isUnlocked, loadPersona]);

  return {
    isUnlocked,
    persona,
    unlockVault,
    lockVault,
    loadPersona,
    savePersona,
    saveWorkspaceFile,
    addInteraction,
  };
}
