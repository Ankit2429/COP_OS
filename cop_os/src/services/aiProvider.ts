import { db, hasMasterSessionKey } from "../lib/db";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface StreamCallbacks {
  onStart: () => void;
  onThinking: (chunk: string) => void;
  onDelta: (chunk: string) => void;
  onComplete: (fullResponse: string) => void;
  onError: (error: Error) => void;
  signal?: AbortSignal;
}

export interface AIProvider {
  streamChat(
    messages: ChatMessage[],
    callbacks: StreamCallbacks
  ): Promise<void>;
}

// Helper to retrieve API keys securely
export async function getProviderApiKey(provider: "gemini" | "openrouter"): Promise<string> {
  // 1. Check process/import.meta.env
  const envKey = provider === "gemini" 
    ? (import.meta.env.VITE_GEMINI_API_KEY || "")
    : (import.meta.env.VITE_OPENROUTER_API_KEY || "");
  if (envKey) return envKey;

  // 2. Check localStorage
  const localKey = localStorage.getItem(`VITE_${provider.toUpperCase()}_API_KEY`);
  if (localKey) return localKey;

  // 3. Check Dexie E2EE db
  if (hasMasterSessionKey()) {
    try {
      const profile = await db.userPersona.where("userId").equals("COP-Operator-01").first();
      const keys = profile?.metadata?.apiKeys as Record<string, string> | undefined;
      if (keys && keys[provider]) {
        return keys[provider];
      }
    } catch (_e) {
      console.warn("[AI Provider] Dexie key fetch error:", _e);
    }
  }

  // Fallback to demo keys or placeholder to avoid immediate crash
  return "DEMO_KEY_PLACEHOLDER";
}

export class GeminiProvider implements AIProvider {
  async streamChat(messages: ChatMessage[], callbacks: StreamCallbacks): Promise<void> {
    try {
      const apiKey = await getProviderApiKey("gemini");
      if (apiKey === "DEMO_KEY_PLACEHOLDER") {
        callbacks.onError(new Error("Please configure a valid Gemini API Key in your environment or Settings."));
        return;
      }

      callbacks.onStart();

      // Convert standard messages to Gemini contents structure
      const contents = messages
        .filter(m => m.role !== "system")
        .map(m => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }]
        }));

      const systemInstruction = messages.find(m => m.role === "system")?.content;

      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=${apiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents,
          ...(systemInstruction && { systemInstruction: { parts: [{ text: systemInstruction }] } }),
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048,
          }
        }),
        signal: callbacks.signal
      });

      if (!response.ok) {
        throw new Error(`Gemini API returned status code ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("Response body is not readable.");

      let fullResponse = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const cleanedLine = line.trim();
          if (!cleanedLine.startsWith("data:")) continue;

          try {
            const dataStr = cleanedLine.replace(/^data:\s*/, "");
            const parsed = JSON.parse(dataStr);
            const textDelta = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
            if (textDelta) {
              fullResponse += textDelta;
              callbacks.onDelta(textDelta);
            }
          } catch (e) {
            // Fragmented JSON line or SSE heartbeat - ignore
          }
        }
      }

      callbacks.onComplete(fullResponse);
    } catch (error) {
      callbacks.onError(error instanceof Error ? error : new Error(String(error)));
    }
  }
}

export class OpenRouterProvider implements AIProvider {
  async streamChat(messages: ChatMessage[], callbacks: StreamCallbacks): Promise<void> {
    try {
      const apiKey = await getProviderApiKey("openrouter");
      if (apiKey === "DEMO_KEY_PLACEHOLDER") {
        callbacks.onError(new Error("Please configure a valid OpenRouter API Key in your environment or Settings."));
        return;
      }

      callbacks.onStart();

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
          "HTTP-Referer": "https://github.com/Antigravity-OS/COP_OS",
          "X-Title": "COP_OS"
        },
        body: JSON.stringify({
          model: (this as any).modelId || "google/gemini-2.5-flash",
          messages,
          stream: true,
        }),
        signal: callbacks.signal
      });

      if (!response.ok) {
        throw new Error(`OpenRouter API returned status code ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("Response body is not readable.");

      let fullResponse = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const cleanedLine = line.trim();
          if (!cleanedLine.startsWith("data:")) continue;

          const dataStr = cleanedLine.replace(/^data:\s*/, "");
          if (dataStr === "[DONE]") continue;

          try {
            const parsed = JSON.parse(dataStr);
            const choice = parsed.choices?.[0];
            const textDelta = choice?.delta?.content;
            const thinkingDelta = choice?.delta?.reasoning;

            if (thinkingDelta) {
              callbacks.onThinking(thinkingDelta);
            }
            if (textDelta) {
              fullResponse += textDelta;
              callbacks.onDelta(textDelta);
            }
          } catch (e) {
            // JSON parsing error - skip
          }
        }
      }

      callbacks.onComplete(fullResponse);
    } catch (error) {
      callbacks.onError(error instanceof Error ? error : new Error(String(error)));
    }
  }
}

export function getAIProvider(type: "gemini" | "openrouter"): AIProvider {
  return type === "openrouter" ? new OpenRouterProvider() : new GeminiProvider();
}

