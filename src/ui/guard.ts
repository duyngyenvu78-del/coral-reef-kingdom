import { useRef } from 'react';

/** Chặn bấm đúp: bỏ qua lần gọi quá sát lần trước. */
export function useTapGuard(ms = 450) {
  const last = useRef(0);
  return (action: () => void) => {
    const now = performance.now();
    if (now - last.current < ms) return;
    last.current = now;
    action();
  };
}
