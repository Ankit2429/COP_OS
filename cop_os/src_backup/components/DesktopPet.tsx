import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type PetMood = "idle" | "thinking" | "cyber" | "error";

interface DesktopPetProps {
  initialMood?: PetMood;
  onActivateSpeech?: () => void;
  className?: string;
  onMoodChange?: (mood: PetMood) => void;
  isCyberModeActive?: boolean;
}

export const DesktopPet: React.FC<DesktopPetProps> = ({
  initialMood = "idle",
  onActivateSpeech,
  className = "",
  onMoodChange,
  isCyberModeActive = false,
}) => {
  const [mood, setMood] = useState<PetMood>(initialMood);
  const [isHovered, setIsHovered] = useState(false);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [blinkKey, setBlinkKey] = useState(0);
  const rippleTimeoutsRef = useRef<number[]>([]);

  // Sync initialMood if it changes externally
  useEffect(() => {
    setMood(initialMood);
  }, [initialMood]);

  // Sync mood when isCyberModeActive is toggled externally
  useEffect(() => {
    setMood(isCyberModeActive ? "cyber" : "idle");
  }, [isCyberModeActive]);

  // Notify parent of mood changes
  useEffect(() => {
    if (onMoodChange) {
      onMoodChange(mood);
    }
  }, [mood, onMoodChange]);

  // Periodic blinking effect for the 'idle' and 'cyber' states
  useEffect(() => {
    if (mood !== "idle" && mood !== "cyber") return;

    const interval = setInterval(() => {
      // Trigger a blink animation by changing a key
      setBlinkKey((prev) => prev + 1);
    }, 4000);

    return () => clearInterval(interval);
  }, [mood]);

  useEffect(() => {
    return () => {
      rippleTimeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
      rippleTimeoutsRef.current = [];
    };
  }, []);

  // Handle click to trigger speech activation and ripple visual effects
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const newRipple = {
      id: Date.now(),
      x,
      y,
    };

    setRipples((prev) => [...prev, newRipple]);
    
    // Auto-remove ripple after animation finishes
    const timeoutId = window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== newRipple.id));
      rippleTimeoutsRef.current = rippleTimeoutsRef.current.filter((id) => id !== timeoutId);
    }, 1000);
    rippleTimeoutsRef.current.push(timeoutId);

    if (onActivateSpeech) {
      onActivateSpeech();
    }
  };

  // Mouth path calculations based on mood and hover state
  const getMouthPath = () => {
    if (mood === "error") {
      return "M 35 64 Q 50 52 65 64"; // Sad frown
    }
    if (mood === "thinking") {
      return "M 42 60 Q 50 60 58 60"; // Narrow thinking line
    }
    if (mood === "cyber") {
      return isHovered 
        ? "M 35 58 Q 50 72 65 58"  // Technical cyber smile on hover
        : "M 35 60 L 65 60";       // Perfectly straight line for cyber idle
    }
    
    // Idle state
    return isHovered 
      ? "M 35 58 Q 50 72 65 58"    // Beautiful deep smile on hover
      : "M 35 60 Q 50 60 65 60";   // Muted, sleek straight-ish line
  };

  // Background style classes based on mood state
  const getBackgroundClass = () => {
    switch (mood) {
      case "thinking":
        return "bg-[#0c0c0e]/80 border-white/5 shadow-[0_0_30px_rgba(0,0,0,0.8)]";
      case "cyber":
        return "bg-[#09100d]/70 border-emerald-500/10 shadow-[0_0_25px_rgba(16,185,129,0.05)]";
      case "error":
        return "bg-[#140b0b]/75 border-red-500/15 shadow-[0_0_25px_rgba(239,68,68,0.07)]";
      case "idle":
      default:
        return "bg-white/[0.03] backdrop-blur-xl border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)]";
    }
  };

  // Hover transition configuration following the crisp cubic-bezier curve in the spec
  const hoverTransition = {
    duration: 0.4,
    ease: [0.25, 1, 0.5, 1] as [number, number, number, number], // Crisp ease-out curve from ruleset
  };

  return (
    <div className={`relative select-none ${className}`}>
      {/* Click Ripple Effect Rings (Activated via Touch/Click) */}
      <AnimatePresence>
        {ripples.map((ripple) => (
          <motion.span
            key={ripple.id}
            className="absolute rounded-full pointer-events-none bg-white/20 border border-white/30 z-10"
            initial={{
              width: 0,
              height: 0,
              x: ripple.x,
              y: ripple.y,
              opacity: 0.6,
            }}
            animate={{
              width: 180,
              height: 180,
              x: ripple.x - 90,
              y: ripple.y - 90,
              opacity: 0,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        ))}
      </AnimatePresence>

      {/* Main Glassmorphic Pet Frame */}
      <motion.div
        className={`relative w-48 h-48 rounded-3xl border flex flex-col items-center justify-center p-6 cursor-pointer overflow-hidden transition-colors duration-500 ${getBackgroundClass()}`}
        whileHover={{ scale: 1.05, y: -4 }}
        whileTap={{ scale: 0.98 }}
        onHoverStart={() => setIsHovered(true)}
        onHoverEnd={() => setIsHovered(false)}
        onClick={handleClick}
        transition={hoverTransition}
      >
        {/* BACKGROUND SCENERY EFFECTS */}

        {/* 1. Idle Mode: Floating Dust/Scenery Particles */}
        {mood === "idle" && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={`particle-${i}`}
                className="absolute w-1 h-1 bg-white/20 rounded-full"
                style={{
                  top: `${20 + i * 12}%`,
                  left: `${15 + (i * 27) % 70}%`,
                }}
                animate={{
                  y: [-10, 10, -10],
                  x: [-5, 5, -5],
                  opacity: [0.1, 0.4, 0.1],
                }}
                transition={{
                  duration: 4 + (i % 3) * 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.5,
                }}
              />
            ))}
          </div>
        )}

        {/* 2. Thinking Mode: Soft Obsidian Pulse Glow */}
        {mood === "thinking" && (
          <motion.div
            className="absolute inset-0 pointer-events-none bg-gradient-to-br from-purple-500/5 to-transparent"
            animate={{
              opacity: [0.3, 0.7, 0.3],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}

        {/* 3. Cyber Mode: Low-opacity Matrix Grid Scrolling */}
        {mood === "cyber" && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-10 flex justify-between px-4">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={`matrix-stream-${i}`}
                className="w-[1px] h-full bg-emerald-400"
                style={{
                  background: "linear-gradient(180deg, rgba(16,185,129,0) 0%, rgba(16,185,129,1) 50%, rgba(16,185,129,0) 100%)"
                }}
                animate={{
                  y: ["-100%", "100%"],
                }}
                transition={{
                  duration: 2.5 + i * 0.8,
                  repeat: Infinity,
                  ease: "linear",
                  delay: i * 0.4,
                }}
              />
            ))}
            {/* Soft Green Ambient Scenery */}
            <div className="absolute inset-0 bg-emerald-500/[0.02]" />
          </div>
        )}

        {/* 4. Error Mode: Soft Blushing Dusty Coral Backdrop */}
        {mood === "error" && (
          <motion.div
            className="absolute inset-0 pointer-events-none bg-radial-glow bg-[#ef4444]/[0.04]"
            animate={{
              opacity: [0.5, 0.9, 0.5],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}

        {/* THE MINIMALIST FLAT VECTOR FACE */}
        <svg
          viewBox="0 0 100 100"
          className="w-24 h-24 z-10 pointer-events-none"
        >
          {/* EYES AND FACE EXPRESSIONS */}
          <g>
            {mood === "thinking" ? (
              // Rotating Loading Arcs for Eyes in Thinking State
              <g className="text-white/60">
                <motion.g
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                  style={{ originX: "30px", originY: "40px" }}
                >
                  <circle
                    cx="30"
                    cy="40"
                    r="6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="10 6"
                  />
                </motion.g>
                <motion.g
                  animate={{ rotate: -360 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                  style={{ originX: "70px", originY: "40px" }}
                >
                  <circle
                    cx="70"
                    cy="40"
                    r="6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="10 6"
                  />
                </motion.g>
              </g>
            ) : mood === "error" ? (
              // Worried Flat Lines for Eyes in Error State
              <g className="stroke-red-400/90" strokeWidth="2.5" strokeLinecap="round">
                <line x1="24" y1="40" x2="36" y2="40" />
                <line x1="64" y1="40" x2="76" y2="40" />
              </g>
            ) : mood === "cyber" ? (
              // Sharp Hexagonal/Sleek Tech Eyes in Cyber Mode
              <g fill="#10b981" className="shadow-emerald-500">
                {/* Left Tech Eye */}
                <motion.polygon
                  points="26,40 30,36 34,40 30,44"
                  animate={
                    blinkKey > 0
                      ? { scaleY: [1, 0.1, 1], y: [0, 2, 0] }
                      : {}
                  }
                  key={`cyber-left-blink-${blinkKey}`}
                  transition={{ duration: 0.18, ease: "easeInOut" }}
                  style={{ originX: "30px", originY: "40px" }}
                />
                {/* Right Tech Eye */}
                <motion.polygon
                  points="66,40 70,36 74,40 70,44"
                  animate={
                    blinkKey > 0
                      ? { scaleY: [1, 0.1, 1], y: [0, 2, 0] }
                      : {}
                  }
                  key={`cyber-right-blink-${blinkKey}`}
                  transition={{ duration: 0.18, ease: "easeInOut" }}
                  style={{ originX: "70px", originY: "40px" }}
                />
              </g>
            ) : (
              // Smooth Circles with Blinking Loop in Idle State
              <g fill="white" fillOpacity="0.85">
                {/* Left Eye */}
                <motion.circle
                  cx="30"
                  cy="40"
                  r="4.5"
                  animate={
                    blinkKey > 0
                      ? { scaleY: [1, 0.1, 1], y: [0, 2, 0] }
                      : {}
                  }
                  key={`left-blink-${blinkKey}`}
                  transition={{ duration: 0.18, ease: "easeInOut" }}
                  style={{ originX: "30px", originY: "40px" }}
                />
                {/* Right Eye */}
                <motion.circle
                  cx="70"
                  cy="40"
                  r="4.5"
                  animate={
                    blinkKey > 0
                      ? { scaleY: [1, 0.1, 1], y: [0, 2, 0] }
                      : {}
                  }
                  key={`right-blink-${blinkKey}`}
                  transition={{ duration: 0.18, ease: "easeInOut" }}
                  style={{ originX: "70px", originY: "40px" }}
                />
              </g>
            )}
          </g>

          {/* MOUTH PATH */}
          <motion.path
            d={getMouthPath()}
            fill="none"
            stroke={mood === "cyber" ? "#10b981" : mood === "error" ? "#f87171" : "white"}
            strokeWidth="2.5"
            strokeLinecap="round"
            animate={{ d: getMouthPath() }}
            transition={hoverTransition}
          />
        </svg>

        {/* Small Active Mode Indicator Tag */}
        <div className="absolute bottom-3 text-[10px] tracking-widest font-mono select-none uppercase pointer-events-none opacity-40">
          {mood === "cyber" ? (
            <span className="text-emerald-400 font-bold">CYBER.ON</span>
          ) : mood === "thinking" ? (
            <span className="text-purple-400 animate-pulse">THINKING</span>
          ) : mood === "error" ? (
            <span className="text-red-400 font-bold">SYS.ERR</span>
          ) : (
            <span className="text-white/60">SOUL.IDLE</span>
          )}
        </div>
      </motion.div>
    </div>
  );
};
