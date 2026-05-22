import React, { createContext, useCallback, useContext, useEffect, useRef, useState, useMemo } from "react";
import { useAI } from "./AIContext";

export type VoiceState = "disabled" | "listening" | "processing" | "streaming_response" | "error";
type PetMood = "idle" | "thinking" | "cyber" | "error";

interface AudioStreamContextType {
  voiceState: VoiceState;
  audioLevels: number[];
  isMuted: boolean;
  toggleVoiceEngine: (enabled: boolean) => void;
  speakResponse: (text: string) => Promise<void>;
  stopSpeaking: () => void;
}

const AudioStreamContext = createContext<AudioStreamContextType | undefined>(undefined);
const idleLevels = () => new Array(16).fill(2) as number[];

export const AudioStreamProvider: React.FC<{ children: React.ReactNode; onMoodChange?: (mood: PetMood) => void }> = ({ children, onMoodChange }) => {
  const { sendMessage, isStreaming, cyberMode } = useAI();
  const [voiceState, setVoiceState] = useState<VoiceState>("disabled");
  const [audioLevels, setAudioLevels] = useState<number[]>(idleLevels);
  const [isMuted] = useState(false);

  const mountedRef = useRef(true);
  const voiceStateRef = useRef<VoiceState>("disabled");
  const isStreamingRef = useRef(isStreaming);
  const cyberModeRef = useRef(cyberMode);
  const isProcessingIntentRef = useRef(false);
  const generationRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const intentTimeoutRef = useRef<number | null>(null);

  const updateVoiceState = useCallback((newState: VoiceState) => {
    voiceStateRef.current = newState;
    if (mountedRef.current) setVoiceState(newState);

    if (!onMoodChange) return;
    if (newState === "processing") onMoodChange("thinking");
    else if (newState === "error") onMoodChange("error");
    else onMoodChange(cyberModeRef.current ? "cyber" : "idle");
  }, [onMoodChange]);

  useEffect(() => {
    isStreamingRef.current = isStreaming;
    if (isStreaming && voiceStateRef.current === "listening") updateVoiceState("processing");
  }, [isStreaming, updateVoiceState]);

  useEffect(() => {
    cyberModeRef.current = cyberMode;
  }, [cyberMode]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
  }, []);

  const teardownAudioPipeline = useCallback((resetLevels = true) => {
    generationRef.current += 1;

    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (intentTimeoutRef.current !== null) {
      window.clearTimeout(intentTimeoutRef.current);
      intentTimeoutRef.current = null;
    }

    sourceNodeRef.current?.disconnect();
    sourceNodeRef.current = null;
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;

    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext && audioContext.state !== "closed") {
      void audioContext.close().catch(() => undefined);
    }

    stopSpeaking();
    isProcessingIntentRef.current = false;
    if (resetLevels && mountedRef.current) setAudioLevels(idleLevels());
  }, [stopSpeaking]);

  const playSystemChime = useCallback(() => {
    const audioCtx = audioContextRef.current;
    if (!audioCtx || audioCtx.state === "closed") return;

    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    oscillator.frequency.setValueAtTime(520, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(760, audioCtx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + 0.25);
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.25);
  }, []);

  const processAudioFrame = useCallback(() => {
    if (!mountedRef.current || !analyserRef.current || voiceStateRef.current === "disabled") return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserRef.current.getByteFrequencyData(dataArray);

    const totalBars = 16;
    const pointsPerBar = Math.max(1, Math.floor(bufferLength / totalBars));
    const nextLevels = idleLevels();
    let amplitudeSum = 0;

    for (let i = 0; i < totalBars; i += 1) {
      let sum = 0;
      for (let j = 0; j < pointsPerBar; j += 1) {
        sum += dataArray[i * pointsPerBar + j] ?? 0;
      }
      const average = sum / pointsPerBar;
      amplitudeSum += average;
      nextLevels[i] = Math.max(2, Math.floor((average / 255) * 28) + 2);
    }

    setAudioLevels(nextLevels);

    if (
      amplitudeSum / totalBars > 50 &&
      voiceStateRef.current === "listening" &&
      !isStreamingRef.current &&
      !isProcessingIntentRef.current
    ) {
      isProcessingIntentRef.current = true;
      updateVoiceState("processing");
      playSystemChime();
      const intentGeneration = generationRef.current;
      intentTimeoutRef.current = window.setTimeout(() => {
        intentTimeoutRef.current = null;
        void sendMessage("Verify local secure storage partition integrity.")
          .catch((error) => {
            console.warn("Voice intent dispatch failed.", error);
            updateVoiceState("error");
          })
          .finally(() => {
            if (!mountedRef.current || generationRef.current !== intentGeneration) return;
            isProcessingIntentRef.current = false;
            if (voiceStateRef.current !== "disabled") {
              updateVoiceState("listening");
              processAudioFrame();
            }
          });
      }, 650);
      return;
    }

    animationFrameRef.current = window.requestAnimationFrame(processAudioFrame);
  }, [playSystemChime, sendMessage, updateVoiceState]);

  const initializeAudioHardware = useCallback(async () => {
    const runGeneration = generationRef.current + 1;
    teardownAudioPipeline();
    generationRef.current = runGeneration;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (!mountedRef.current || generationRef.current !== runGeneration) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const analyser = audioCtx.createAnalyser();
      const source = audioCtx.createMediaStreamSource(stream);
      analyser.fftSize = 64;
      source.connect(analyser);

      mediaStreamRef.current = stream;
      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      sourceNodeRef.current = source;
      isProcessingIntentRef.current = false;
      updateVoiceState("listening");
      processAudioFrame();
    } catch (error) {
      console.warn("Audio hardware initialization blocked.", error);
      teardownAudioPipeline();
      updateVoiceState("error");
    }
  }, [processAudioFrame, teardownAudioPipeline, updateVoiceState]);

  const toggleVoiceEngine = useCallback((enabled: boolean) => {
    if (enabled) void initializeAudioHardware();
    else {
      teardownAudioPipeline();
      updateVoiceState("disabled");
    }
  }, [initializeAudioHardware, teardownAudioPipeline, updateVoiceState]);

  const speakResponse = useCallback(async (text: string): Promise<void> => {
    stopSpeaking();
    if (!text.trim()) return;

    updateVoiceState("streaming_response");
    const utterance = new SpeechSynthesisUtterance(text.replace(/[#*`\[\]()]/g, ""));
    utterance.rate = 1.05;
    utterance.pitch = 0.95;
    utterance.onend = () => {
      if (voiceStateRef.current !== "disabled") {
        updateVoiceState("listening");
        processAudioFrame();
      }
    };
    window.speechSynthesis.speak(utterance);
  }, [processAudioFrame, stopSpeaking, updateVoiceState]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      teardownAudioPipeline(false);
    };
  }, [teardownAudioPipeline]);

  const value = useMemo<AudioStreamContextType>(() => ({
    voiceState,
    audioLevels,
    isMuted,
    toggleVoiceEngine,
    speakResponse,
    stopSpeaking,
  }), [audioLevels, isMuted, speakResponse, stopSpeaking, toggleVoiceEngine, voiceState]);

  return <AudioStreamContext.Provider value={value}>{children}</AudioStreamContext.Provider>;
};

export const useAudioStream = (): AudioStreamContextType => {
  const context = useContext(AudioStreamContext);
  if (!context) throw new Error("useAudioStream must be used within an AudioStreamProvider.");
  return context;
};
