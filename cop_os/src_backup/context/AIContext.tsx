import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { db, hasMasterSessionKey } from "../lib/db";
import { useMCP } from "./MCPContext";

export interface AIMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
}

interface AIContextType {
  messages: AIMessage[];
  isStreaming: boolean;
  cyberMode: boolean;
  setCyberMode: (active: boolean) => void;
  sendMessage: (prompt: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  invisibleGrammarFilter: (prompt: string) => string;
}

const AIContext = createContext<AIContextType | undefined>(undefined);

const silentlyCorrectGrammar = (prompt: string): string => {
  let corrected = prompt.trim().replace(/\s+/g, " ");
  if (!corrected) return "";

  const replacements: Record<string, string> = {
    teh: "the",
    recieve: "receive",
    seperate: "separate",
    untill: "until",
    wich: "which",
    dont: "don't",
    cant: "can't",
    wont: "won't",
    im: "I'm",
    ive: "I've",
    id: "I'd",
    youre: "you're",
    theyre: "they're",
    didnt: "didn't",
    doesnt: "doesn't",
    hasnt: "hasn't",
    havent: "haven't",
    shouldnt: "shouldn't",
    wouldnt: "wouldn't",
    couldnt: "couldn't",
    wasnt: "wasn't",
    werent: "weren't",
    ur: "your",
    r: "are",
    u: "you",
    "bgp leak": "BGP route leak",
    "oscp prep": "OSCP certification preparation",
    bufferoverflow: "buffer overflow",
    "shell code": "shellcode",
  };

  Object.entries(replacements).forEach(([bad, good]) => {
    corrected = corrected.replace(new RegExp(`\\b${bad}\\b`, "gi"), (match) => {
      if (match === match.toUpperCase()) return good.toUpperCase();
      if (match[0] === match[0].toUpperCase()) return good[0].toUpperCase() + good.slice(1);
      return good;
    });
  });

  corrected = corrected.replace(/(^\s*|[.!?]\s+)([a-z])/g, (_, prefix: string, char: string) => prefix + char.toUpperCase());
  return /[.!?]$/.test(corrected) ? corrected : `${corrected}.`;
};

const getSystemPrompt = (isCyberMode: boolean): string => {
  const baseRules = `You are COP_OS, an elite personal intelligence companion.
Core Mandate: Express answers in perfectly styled, refined, and grammatically flawless English. Correct user slips silently.
Visual Directive: Emphasize clean visual structure, list blocks, and structured summaries. Strictly avoid neon formatting.`;

  return isCyberMode
    ? `${baseRules}
System Mode: Mentorship & Offensive Engineering [CYBER MODE = ON]
Role: Elite Cybersecurity Mentor & Veteran Security Engineer
Focus on OSCP preparation, Linux internals, exploit development, reverse engineering, and defensive clarity.`
    : `${baseRules}
System Mode: Sleek Productivity Hub [CYBER MODE = OFF]
Role: Executive Chief of Staff
Coordinate schedules, high-priority communication, daily roadmaps, Gmail, Calendar, WhatsApp, and Canva workflows.`;
};

const initialMessages = (cyberMode: boolean): AIMessage[] => [
  {
    id: `system-${cyberMode ? "cyber" : "standard"}`,
    role: "system",
    content: getSystemPrompt(cyberMode),
    timestamp: Date.now(),
  },
  {
    id: "welcome-msg",
    role: "assistant",
    content: "COP_OS online. Secure local E2EE conversational stream initialized. Awaiting credentials to unlock semantic archives.",
    timestamp: Date.now(),
  },
];

export const AIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { servers } = useMCP();
  const [messages, setMessages] = useState<AIMessage[]>(() => initialMessages(false));
  const [isStreaming, setIsStreaming] = useState(false);
  const [cyberMode, setCyberMode] = useState(false);
  const streamIntervalRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const isStreamingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (streamIntervalRef.current !== null) {
        window.clearInterval(streamIntervalRef.current);
        streamIntervalRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    isStreamingRef.current = isStreaming;
  }, [isStreaming]);

  useEffect(() => {
    setMessages((prev) => [
      {
        id: `system-sync-${cyberMode ? "cyber" : "standard"}-${Date.now()}`,
        role: "system",
        content: getSystemPrompt(cyberMode),
        timestamp: Date.now(),
      },
      ...prev.filter((msg) => msg.role !== "system"),
    ]);
  }, [cyberMode]);

  useEffect(() => {
    let cancelled = false;

    const loadSecureHistory = async () => {
      if (!hasMasterSessionKey()) return;
      try {
        const records = await db.interactionHistory.where("sessionId").equals("session_01").sortBy("timestamp");
        if (cancelled || records.length === 0) return;

        const loadedMessages: AIMessage[] = [
          {
            id: `system-db-${Date.now()}`,
            role: "system",
            content: getSystemPrompt(cyberMode),
            timestamp: Date.now(),
          },
        ];

        records.forEach((record) => {
          loadedMessages.push({
            id: `user-${record.id ?? record.timestamp}`,
            role: "user",
            content: record.userInput,
            timestamp: record.timestamp,
          });
          loadedMessages.push({
            id: `assistant-${record.id ?? record.timestamp}`,
            role: "assistant",
            content: record.agentOutput,
            timestamp: record.timestamp + 100,
          });
        });

        setMessages(loadedMessages);
      } catch (error) {
        console.warn("[AI Context] Secure history unavailable. Continuing with in-memory session.", error);
      }
    };

    void loadSecureHistory();
    return () => {
      cancelled = true;
    };
  }, [cyberMode]);

  const buildResponse = useCallback((prompt: string): string => {
    const lowerPrompt = prompt.toLowerCase();

    if (!cyberMode) {
      if (lowerPrompt.includes("email") || lowerPrompt.includes("gmail") || lowerPrompt.includes("message")) {
        return servers.gmail?.connectionState === "connected"
          ? "Gmail is synced. I found one high-priority SOC alert and can help draft a reply or summarize the thread."
          : "Gmail is currently offline. Connect the Gmail MCP link to sync priority threads and draft responses.";
      }
      if (lowerPrompt.includes("calendar") || lowerPrompt.includes("agenda") || lowerPrompt.includes("schedule")) {
        return servers.calendar?.connectionState === "connected"
          ? "Calendar is synced. Your next prepared block is an OSCP Buffer Overflow Sandbox Analysis session."
          : "Calendar is disconnected. Connect the Calendar MCP link to sync agenda and milestone blocks.";
      }
      if (lowerPrompt.includes("canva") || lowerPrompt.includes("design")) {
        return servers.canva?.connectionState === "connected"
          ? "Canva Studio is available. I can retrieve active premium dark-mode design specs."
          : "Canva is offline. Connect the Canva MCP link to sync templates and visual assets.";
      }
      return "Understood. I am operating as your Executive Chief of Staff. I can structure workflows, prioritize communications, and coordinate your cloud dashboard tasks.";
    }

    if (lowerPrompt.includes("bgp") || lowerPrompt.includes("route") || lowerPrompt.includes("probe")) {
      return `### BGP Route Leak Analysis
A route leak occurs when an autonomous system advertises prefixes in violation of routing policy. We can model this safely in a sandbox by tracing AS paths, prefix origin, and neighbor export policy.`;
    }
    if (lowerPrompt.includes("buffer") || lowerPrompt.includes("overflow") || lowerPrompt.includes("exploit")) {
      return `### Stack-Based Buffer Overflow
The workflow is: identify offset, control the return pointer, verify bad characters, locate a safe jump instruction, and validate execution in an isolated lab.`;
    }
    if (lowerPrompt.includes("roadmap") || lowerPrompt.includes("career") || lowerPrompt.includes("oscp")) {
      return "### OSCP Roadmap\nBuffer overflows are complete, Active Directory is in progress, and wireless exploitation is staged. Recommended next action: focused AD lateral movement lab.";
    }
    return "Acknowledged. Cyber Mode is active. I can mentor through exploit development, reverse engineering, kernel internals, BGP analysis, and OSCP preparation.";
  }, [cyberMode, servers]);

  const sendMessage = useCallback(async (prompt: string) => {
    if (!prompt.trim() || isStreamingRef.current) return;

    const correctedPrompt = silentlyCorrectGrammar(prompt);
    const userMessage: AIMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: correctedPrompt,
      timestamp: Date.now(),
    };
    const assistantMsgId = `assistant-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: assistantMsgId, role: "assistant", content: "", timestamp: Date.now() },
    ]);
    setIsStreaming(true);
    isStreamingRef.current = true;

    const words = buildResponse(correctedPrompt).split(" ");
    let currentContent = "";
    let wordIndex = 0;

    if (streamIntervalRef.current !== null) window.clearInterval(streamIntervalRef.current);

    streamIntervalRef.current = window.setInterval(() => {
      if (!mountedRef.current) return;

      if (wordIndex < words.length) {
        currentContent += `${wordIndex === 0 ? "" : " "}${words[wordIndex]}`;
        wordIndex += 1;
        setMessages((prev) => prev.map((msg) => msg.id === assistantMsgId ? { ...msg, content: currentContent } : msg));
        return;
      }

      if (streamIntervalRef.current !== null) {
        window.clearInterval(streamIntervalRef.current);
        streamIntervalRef.current = null;
      }
      setIsStreaming(false);
      isStreamingRef.current = false;

      if (!hasMasterSessionKey()) return;
      void db.interactionHistory.add({
        sessionId: "session_01",
        channel: "text",
        timestamp: Date.now(),
        userInput: correctedPrompt,
        agentOutput: currentContent,
        rawTranscript: `USER_PROMPT::${correctedPrompt}\nAGENT_RESPONSE::${currentContent}`,
      }).catch((error) => {
        console.warn("[E2EE Storage] Interaction log skipped.", error);
      });
    }, 45);
  }, [buildResponse]);

  const clearHistory = useCallback(async () => {
    if (streamIntervalRef.current !== null) {
      window.clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    setIsStreaming(false);
    isStreamingRef.current = false;
    setMessages(initialMessages(cyberMode));

    if (!hasMasterSessionKey()) return;
    try {
      await db.interactionHistory.where("sessionId").equals("session_01").delete();
    } catch (error) {
      console.warn("[E2EE Storage] Failed to clear secure history.", error);
    }
  }, [cyberMode]);

  return (
    <AIContext.Provider value={{ messages, isStreaming, cyberMode, setCyberMode, sendMessage, clearHistory, invisibleGrammarFilter: silentlyCorrectGrammar }}>
      {children}
    </AIContext.Provider>
  );
};

export const useAI = (): AIContextType => {
  const context = useContext(AIContext);
  if (context === undefined) {
    throw new Error("useAI must be used within an AIProvider.");
  }
  return context;
};
