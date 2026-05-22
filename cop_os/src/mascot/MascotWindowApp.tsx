import { useEffect, useRef, useState } from 'react';

import { YellowMascot } from '../features/human/Mascot/YellowMascot';
import type { MascotFace } from '../features/human/Mascot/Ghosty';

const SLEEP_DELAY_MS = 2000;

const MascotWindowApp = () => {
  const [face, setFace] = useState<MascotFace>('sleep');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const { hovering } = (e as CustomEvent<{ hovering: boolean }>).detail;
      if (hovering) {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        setFace('idle');
      } else {
        timeoutRef.current = setTimeout(() => {
          setFace('sleep');
          timeoutRef.current = null;
        }, SLEEP_DELAY_MS);
      }
    };

    window.addEventListener('mascot:hover-state', handler);
    return () => {
      window.removeEventListener('mascot:hover-state', handler);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <div 
      className="mascot-window animate-float"
      style={{ 
        position: 'fixed', 
        inset: 0, 
        background: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }} 
      data-face={face}
      data-tauri-drag-region
    >
      <div 
        style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <YellowMascot face={face} groundShadowOpacity={0.75} compactArmShading />
      </div>
    </div>
  );
};

export default MascotWindowApp;
