import React, { createContext, useCallback, useContext, useEffect, useRef, useState, useMemo } from "react";
import { db, hasMasterSessionKey } from "../lib/db";

export type MCPConnectionState = "connected" | "disconnected" | "authenticating";

export interface MCPToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, { type: string; description: string; enum?: string[] }>;
    required?: string[];
  };
}

export interface MCPServer {
  id: string;
  name: string;
  connectionState: MCPConnectionState;
  tools: MCPToolDefinition[];
  endpoint: string;
}

interface MCPContextType {
  servers: Record<string, MCPServer>;
  globalProcessingCount: number;
  connectServer: (serverId: string) => Promise<void>;
  disconnectServer: (serverId: string) => Promise<void>;
  executeMCPTool: (serverId: string, toolName: string, args: Record<string, unknown>) => Promise<unknown>;
  registerServer: (server: Omit<MCPServer, "connectionState" | "tools">) => void;
}

const MCPContext = createContext<MCPContextType | undefined>(undefined);

const initialServers: Record<string, MCPServer> = {
  gmail: {
    id: "gmail",
    name: "Google Gmail Link",
    connectionState: "disconnected",
    endpoint: "http://localhost:8080/mcp/gmail",
    tools: [
      { name: "list_messages", description: "List recent high-priority email messages.", parameters: { type: "object", properties: { maxResults: { type: "number", description: "Maximum messages" }, q: { type: "string", description: "Gmail query" } } } },
      { name: "get_message", description: "Retrieve a message by id.", parameters: { type: "object", properties: { messageId: { type: "string", description: "Message id" } }, required: ["messageId"] } },
      { name: "create_draft", description: "Create a Gmail draft.", parameters: { type: "object", properties: { to: { type: "string", description: "Recipient" }, subject: { type: "string", description: "Subject" }, body: { type: "string", description: "Body" } }, required: ["to", "body"] } },
    ],
  },
  calendar: {
    id: "calendar",
    name: "Google Calendar Link",
    connectionState: "disconnected",
    endpoint: "http://localhost:8080/mcp/calendar",
    tools: [
      { name: "list_events", description: "List scheduled events.", parameters: { type: "object", properties: { timeMin: { type: "string", description: "Start ISO timestamp" }, timeMax: { type: "string", description: "End ISO timestamp" } } } },
      { name: "create_event", description: "Create a calendar event.", parameters: { type: "object", properties: { summary: { type: "string", description: "Title" }, start: { type: "string", description: "Start ISO timestamp" }, end: { type: "string", description: "End ISO timestamp" }, location: { type: "string", description: "Location" } }, required: ["summary", "start", "end"] } },
    ],
  },
  whatsapp: {
    id: "whatsapp",
    name: "Meta WhatsApp Link",
    connectionState: "disconnected",
    endpoint: "http://localhost:8080/mcp/whatsapp",
    tools: [
      { name: "send_message", description: "Send a WhatsApp message.", parameters: { type: "object", properties: { recipientId: { type: "string", description: "Recipient" }, messageText: { type: "string", description: "Message" } }, required: ["recipientId", "messageText"] } },
      { name: "list_chats", description: "List chat threads.", parameters: { type: "object", properties: { limit: { type: "number", description: "Thread limit" } } } },
    ],
  },
  canva: {
    id: "canva",
    name: "Canva Studio Link",
    connectionState: "disconnected",
    endpoint: "http://localhost:8080/mcp/canva",
    tools: [
      { name: "get_designs", description: "Search Canva designs.", parameters: { type: "object", properties: { query: { type: "string", description: "Search query" } } } },
    ],
  },
};

