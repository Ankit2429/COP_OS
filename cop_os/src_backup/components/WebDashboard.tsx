import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { DesktopPet, PetMood } from "./DesktopPet";
import { useAI } from "../context/AIContext";
import { useMCP } from "../context/MCPContext";
import { useAudioStream } from "../context/AudioStreamContext";
import { hasMasterSessionKey } from "../lib/db";

const panelMotion = {
  initial: { opacity: 0, y: 18, filter: "blur(8px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: 0.48, ease: [0.25, 1, 0.5, 1] as [number, number, number, number] },
};

export const WebDashboard: React.FC = () => {
  const { messages, isStreaming, cyberMode, setCyberMode, sendMessage, clearHistory } = useAI();
  const { servers, connectServer, disconnectServer, globalProcessingCount } = useMCP();
  const { voiceState, audioLevels, toggleVoiceEngine, speakResponse } = useAudioStream();

  const [chatInput, setChatInput] = useState("");
  const [isChatFocused, setIsChatFocused] = useState(false);
  const [petMood, setPetMood] = useState<PetMood>("idle");
  const [vaultUnlocked, setVaultUnlocked] = useState(hasMasterSessionKey());
  const chatEndRef = useRef<HTMLDivElement>(null);

  const formatServerState = (state: string) => {
    switch (state) {
      case "connected": return "Connected";
      case "authenticating": return "Authenticating";
      default: return "Disconnected";
    }
  };

  const visibleMessages = useMemo(
    () => messages.filter((message) => message.role !== "system"),
    [messages]
  );

  const connectedCount = useMemo(
    () => Object.values(servers).filter((server) => server.connectionState === "connected").length,
    [servers]
  );

  useEffect(() => {
    const nextMood: PetMood = isStreaming || globalProcessingCount > 0
      ? "thinking"
      : cyberMode
        ? "cyber"
        : "idle";
    setPetMood(nextMood);
  }, [cyberMode, globalProcessingCount, isStreaming]);

  useEffect(() => {
    const interval = window.setInterval(() => setVaultUnlocked(hasMasterSessionKey()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [visibleMessages, isStreaming]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt || isStreaming) return;

    setChatInput("");
    try {
      await sendMessage(prompt);
    } catch (error) {
      console.warn("Chat message send failed.", error);
    }
  };

  const latestAssistantMessage = [...visibleMessages].reverse().find((message) => message.role === "assistant");

  return (
    <main className="min-h-screen overflow-hidden bg-[#0A0A0C] text-[#E2E8F0] selection:bg-white/20 selection:text-white">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="absolute -right-32 bottom-10 h-[28rem] w-[28rem] rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(226,232,240,0.08),transparent_34%)]" />
      </div>

      <section className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1540px] flex-col gap-4 px-4 py-4 lg:grid lg:grid-cols-[320px_minmax(0,1fr)_340px] lg:px-6 lg:py-6">
        <div className="pointer-events-none fixed left-1/2 top-4 z-30 flex -translate-x-1/2 gap-2 rounded-full border border-white/10 bg-black/35 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-300 shadow-2xl backdrop-blur-xl">
          <span className={`h-2 w-2 rounded-full ${vaultUnlocked ? "bg-emerald-400" : "bg-amber-400"}`} />
          Vault {vaultUnlocked ? "Unlocked" : "Locked"}
          <span className="mx-1 text-white/20">/</span>
          MCP {connectedCount}/{Object.keys(servers).length}
        </div>

        <motion.aside
          {...panelMotion}
          className="rounded-[2rem] border border-white/10 bg-white/[0.035] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
        >
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">COP_OS</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-white">Cloud Command</h1>
            </div>
            <div className="rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-slate-400">
              Web
            </div>
          </div>

          <div className="flex justify-center py-2">
            <DesktopPet
              initialMood={petMood}
              isCyberModeActive={cyberMode}
              onMoodChange={setPetMood}
              onActivateSpeech={() => toggleVoiceEngine(voiceState === "disabled")}
              className="scale-90"
            />
          </div>

          <div className="mt-6 rounded-3xl border border-white/10 bg-black/20 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Voice Stream</span>
              <span className="rounded-full bg-white/[0.06] px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-slate-300">
                {voiceState}
              </span>
            </div>
            <div className="flex h-20 items-end gap-1.5 rounded-2xl bg-[#0A0A0C]/70 p-3">
              {audioLevels.map((level, index) => (
                <motion.div
                  key={`${index}-${level}`}
                  className="flex-1 rounded-full bg-gradient-to-t from-slate-500/50 via-slate-200 to-white"
                  animate={{ height: `${Math.max(8, level * 2.2)}px`, opacity: voiceState === "disabled" ? 0.28 : 0.8 }}
                  transition={{ duration: 0.18 }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => toggleVoiceEngine(voiceState === "disabled")}
              className="mt-4 w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.1]"
            >
              {voiceState === "disabled" ? "Enable Hands-Free Voice" : "Disable Voice Engine"}
            </button>
          </div>

          <div className="mt-4 rounded-3xl border border-white/10 bg-black/20 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Cyber Mode</p>
                <p className="mt-1 text-sm text-slate-500">Security mentor interface</p>
              </div>
              <button
                type="button"
                onClick={() => setCyberMode(!cyberMode)}
                className={`relative h-8 w-14 rounded-full border transition ${cyberMode ? "border-emerald-400/40 bg-emerald-400/20" : "border-white/10 bg-white/[0.05]"}`}
                aria-pressed={cyberMode}
              >
                <motion.span
                  className="absolute top-1 h-6 w-6 rounded-full bg-[#E2E8F0] shadow-lg"
                  animate={{ left: cyberMode ? 26 : 4 }}
                  transition={{ type: "spring", stiffness: 420, damping: 30 }}
                />
              </button>
            </div>
          </div>
        </motion.aside>

        <motion.section
          {...panelMotion}
          transition={{ ...panelMotion.transition, delay: 0.08 }}
          className="flex min-h-[72vh] flex-col rounded-[2rem] border border-white/10 bg-white/[0.04] shadow-[0_24px_80px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
        >
          <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Streaming Interaction</p>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.03em] text-white">Mission Chat</h2>
            </div>
            <div className="flex gap-2">
              {latestAssistantMessage?.content && (
                <button
                  type="button"
                  onClick={() => void speakResponse(latestAssistantMessage.content)}
                  className="rounded-full border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.07]"
                >
                  Speak Last
                </button>
              )}
              <button
                type="button"
                onClick={() => void clearHistory()}
                className="rounded-full border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.07]"
              >
                Clear
              </button>
            </div>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {visibleMessages.map((message) => (
              <motion.article
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`max-w-[86%] rounded-3xl border px-4 py-3 text-sm leading-7 ${
                  message.role === "user"
                    ? "ml-auto border-white/10 bg-white/[0.08] text-white"
                    : "border-white/10 bg-black/25 text-slate-300"
                }`}
              >
                <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">
                  {message.role === "user" ? "Operator" : "COP_OS"}
                </p>
                <div className="whitespace-pre-wrap">{message.content || (isStreaming ? "Thinking..." : "")}</div>
              </motion.article>
            ))}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-white/10 p-4">
            <motion.div
              animate={{ scale: isChatFocused ? 1.01 : 1, minHeight: isChatFocused ? 92 : 68 }}
              transition={{ duration: 0.28, ease: [0.25, 1, 0.5, 1] }}
              className="flex items-end gap-3 rounded-3xl border border-white/10 bg-[#0A0A0C]/80 p-3 shadow-inner"
            >
              <textarea
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                onFocus={() => setIsChatFocused(true)}
                onBlur={() => setIsChatFocused(false)}
                placeholder="Ask COP_OS to orchestrate, analyze, or execute..."
                className="min-h-11 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-slate-600"
                rows={isChatFocused ? 3 : 1}
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || isStreaming}
                className="rounded-2xl bg-[#E2E8F0] px-5 py-3 text-sm font-bold text-[#0A0A0C] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isStreaming ? "Streaming" : "Send"}
              </button>
            </motion.div>
          </form>
        </motion.section>

        <motion.aside
          {...panelMotion}
          transition={{ ...panelMotion.transition, delay: 0.16 }}
          className="rounded-[2rem] border border-white/10 bg-white/[0.035] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
        >
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">MCP Network</p>
            <h2 className="mt-1 text-xl font-semibold tracking-[-0.03em] text-white">Active Connections</h2>
          </div>

          <div className="space-y-3">
            {Object.values(servers).map((server) => {
              const connected = server.connectionState === "connected";
              const authenticating = server.connectionState === "authenticating";
              return (
                <div key={server.id} className="rounded-3xl border border-white/10 bg-black/20 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-white">{server.name}</h3>
                      <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {formatServerState(server.connectionState)}
                      </p>
                    </div>
                    <span className={`mt-1 h-2.5 w-2.5 rounded-full ${connected ? "bg-emerald-400" : authenticating ? "bg-amber-400" : "bg-slate-600"}`} />
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                    <span>{server.tools.length} tools</span>
                    <button
                      type="button"
                      onClick={() => connected ? void disconnectServer(server.id) : void connectServer(server.id)}
                      className="rounded-full border border-white/10 px-3 py-1.5 font-semibold text-slate-300 transition hover:bg-white/[0.07]"
                    >
                      {connected ? "Disconnect" : "Connect"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-3xl border border-white/10 bg-black/20 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">System Metrics</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-white/[0.05] p-3">
                <p className="text-2xl font-semibold text-white">{globalProcessingCount}</p>
                <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Active Jobs</p>
              </div>
              <div className="rounded-2xl bg-white/[0.05] p-3">
                <p className="text-2xl font-semibold text-white">{cyberMode ? "ON" : "OFF"}</p>
                <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Cyber</p>
              </div>
            </div>
          </div>
        </motion.aside>
      </section>
    </main>
  );
};

export default WebDashboard;
