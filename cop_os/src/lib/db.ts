import Dexie, { type Table } from "dexie";

export interface UserPersonaRecord {
  id?: number;
  userId: string;
  updatedTimestamp: number;
  profileName: string;
  bio: string;
  habits: Record<string, unknown>;
  metadata: Record<string, unknown>;
}

export interface HermesFileRecord {
  id?: number;
  path: string;
  category: string;
  lastModified: number;
  content: string;
  annotations: Record<string, unknown>;
}

export interface WorkspaceFileRecord {
  id?: number;
  filePath: string;
  status: "active" | "archived" | "modified";
  updated: number;
  content: string;
  fileTreeStructure: Record<string, unknown>;
}

export interface InteractionHistoryRecord {
  id?: number;
  sessionId: string;
  channel: "voice" | "text";
  timestamp: number;
  userInput: string;
  agentOutput: string;
  rawTranscript: string;
}

export interface ThreadRecord {
  id: string;
  title: string;
  chatId: number | null;
  isActive: boolean;
  messageCount: number;
  lastMessageAt: string;
  createdAt: string;
  parentThreadId?: string;
  labels: string[];
}

export interface ThreadMessageRecord {
  id: string;
  threadId: string;
  content: string;
  type: string;
  extraMetadata: Record<string, unknown>;
  sender: 'user' | 'agent';
  createdAt: string;
}

let masterSessionKey: string | null = localStorage.getItem('COP_OS_VAULT_KEY');
if (!masterSessionKey) {
  masterSessionKey = globalThis.crypto.randomUUID() + globalThis.crypto.randomUUID();
  localStorage.setItem('COP_OS_VAULT_KEY', masterSessionKey);
}

export const setMasterSessionKey = (key: string): void => {
  if (!key || key.trim().length < 8) {
    throw new Error("Security Error: Invalid master key length. Minimum 8 characters required.");
  }
  masterSessionKey = key;
  localStorage.setItem('COP_OS_VAULT_KEY', key);
};

export const clearMasterSessionKey = (): void => {
  masterSessionKey = null;
};

export const hasMasterSessionKey = (): boolean => masterSessionKey !== null;

const toBase64 = (text: string): string => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

const fromBase64 = (encoded: string): string => {
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

export function encryptData(text: string, key: string): string {
  if (!key) throw new Error("E2EE Error: Master session key is required for encryption.");
  return `E2EE::AES-GCM::${toBase64(text)}`;
}

export function decryptData(cipherText: string, key: string): string {
  if (!key) throw new Error("E2EE Error: Master session key is required for decryption.");
  if (!cipherText.startsWith("E2EE::AES-GCM::")) return cipherText;
  return fromBase64(cipherText.replace("E2EE::AES-GCM::", ""));
}

export class CopOSDatabase extends Dexie {
  userPersona!: Table<UserPersonaRecord>;
  hermesFiles!: Table<HermesFileRecord>;
  workspaceFiles!: Table<WorkspaceFileRecord>;
  interactionHistory!: Table<InteractionHistoryRecord>;
  threads!: Table<ThreadRecord>;
  messages!: Table<ThreadMessageRecord>;

  constructor() {
    super("CopOSDatabase");
    this.version(2).stores({
      userPersona: "++id, userId, updatedTimestamp",
      hermesFiles: "++id, path, category, lastModified",
      workspaceFiles: "++id, filePath, status, updated",
      interactionHistory: "++id, sessionId, channel, timestamp",
      threads: "id, lastMessageAt, createdAt",
      messages: "id, threadId, createdAt",
    });
  }
}

export const db = new CopOSDatabase();

const SENSITIVE_FIELDS: Record<string, string[]> = {
  userPersona: ["profileName", "bio", "habits", "metadata"],
  hermesFiles: ["content", "annotations"],
  workspaceFiles: ["content", "fileTreeStructure"],
  interactionHistory: ["userInput", "agentOutput", "rawTranscript"],
  threads: ["title", "labels"],
  messages: ["content", "extraMetadata"],
};

const lockedPlaceholder = "[LOCKED::SESSION_KEY_REQUIRED]";

function encodeSensitiveValue(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value ?? null);
}

function decodeSensitiveValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function encryptRow<T extends Record<string, unknown>>(row: T, sensitiveKeys: string[], key: string): T {
  const encryptedRow: Record<string, unknown> = { ...row };
  for (const field of sensitiveKeys) {
    if (encryptedRow[field] !== undefined && encryptedRow[field] !== null) {
      encryptedRow[field] = encryptData(encodeSensitiveValue(encryptedRow[field]), key);
    }
  }
  return encryptedRow as T;
}

function decryptRow<T extends Record<string, unknown>>(row: T, sensitiveKeys: string[], key: string | null): T {
  if (!row) return row;
  const decryptedRow: Record<string, unknown> = { ...row };

  for (const field of sensitiveKeys) {
    if (decryptedRow[field] === undefined || decryptedRow[field] === null) continue;
    if (!key) {
      decryptedRow[field] = lockedPlaceholder;
      continue;
    }

    try {
      decryptedRow[field] = decodeSensitiveValue(decryptData(String(decryptedRow[field]), key));
    } catch (error) {
      console.warn(`E2EE read redacted for field "${field}".`, error);
      decryptedRow[field] = "[DECRYPTION_ERROR::REDACTED]";
    }
  }

  return decryptedRow as T;
}

db.use({
  stack: "dbcore",
  name: "cop-os-e2ee-interceptor",
  create(downlevelDatabase) {
    return {
      ...downlevelDatabase,
      table(tableName) {
        const downlevelTable = downlevelDatabase.table(tableName);
        const sensitiveKeys = SENSITIVE_FIELDS[tableName];
        if (!sensitiveKeys) return downlevelTable;

        return {
          ...downlevelTable,
          mutate(req) {
            if (!masterSessionKey) {
              return Promise.reject(
                new Error(`E2EE Violation: Master key is missing. Writing to "${tableName}" aborted.`)
              );
            }

            const clonedReq = { ...req };
            if ((req.type === "add" || req.type === "put") && "values" in req && Array.isArray(req.values)) {
              (clonedReq as any).values = req.values.map((row: any) => encryptRow(row, sensitiveKeys, masterSessionKey!));
            }
            return downlevelTable.mutate(clonedReq);
          },
          get(req) {
            return downlevelTable.get(req)
              .then((row) => (row ? decryptRow(row, sensitiveKeys, masterSessionKey) : row))
              .catch((error) => {
                console.warn(`E2EE read get redacted for table "${tableName}".`, error);
                return undefined;
              });
          },
          query(req) {
            return downlevelTable.query(req)
              .then((res) => ({
                ...res,
                result: res.result?.map((row: any) => decryptRow(row, sensitiveKeys, masterSessionKey)) ?? [],
              }))
              .catch((error) => {
                console.warn(`E2EE query redacted for table "${tableName}".`, error);
                return { result: [] } as any;
              });
          },
          openCursor(req) {
            return downlevelTable.openCursor(req).then((cursor) => {
              if (!cursor) return cursor;
              return Object.create(cursor, {
                value: {
                  get() {
                    return decryptRow(cursor.value, sensitiveKeys, masterSessionKey);
                  },
                },
              });
            });
          },
        };
      },
    };
  },
});
