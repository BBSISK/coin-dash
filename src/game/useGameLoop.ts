import { useEffect, useRef } from 'react';

/** Runs `callback` once per animation frame with delta time in seconds. */
export function useGameLoop(callback: (dt: number) => void) {
  const cbRef = useRef(callback);
  cbRef.current = callback; // always call the latest closure, never restart the loop

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      // Cap dt so a background tab doesn't teleport everything on return.
      const dt = Math.min((now - last) / 1000, 1 / 20);
      last = now;
      cbRef.current(dt);
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf); // no leaked loops on unmount
  }, []);
}