const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export const MCPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [servers, setServers] = useState<Record<string, MCPServer>>(initialServers);
  const [globalProcessingCount, setGlobalProcessingCount] = useState(0);
  const serversRef = useRef(servers);
  const connectionRunRef = useRef<Record<string, number>>({});
  const mountedRef = useRef(true);

  useEffect(() => {
    serversRef.current = servers;
  }, [servers]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("cop-os:pet-mood", { detail: globalProcessingCount > 0 ? "thinking" : "idle" }));
  }, [globalProcessingCount]);

  const getEncryptedCredentials = useCallback(async (serverId: string): Promise<Record<string, unknown> | null> => {
    if (!hasMasterSessionKey()) return null;
    try {
      const profile = await db.userPersona.where("userId").equals("COP-Operator-01").first();
      const credentials = profile?.metadata?.mcpCredentials;
      return credentials && typeof credentials === "object"
        ? ((credentials as Record<string, unknown>)[serverId] as Record<string, unknown> | null) ?? null
        : null;
    } catch (error) {
      console.warn("[MCP Vault] Credential read unavailable.", error);
      return null;
    }
  }, []);

  const connectServer = useCallback(async (serverId: string) => {
    const server = serversRef.current[serverId];
    if (!server) return;

    const runId = Date.now();
    connectionRunRef.current[serverId] = runId;
    setServers((prev) => ({ ...prev, [serverId]: { ...prev[serverId], connectionState: "authenticating" } }));

    try {
      const credentials = await getEncryptedCredentials(serverId);
      const accessToken = typeof credentials?.accessToken === "string" ? credentials.accessToken : "ANONYMOUS_DEV_SESSION";
      console.info(`[MCP Connect] ${server.name} using token ${accessToken.slice(0, 5)}***`);
      await delay(700);
      if (!mountedRef.current || connectionRunRef.current[serverId] !== runId) return;
      setServers((prev) => ({ ...prev, [serverId]: { ...prev[serverId], connectionState: "connected" } }));
    } catch (error) {
      console.warn(`[MCP Link] Connection failed for ${serverId}.`, error);
      if (mountedRef.current) {
        setServers((prev) => ({ ...prev, [serverId]: { ...prev[serverId], connectionState: "disconnected" } }));
      }
    }
  }, [getEncryptedCredentials]);

  const disconnectServer = useCallback(async (serverId: string) => {
    connectionRunRef.current[serverId] = Date.now();
    setServers((prev) => prev[serverId] ? { ...prev, [serverId]: { ...prev[serverId], connectionState: "disconnected" } } : prev);
  }, []);

  const executeMCPTool = useCallback(async (serverId: string, toolName: string, args: Record<string, unknown>): Promise<unknown> => {
    const server = serversRef.current[serverId];
    if (!server) throw new Error(`MCP Error: Server "${serverId}" is not registered.`);
    if (server.connectionState !== "connected") throw new Error(`MCP Error: Server "${server.name}" is offline.`);

    setGlobalProcessingCount((count) => count + 1);
    try {
      await delay(900);
      if (serverId === "gmail" && toolName === "list_messages") {
        return { messages: [{ id: "msg_901", subject: "[Security Alert] SSH Port Probe Detected", from: "soc@company.com" }] };
      }
      if (serverId === "calendar" && toolName === "list_events") {
        return { events: [{ id: "evt_11", summary: "Malware Analysis Lab Session", start: "2026-05-22T10:00:00Z" }] };
      }
      if (serverId === "whatsapp" && toolName === "send_message") {
        return { messageId: "wa_msg_deadbeef88", delivered: true, args };
      }
      if (serverId === "canva" && toolName === "get_designs") {
        return { designs: [{ id: "canva_d1", name: "Premium Dark-Mode Minimalism Presentation Spec" }] };
      }
      return { status: "success", args };
    } finally {
      setGlobalProcessingCount((count) => Math.max(0, count - 1));
    }
  }, []);

  const registerServer = useCallback((server: Omit<MCPServer, "connectionState" | "tools">) => {
    setServers((prev) => prev[server.id] ? prev : { ...prev, [server.id]: { ...server, connectionState: "disconnected", tools: [] } });
  }, []);

  const value = useMemo<MCPContextType>(() => ({
    servers,
    globalProcessingCount,
    connectServer,
    disconnectServer,
    executeMCPTool,
    registerServer,
  }), [connectServer, disconnectServer, executeMCPTool, globalProcessingCount, registerServer, servers]);

  return <MCPContext.Provider value={value}>{children}</MCPContext.Provider>;
};

export const useMCP = (): MCPContextType => {
  const context = useContext(MCPContext);
  if (context === undefined) throw new Error("useMCP must be used within an MCPProvider.");
  return context;
};
