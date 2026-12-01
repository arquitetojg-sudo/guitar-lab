import { useEffect, useState } from 'react';

/** Cronômetro regressivo simples (segundos), com iniciar/pausar e reiniciar. */
export function useCountdown(initialSeconds: number) {
  const [left, setLeft] = useState(initialSeconds);
  const [ticking, setTicking] = useState(false);
  useEffect(() => {
    if (!ticking) return;
    const t = window.setInterval(() => setLeft((s) => {
      if (s <= 1) {
        setTicking(false);
        return 0;
      }
      return s - 1;
    }), 1000);
    return () => window.clearInterval(t);
  }, [ticking]);
  return {
    left,
    ticking,
    toggle: () => setTicking((t) => !t),
    reset: (seconds: number) => {
      setLeft(seconds);
      setTicking(false);
    },
  };
}

export const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
