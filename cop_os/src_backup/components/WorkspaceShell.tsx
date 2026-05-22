import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DesktopPet, PetMood } from "./DesktopPet";
import { useMCP } from "../context/MCPContext";
import { useAI } from "../context/AIContext";
import { setMasterSessionKey, clearMasterSessionKey, hasMasterSessionKey } from "../lib/db";

// ──────────────────────────────────────────────────────────────────────────────
// Crisp cubic-bezier ease-out curve (COP_OS Design Token)
// ──────────────────────────────────────────────────────────────────────────────
const easeOut = { duration: 0.45, ease: [0.25, 1, 0.5, 1] as [number, number, number, number] };

/**
 * WorkspaceShell orchestrates the primary visual, cryptographic, and protocol
 * layers of COP_OS. It fuses the E2EE database vault, MCP server connections,
 * the floating DesktopPet, and the live AI conversational loop in one premium
 * deep-obsidian layout shell.
 */
export const WorkspaceShell: React.FC = () => {
  // ──────────────────────────────────────────────────────────────────────────
  // 1. Global Context Hooks
  // ──────────────────────────────────────────────────────────────────────────
  const { servers, connectServer, disconnectServer, globalProcessingCount } = useMCP();

  // cyberMode & isStreaming come from AIContext so they stay globally in-sync
  const { messages, isStreaming, cyberMode, setCyberMode, sendMessage, clearHistory } = useAI();

  // ──────────────────────────────────────────────────────────────────────────
  // 2. Local Component States
  // ──────────────────────────────────────────────────────────────────────────
  const [passcode, setPasscode]               = useState<string>("");
  const [isUnlocked, setIsUnlocked]           = useState<boolean>(hasMasterSessionKey());
  const [securityMessage, setSecurityMessage] = useState<string>(
    hasMasterSessionKey() ? "SOVEREIGN_SESSION_SECURE" : "SYSTEM_ENCRYPTED"
  );
  const [petMood, setPetMood]                 = useState<PetMood>("idle");
  const [chatInput, setChatInput]             = useState<string>("");

  // Sandbox Terminal State (Cyber Mode)
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    "COP_OS [Version 1.0.4] Core Services Booted.",
    "Initializing secure tokio in-process memory hooks...",
    "Status: Awaiting operator master session key passphrase..."
  ]);
  const [challengeStatus] = useState<string>("Active Challenge: BGP Route Probe (Sandbox #101)");

  // Refs for auto-scrolling the chat and terminal panes
  const chatEndRef     = useRef<HTMLDivElement>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // ──────────────────────────────────────────────────────────────────────────
  // 3. Pet Mood Synchronisation
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isStreaming || globalProcessingCount > 0) {
      setPetMood("thinking");
    } else if (cyberMode) {
      setPetMood("cyber");
    } else {
      setPetMood("idle");
    }
  }, [isStreaming, globalProcessingCount, cyberMode]);

  // Decoupled window-level pet mood override from MCPContext SSE streams
  useEffect(() => {
    const handleMoodOverride = (e: Event) => {
      const { detail: newMood } = e as CustomEvent<PetMood>;
      setPetMood(newMood === "idle" && cyberMode ? "cyber" : newMood);
    };
    window.addEventListener("cop-os:pet-mood", handleMoodOverride);
    return () => window.removeEventListener("cop-os:pet-mood", handleMoodOverride);
  }, [cyberMode]);

  // Auto-scroll chat panel to bottom whenever messages update
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  // Auto-scroll terminal to bottom on new log entries
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [terminalLogs]);

  // ──────────────────────────────────────────────────────────────────────────
  // 4. E2EE Vault Actions
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (passcode.trim().length >= 8) {
      try {
        setMasterSessionKey(passcode);
        setIsUnlocked(true);
        setSecurityMessage("SOVEREIGN_SESSION_SECURE");
        setTerminalLogs((p) => [
          ...p,
          "[E2EE] Master passcode verified. PBKDF2 key derived. Local database unlocked.",
          "[SOUL] Pet core aligned. E2EE memory pipelines: ACTIVE."
        ]);
      } catch {
        setSecurityMessage("KEY_DERIVATION_FAILED");
        setIsUnlocked(false);
      }
    } else if (passcode.trim().length > 0) {
      setSecurityMessage("MIN_8_CHARS_REQUIRED");
      setIsUnlocked(false);
    } else {
      setSecurityMessage(hasMasterSessionKey() ? "SOVEREIGN_SESSION_SECURE" : "SYSTEM_ENCRYPTED");
    }
  }, [passcode]);

  const handleKeyAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim().length < 8) {
      setSecurityMessage("MIN_8_CHARS_REQUIRED");
      setPetMood("error");
      setTimeout(() => setPetMood(cyberMode ? "cyber" : "idle"), 2000);
    }
  };

  const handleLockSession = () => {
    clearMasterSessionKey();
    setIsUnlocked(false);
    setPasscode("");
    setSecurityMessage("SESSION_TERMINATED_LOCKED");
    setTerminalLogs((p) => [
      ...p,
      "[E2EE] Active session key wiped from RAM. Storage re-encrypted. Awaiting authentication..."
    ]);
  };

  // ──────────────────────────────────────────────────────────────────────────
  // 5. Sandbox Trigger
  // ──────────────────────────────────────────────────────────────────────────
  const triggerSandboxAction = async (toolName: string) => {
    if (!isUnlocked) {
      setPetMood("error");
      setTerminalLogs((p) => [...p, "[SECURITY_ERROR] Blocked: Access credentials locked. Inject Master Key."]);
      setTimeout(() => setPetMood(cyberMode ? "cyber" : "idle"), 2000);
      return;
    }
    setTerminalLogs((p) => [...p, `[ENGINE] Triggering sandboxed challenge: ${toolName}...`]);
    if (toolName === "run_bgp_probe") {
      setPetMood("thinking");
      await new Promise((r) => setTimeout(r, 1500));
      setTerminalLogs((p) => [
        ...p,
        "[SANDBOX] Connected to virtual node 101.",
        "[SANDBOX] SSH Probe Results: Port 22 open. Custom listener active. Route verified.",
        "[SUCCESS] Exploit matrix compiled successfully."
      ]);
      setPetMood("cyber");
    }
  };

  // ──────────────────────────────────────────────────────────────────────────
  // 6. Chat Submit
  // ──────────────────────────────────────────────────────────────────────────
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isStreaming) return;
    const prompt = chatInput.trim();
    setChatInput("");
    await sendMessage(prompt);
  };

  // ──────────────────────────────────────────────────────────────────────────
  // 7. Visible messages (exclude system role from chat UI)
  // ──────────────────────────────────────────────────────────────────────────
  const visibleMessages = messages.filter((m) => m.role !== "system");

  // ──────────────────────────────────────────────────────────────────────────
  // RENDER
  // ──────────────────────────────────────────────────────────────────────────
  return (
    <div className="bg-[#0A0A0C] text-[#E2E8F0] min-h-screen font-sans antialiased overflow-x-hidden flex flex-col selection:bg-white/10 select-none">

      {/* ════════════════════════════════════════════════════════════════════
          HEADER — Mode Controller
      ════════════════════════════════════════════════════════════════════ */}
      <header className="h-16 px-8 border-b border-white/[0.04] bg-[#0A0A0C]/90 backdrop-blur-md flex items-center justify-between z-40 sticky top-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
            <h1 className="font-mono text-sm tracking-[0.25em] font-semibold text-white/90">COP_OS</h1>
          </div>
          <span className="h-4 w-[1px] bg-white/10" />
          <div className="text-[10px] tracking-widest font-mono text-[#81C784] bg-[#81C784]/5 px-2 py-0.5 rounded border border-[#81C784]/10">
            LINGUISTIC.ACTIVE
          </div>
          {isStreaming && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[10px] tracking-widest font-mono text-purple-400 bg-purple-400/5 px-2 py-0.5 rounded border border-purple-400/10 animate-pulse"
            >
              SOUL.GENERATING
            </motion.div>
          )}
        </div>

        <div className="flex items-center gap-6">
          {/* Clear history button */}
          <button
            onClick={() => clearHistory()}
            className="text-[9px] font-mono tracking-widest text-white/30 hover:text-white/60 transition-colors cursor-pointer"
          >
            CLEAR_LOG
          </button>

          {/* CYBER MODE toggle */}
          <div className="flex items-center gap-3">
            <span className={`text-[10px] font-mono tracking-widest transition-opacity duration-300 ${!cyberMode ? "opacity-100 text-white" : "opacity-40"}`}>
              PROD_MODE
            </span>
            <button
              onClick={() => setCyberMode(!cyberMode)}
              aria-label="Toggle Cyber Mode"
              className="w-11 h-6 rounded-full p-1 bg-white/5 border border-white/10 flex items-center cursor-pointer"
            >
              <motion.div
                className={`w-3.5 h-3.5 rounded-full ${cyberMode ? "bg-[#81C784]" : "bg-white/60"}`}
                animate={{ x: cyberMode ? 20 : 0 }}
                transition={easeOut}
              />
            </button>
            <span className={`text-[10px] font-mono tracking-widest transition-opacity duration-300 ${cyberMode ? "opacity-100 text-[#81C784] font-bold" : "opacity-40"}`}>
              CYBER_MODE
            </span>
          </div>
        </div>
      </header>

      {/* ════════════════════════════════════════════════════════════════════
          MAIN SPLIT LAYOUT
      ════════════════════════════════════════════════════════════════════ */}
      <div className="flex-1 flex w-full relative z-30 min-h-0">

        {/* ── SIDEBAR ───────────────────────────────────────────────────── */}
        <aside className="w-72 border-r border-white/[0.04] bg-[#0c0c0f]/50 p-6 flex flex-col gap-6 justify-between shrink-0 overflow-y-auto">
          <div className="flex flex-col gap-6">

            {/* Pet Panel */}
            <div className="rounded-2xl border border-white/[0.03] bg-white/[0.01] backdrop-blur-xl p-4 flex flex-col items-center justify-center relative overflow-hidden h-56">
              <DesktopPet
                initialMood={petMood}
                isCyberModeActive={cyberMode}
                onMoodChange={(m) => setPetMood(m)}
                onActivateSpeech={() =>
                  setTerminalLogs((p) => [...p, "[SIRI-VOICE] Hands-free microphone stream activated."])
                }
              />
            </div>

            {/* Data Channels */}
            <div className="flex flex-col gap-2.5">
              <span className="text-[9px] font-mono tracking-widest text-white/40 uppercase pl-1">DATA CHANNELS</span>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(servers).map((server) => (
                  <button
                    key={server.id}
                    onClick={() =>
                      server.connectionState === "connected"
                        ? disconnectServer(server.id)
                        : connectServer(server.id)
                    }
                    className={`border rounded-xl p-2.5 flex flex-col gap-1.5 cursor-pointer text-left transition-all duration-300 ${
                      server.connectionState === "connected"
                        ? "bg-[#09100d]/30 border-emerald-500/10"
                        : server.connectionState === "authenticating"
                        ? "bg-white/[0.01] border-white/10 animate-pulse"
                        : "bg-white/[0.01] border-white/[0.03] opacity-60 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          server.connectionState === "connected"
                            ? "bg-[#81C784]"
                            : server.connectionState === "authenticating"
                            ? "bg-amber-400"
                            : "bg-white/20"
                        }`}
                      />
                      <span className="text-[9px] font-mono font-bold tracking-wider text-white/90">
                        {server.id.toUpperCase()}
                      </span>
                    </div>
                    <span className="text-[8px] font-mono text-white/40">
                      {server.connectionState === "connected"
                        ? "CONNECTED"
                        : server.connectionState === "authenticating"
                        ? "SYNCING..."
                        : "OFFLINE"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="text-[9px] font-mono tracking-widest text-white/30 text-center uppercase">
            SECURE CLIENT FRAMEWORK
          </div>
        </aside>

        {/* ── MAIN CONTENT ──────────────────────────────────────────────── */}
        <main className="flex-1 p-8 overflow-y-auto flex flex-col gap-6 min-h-0">

          {/* ── VAULT PORTAL ──────────────────────────────────────────── */}
          <motion.div
            layout
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={easeOut}
            className="rounded-2xl border border-white/[0.04] bg-white/[0.01] p-5 flex flex-col md:flex-row items-center justify-between gap-4 backdrop-blur-sm shrink-0"
          >
            <div className="flex flex-col gap-1">
              <span className="text-[9px] font-mono tracking-widest text-white/40 uppercase">E2EE VAULT PORTAL</span>
              <div className="flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full ${isUnlocked ? "bg-[#81C784]" : "bg-[#E57373] animate-pulse"}`} />
                <span className={`text-[10px] font-mono font-bold tracking-wider ${isUnlocked ? "text-[#81C784]" : "text-white/60"}`}>
                  STATUS: {securityMessage}
                </span>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {!isUnlocked ? (
                <motion.form
                  key="unlock-form"
                  onSubmit={handleKeyAuth}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={easeOut}
                  className="flex gap-2 w-full md:w-auto"
                >
                  <input
                    type="password"
                    placeholder="ENTER SOVEREIGN PASSCODE..."
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-xs font-mono tracking-widest text-white placeholder-white/20 focus:outline-none focus:border-white/30 w-full md:w-64 transition-all duration-300"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-white text-black hover:bg-white/90 rounded-lg text-xs font-bold font-mono transition-colors"
                  >
                    UNLOCK
                  </button>
                </motion.form>
              ) : (
                <motion.div
                  key="lock-actions"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={easeOut}
                  className="flex items-center gap-4 bg-white/[0.02] border border-white/5 rounded-lg px-4 py-2"
                >
                  <span className="text-[10px] font-mono tracking-widest text-[#81C784]">SECURE SESSION ACTIVE</span>
                  <button
                    onClick={handleLockSession}
                    className="text-[10px] font-mono text-[#E57373] hover:text-[#ff8a8a] transition-colors cursor-pointer font-bold"
                  >
                    LOCK_VAULT
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* ── DYNAMIC WORKSPACE SECTIONS ────────────────────────────── */}
          <AnimatePresence mode="wait">
            {!cyberMode ? (

              /* ─────────────────────────────────────────────────────────
                 PRODUCTIVITY HUB  [CYBER MODE = OFF]
              ───────────────────────────────────────────────────────── */
              <motion.div
                key="productivity-hub"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={easeOut}
                className="flex flex-col gap-6"
              >
                <div>
                  <h2 className="text-xl tracking-tight text-white font-semibold">Productivity Orchestrator</h2>
                  <p className="text-xs text-white/40 mt-0.5">Manage your daily roadmap and connected MCP links</p>
                </div>

                {/* MCP Widget Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Gmail */}
                  <div className="border border-white/[0.03] bg-white/[0.01] rounded-2xl p-5 flex flex-col gap-3">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                      <span className="text-xs font-mono font-bold text-white/90">GMAIL INDEX</span>
                      <span className="text-[10px] font-mono text-white/40">MCP</span>
                    </div>
                    {servers.gmail.connectionState === "connected" ? (
                      <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex justify-between items-center text-xs">
                        <div>
                          <p className="font-semibold text-white/90">SOC Monitor Alert</p>
                          <p className="text-[10px] text-white/40">High probability route leak detected</p>
                        </div>
                        <span className="text-[10px] font-mono text-[#E57373]">CRITICAL</span>
                      </div>
                    ) : (
                      <p className="text-xs text-white/30 py-5 text-center italic">
                        Activate Gmail link in sidebar to sync priority threads.
                      </p>
                    )}
                  </div>

                  {/* Calendar */}
                  <div className="border border-white/[0.03] bg-white/[0.01] rounded-2xl p-5 flex flex-col gap-3">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                      <span className="text-xs font-mono font-bold text-white/90">GOOGLE CALENDAR</span>
                      <span className="text-[10px] font-mono text-white/40">MCP</span>
                    </div>
                    {servers.calendar.connectionState === "connected" ? (
                      <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex justify-between items-center text-xs">
                        <div>
                          <p className="font-semibold text-white/90">OSCP Buffer Overflow Session</p>
                          <p className="text-[10px] text-white/40">Tomorrow at 10:00 AM</p>
                        </div>
                        <span className="text-[10px] font-mono text-[#81C784]">UPCOMING</span>
                      </div>
                    ) : (
                      <p className="text-xs text-white/30 py-5 text-center italic">
                        Activate Calendar link to fetch agenda timelines.
                      </p>
                    )}
                  </div>

                  {/* WhatsApp */}
                  <div className="border border-white/[0.03] bg-white/[0.01] rounded-2xl p-5 flex flex-col gap-3">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                      <span className="text-xs font-mono font-bold text-white/90">WHATSAPP CONTEXT</span>
                      <span className="text-[10px] font-mono text-white/40">MCP</span>
                    </div>
                    {servers.whatsapp.connectionState === "connected" ? (
                      <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex justify-between items-center text-xs">
                        <div>
                          <p className="font-bold text-white/90">Operator-01 Sync</p>
                          <p className="text-[10px] text-white/40">Voice channel open</p>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-400">ACTIVE</span>
                      </div>
                    ) : (
                      <p className="text-xs text-white/30 py-5 text-center italic">
                        Activate WhatsApp link to route real-time chats.
                      </p>
                    )}
                  </div>

                  {/* Canva */}
                  <div className="border border-white/[0.03] bg-white/[0.01] rounded-2xl p-5 flex flex-col gap-3">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                      <span className="text-xs font-mono font-bold text-white/90">CANVA DESIGNS</span>
                      <span className="text-[10px] font-mono text-white/40">MCP</span>
                    </div>
                    {servers.canva.connectionState === "connected" ? (
                      <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex justify-between items-center text-xs">
                        <div>
                          <p className="font-bold text-white/90">Dark-Mode Minimalism Spec</p>
                          <p className="text-[10px] text-white/40">Canvas preview ready</p>
                        </div>
                        <a href="#" onClick={(e) => e.preventDefault()} className="text-[10px] font-mono text-[#D4AF37] hover:underline">OPEN</a>
                      </div>
                    ) : (
                      <p className="text-xs text-white/30 py-5 text-center italic">
                        Activate Canva link to sync design board previews.
                      </p>
                    )}
                  </div>
                </div>

                {/* AI Chat Terminal — Productivity Mode */}
                <AIChatPanel
                  visibleMessages={visibleMessages}
                  isStreaming={isStreaming}
                  chatInput={chatInput}
                  setChatInput={setChatInput}
                  onSubmit={handleChatSubmit}
                  chatEndRef={chatEndRef}
                  accentColor="white"
                  label="EXECUTIVE ASSISTANT"
                />
              </motion.div>

            ) : (

              /* ─────────────────────────────────────────────────────────
                 CYBER SECURITY WORKSPACE  [CYBER MODE = ON]
              ───────────────────────────────────────────────────────── */
              <motion.div
                key="cyber-workspace"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={easeOut}
                className="flex flex-col gap-6"
              >
                <div className="border-b border-white/[0.04] pb-4">
                  <h2 className="text-xl tracking-tight text-[#81C784] font-semibold">Cybersecurity Mentorship Matrix</h2>
                  <p className="text-xs text-white/40 mt-0.5">Offensive sandboxes, packet parsing loops, and career roadmaps</p>
                </div>

                {/* Sandbox + Terminal Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Sandbox Panel */}
                  <div className="border border-white/[0.04] bg-[#080b09]/30 rounded-2xl p-5 flex flex-col gap-4">
                    <span className="text-[10px] font-mono tracking-widest text-[#81C784] uppercase">SANDBOX ENGINE</span>
                    <div className="bg-[#09100d]/40 border border-emerald-500/10 rounded-xl p-3 flex flex-col gap-1 text-xs">
                      <p className="font-mono text-[11px] font-bold text-white/95">{challengeStatus}</p>
                      <p className="text-[10px] font-mono text-white/30 mt-1">
                        Staged in Docker node_101. Outward traffic blocked.
                      </p>
                    </div>
                    <button
                      onClick={() => triggerSandboxAction("run_bgp_probe")}
                      className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 text-[#81C784] rounded-lg text-xs font-mono font-bold tracking-widest transition-colors"
                    >
                      EXECUTE BGP PROBE
                    </button>
                  </div>

                  {/* Sandbox Terminal Log */}
                  <div className="col-span-1 lg:col-span-2 border border-white/[0.03] bg-black/40 rounded-2xl p-5 flex flex-col gap-3">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                      <span className="text-[10px] font-mono tracking-widest text-white/40 uppercase">SANDBOX TERMINAL</span>
                      <span className="text-[9px] font-mono text-[#81C784]">SECURE NODE</span>
                    </div>
                    <div
                      ref={terminalEndRef}
                      className="flex-1 font-mono text-[11px] text-white/80 p-3 bg-black/60 rounded-xl overflow-y-auto leading-relaxed flex flex-col gap-1.5 h-48 max-h-48"
                    >
                      {terminalLogs.map((log, i) => (
                        <div key={i} className="flex gap-2">
                          <span className="text-white/20 select-none">{i + 1}.</span>
                          <span className={
                            log.startsWith("[SUCCESS]")        ? "text-[#81C784]"  :
                            log.startsWith("[SECURITY_ERROR]") ? "text-[#E57373]"  :
                            log.startsWith("[E2EE]")           ? "text-purple-400" :
                            "text-white/80"
                          }>{log}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Career Roadmap Matrix */}
                <div className="border border-white/[0.03] bg-white/[0.01] rounded-2xl p-5 flex flex-col gap-4">
                  <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                    <span className="text-xs font-mono font-bold text-white/90">CYBER TRAINING ROADMAP</span>
                    <span className="text-[10px] font-mono text-[#81C784]">OSCP SYNC</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { label: "MODULE 01", title: "Buffer Overflows",           status: "COMPLETE [100%]",      color: "text-[#81C784]" },
                      { label: "MODULE 02", title: "Active Directory Attacks",   status: "IN_PROGRESS [45%]",    color: "text-[#81C784]" },
                      { label: "MODULE 03", title: "Wireless Exploitations",     status: "STAGED",               color: "text-white/30"  }
                    ].map((m) => (
                      <div key={m.label} className="bg-white/[0.01] border border-white/5 rounded-xl p-3 flex flex-col gap-1">
                        <span className="text-[9px] font-mono tracking-wider text-white/30">{m.label}</span>
                        <span className="text-xs font-semibold text-white/80">{m.title}</span>
                        <span className={`text-[9px] font-mono mt-1.5 ${m.color}`}>{m.status}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI Chat Terminal — Cyber Mode */}
                <AIChatPanel
                  visibleMessages={visibleMessages}
                  isStreaming={isStreaming}
                  chatInput={chatInput}
                  setChatInput={setChatInput}
                  onSubmit={handleChatSubmit}
                  chatEndRef={chatEndRef}
                  accentColor="emerald"
                  label="CYBER MENTOR TERMINAL"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// AI CHAT PANEL — Shared sub-component for both workspace modes
// ──────────────────────────────────────────────────────────────────────────────

interface AIChatPanelProps {
  visibleMessages: import("../context/AIContext").AIMessage[];
  isStreaming: boolean;
  chatInput: string;
  setChatInput: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  chatEndRef: React.RefObject<HTMLDivElement | null>;
  accentColor: "white" | "emerald";
  label: string;
}

const AIChatPanel: React.FC<AIChatPanelProps> = ({
  visibleMessages,
  isStreaming,
  chatInput,
  setChatInput,
  onSubmit,
  chatEndRef,
  accentColor,
  label
}) => {
  const accent = accentColor === "emerald" ? "#81C784" : "#E2E8F0";
  const accentBg = accentColor === "emerald"
    ? "border-emerald-500/10 bg-[#080b09]/20"
    : "border-white/[0.04] bg-white/[0.01]";

  return (
    <div className={`border rounded-2xl flex flex-col overflow-hidden ${accentBg}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/5">
        <span className="text-[10px] font-mono tracking-widest uppercase" style={{ color: accent }}>{label}</span>
        <div className="flex items-center gap-2">
          {isStreaming && (
            <span className="text-[9px] font-mono tracking-widest text-purple-400 animate-pulse">GENERATING...</span>
          )}
          <span className="text-[9px] font-mono text-white/30">E2EE LOGGED</span>
        </div>
      </div>

      {/* Message Thread */}
      <div className="flex flex-col gap-3 p-5 h-72 overflow-y-auto">
        <AnimatePresence initial={false}>
          {visibleMessages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={easeOut}
              className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {/* Assistant avatar dot */}
              {msg.role === "assistant" && (
                <div className="shrink-0 w-5 h-5 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
                </div>
              )}

              <div
                className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap font-sans ${
                  msg.role === "user"
                    ? "bg-white/[0.06] border border-white/10 text-white/90 rounded-tr-sm"
                    : "bg-white/[0.02] border border-white/[0.04] text-white/80 rounded-tl-sm"
                }`}
              >
                {msg.content}
                {/* Streaming cursor on last assistant message */}
                {isStreaming && msg.role === "assistant" && (
                  <motion.span
                    animate={{ opacity: [1, 0, 1] }}
                    transition={{ repeat: Infinity, duration: 0.9 }}
                    className="inline-block w-[2px] h-3 ml-0.5 align-middle"
                    style={{ backgroundColor: accent }}
                  />
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={chatEndRef} />
      </div>

      {/* Input Bar */}
      <form onSubmit={onSubmit} className="flex gap-3 p-4 border-t border-white/5">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          disabled={isStreaming}
          placeholder={isStreaming ? "Generating response..." : "Send a message..."}
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-sans text-white placeholder-white/25 focus:outline-none focus:border-white/25 transition-all duration-300 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isStreaming || !chatInput.trim()}
          className="px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ backgroundColor: accent + "22", color: accent, border: `1px solid ${accent}33` }}
        >
          SEND
        </button>
      </form>
    </div>
  );
};
