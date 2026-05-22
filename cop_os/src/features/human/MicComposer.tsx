import debug from 'debug';
import { useEffect, useRef, useState } from 'react';
import { useT } from '../../lib/i18n/I18nContext';

const composerLog = debug('human:mic-composer');

export interface MicComposerProps {
  disabled: boolean;
  onSubmit: (text: string) => Promise<void> | void;
  onError?: (message: string) => void;
  language?: string;
}

type RecordingState = 'idle' | 'recording' | 'transcribing';

export function MicComposer({
  disabled,
  onSubmit,
  onError,
  language = 'en',
}: MicComposerProps) {
  const { t } = useT();
  const [state, setState] = useState<RecordingState>('idle');
  const recorderRef = useRef<any>(null);
  const disposedRef = useRef(false);
  const startInFlightRef = useRef(false);

  useEffect(() => {
    disposedRef.current = false;
    return () => {
      disposedRef.current = true;
      stopRecording();
    };
  }, []);

  useEffect(() => {
    function shouldIgnoreFocus(target: EventTarget | null): boolean {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
        return true;
      }
      if (target.isContentEditable) return true;
      const editableAncestor = target.closest('[contenteditable]');
      if (editableAncestor instanceof HTMLElement) {
        const value = editableAncestor.getAttribute('contenteditable');
        if (value === '' || value === 'true' || value === 'plaintext-only') {
          return true;
        }
      }
      return false;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space') return;
      if (event.repeat) return;
      if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
      if (shouldIgnoreFocus(event.target ?? document.activeElement)) return;
      event.preventDefault();
      
      if (disabled || state === 'transcribing') return;
      
      if (state === 'recording') {
        stopRecording();
      } else {
        void startRecording();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state, disabled]);

  const startRecording = async () => {
    if (startInFlightRef.current) return;
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      if (onError) onError('Web Speech API is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    startInFlightRef.current = true;
    try {
      if (onError) onError(''); 
      const recognition = new SpeechRecognition();
      recognition.lang = language || 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = async (event: any) => {
        if (disposedRef.current) return;
        const transcript = event.results[0][0].transcript;
        setState('transcribing');
        if (transcript.trim()) {
          await onSubmit(transcript.trim());
        } else {
          if (onError) onError(t('mic.noSpeechDetected'));
        }
        setState('idle');
      };

      recognition.onerror = (event: any) => {
        if (disposedRef.current) return;
        setState('idle');
        if (event.error !== 'no-speech' && onError) {
          onError(`Microphone access failed: ${event.error}`);
        }
      };

      recognition.onend = () => {
        if (!disposedRef.current && state === 'recording') {
            setState('idle');
        }
      };

      recorderRef.current = recognition;
      recognition.start();
      setState('recording');
      composerLog('recording started (Web Speech API)');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      composerLog('start failed: %s', msg);
      if (onError) onError(`Microphone access failed: ${msg}`);
      setState('idle');
    } finally {
      startInFlightRef.current = false;
    }
  };

  const stopRecording = () => {
    if (recorderRef.current) {
      try {
        recorderRef.current.stop();
      } catch (e) {}
      recorderRef.current = null;
    }
    if (state === 'recording') setState('idle');
  };

  const handleClick = () => {
    if (disabled || state === 'transcribing') return;
    if (state === 'recording') {
      stopRecording();
    } else {
      void startRecording();
    }
  };

  const isRecording = state === 'recording';
  const isBusy = state === 'transcribing';
  const buttonDisabled = disabled || isBusy;

  const label = isBusy
    ? t('mic.transcribing')
    : isRecording
      ? t('mic.tapToSend')
      : disabled
        ? t('mic.waitingForAgent')
        : t('mic.tapAndSpeak');

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          aria-label={isRecording ? t('mic.stopRecording') : t('mic.startRecording')}
          onClick={handleClick}
          disabled={buttonDisabled}
          className={`relative w-14 h-14 flex items-center justify-center rounded-full text-white shadow-soft transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
            isRecording ? 'bg-coral-500 hover:bg-coral-400' : 'bg-primary-500 hover:bg-primary-600'
          }`}>
          {isRecording && (
            <span className="absolute inset-0 rounded-full bg-coral-500/40 animate-ping" />
          )}
          {isBusy ? (
            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
          ) : (
            <svg
              className="relative w-6 h-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
              />
            </svg>
          )}
        </button>
        <span className="text-xs text-stone-500 dark:text-neutral-400 select-none">{label}</span>
      </div>
    </div>
  );
}

export default MicComposer;