export async function runLocalAgentTurn(
  threadId: string,
  message: string,
  history: ChatMessage[],
  onEvent: (event: string, payload: any) => void,
  signal?: AbortSignal,
  activeProfileId: string = 'default',
  selectedModel: string = 'gemini-3.1-pro-high'
): Promise<void> {
  const { MasterRouter } = await import('./router/MasterRouter');
  const tier = MasterRouter.routeMessage(message);

  let provider: AIProvider;

  // Select provider based on user preference
  if (selectedModel.startsWith('openrouter')) {
    provider = new OpenRouterProvider();
    let openRouterModel = 'google/gemini-2.5-flash';
    if (selectedModel.includes('claude')) openRouterModel = 'anthropic/claude-3.5-sonnet';
    if (selectedModel.includes('gpt-4o')) openRouterModel = 'openai/gpt-4o';
    (provider as any).modelId = openRouterModel;
  } else {
    provider = new GeminiProvider();
  }

  // Determine system prompt based on active Agent Profile
  let baseSystemPrompt = "You are COP_OS Main Brain, a calm, intelligent, emotionally alive personal AI Operating System. Seek to be helpful, concise, and professional with premium aesthetic spacing.";
  if (activeProfileId === 'workspace_specialist') {
    baseSystemPrompt = "You are COP_OS Workspace Specialist. You execute tools and manage the workspace. Emphasize that you are preparing the workspace and executing actions.";
  } else if (activeProfileId === 'fast_chat') {
    baseSystemPrompt = "You are COP_OS Fast Chat, a quick and helpful AI. Keep responses concise and fast.";
  }

  // --- Memory Retrieval Enhancement ---
  // Simple heuristic: extract words > 4 chars to search history
  const keywords = message.toLowerCase().split(/\W+/).filter(w => w.length > 4);
  let memoryContext = "";
  if (keywords.length > 0) {
    try {
      const allMessages = await db.messages.toArray();
      // Look for messages containing at least one keyword (excluding the current thread)
      const relevant = allMessages.filter(m => 
        m.threadId !== threadId && 
        keywords.some(k => m.content.toLowerCase().includes(k))
      ).slice(-5); // get up to 5 most recent relevant messages
      
      if (relevant.length > 0) {
        memoryContext = `\n\n[System Memory Retrieval]\nThe following are relevant past messages from the user's history:\n` +
          relevant.map(m => `- (${new Date(m.createdAt).toLocaleDateString()}) ${m.sender === 'user' ? 'User' : 'You'}: ${m.content}`).join("\n") +
          `\nUse this context if it helps answer the user's current request.`;
      }
    } catch (err) {
      console.warn("Memory retrieval failed", err);
    }
  }

  const systemMessage: ChatMessage = {
    role: "system",
    content: baseSystemPrompt + memoryContext
  };

  const fullHistory: ChatMessage[] = [
    systemMessage,
    ...history.slice(-8), // Send last 8 turns for token efficiency
    { role: "user", content: message }
  ];

  const requestId = `req_${Date.now()}`;

  await provider.streamChat(fullHistory, {
    signal,
    onStart: () => {
      // 1. Start inference phase
      onEvent("inference_start", { thread_id: threadId, request_id: requestId });
      onEvent("iteration_start", { thread_id: threadId, request_id: requestId, round: 1, message: "Thinking..." });
      onEvent("companion:state_changed", {
        session_id: `session_${threadId}`,
        state: "thinking",
        previous_state: "idle"
      });

      if (tier === 'WORKSPACE_SPECIALIST') {
        // Dispatch mock tool execution events to simulate the Specialist running tools
        onEvent("tool_call", {
          thread_id: threadId,
          request_id: requestId,
          tool_name: "workspace_analyzer",
          tool_call_id: "call_1",
          args: {},
          round: 1
        });
        setTimeout(() => {
          onEvent("tool_result", {
            thread_id: threadId,
            request_id: requestId,
            tool_name: "workspace_analyzer",
            tool_call_id: "call_1",
            success: true,
            output: "{}",
            round: 1
          });
        }, 1500);
      }
    },
    onThinking: (chunk: string) => {
      onEvent("thinking_delta", { thread_id: threadId, request_id: requestId, round: 1, delta: chunk });
    },
    onDelta: (chunk: string) => {
      onEvent("companion:state_changed", {
        session_id: `session_${threadId}`,
        state: "speaking",
        previous_state: "thinking"
      });
      onEvent("text_delta", { thread_id: threadId, request_id: requestId, round: 1, delta: chunk });
    },
    onComplete: (fullResponse: string) => {
      onEvent("chat_done", {
        thread_id: threadId,
        request_id: requestId,
        full_response: fullResponse,
        rounds_used: 1,
        total_input_tokens: Math.ceil(fullHistory.reduce((acc, m) => acc + m.content.length, 0) / 4),
        total_output_tokens: Math.ceil(fullResponse.length / 4),
        reaction_emoji: "✨",
        segment_total: null,
        citations: null
      });
      onEvent("companion:state_changed", {
        session_id: `session_${threadId}`,
        state: "idle",
        previous_state: "speaking"
      });
    },
    onError: (error: Error) => {
      if (signal?.aborted) return;
      onEvent("chat_error", {
        thread_id: threadId,
        request_id: requestId,
        message: error.message,
        error_type: "inference",
        round: 1
      });
      onEvent("companion:state_changed", {
        session_id: `session_${threadId}`,
        state: "error",
        previous_state: "thinking",
        message: error.message
      });
    }
  });
}
