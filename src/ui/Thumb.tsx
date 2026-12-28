import { useEffect, useRef } from 'react';
import { loadSprites } from '../render/spriteLoader.ts';

/** Canvas thu nhỏ sắc nét; vẽ lại khi `id` đổi hoặc đổi cỡ. */
export function Thumb({ id, draw, className = '' }: { id: string; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  paint.current = draw;

  useEffect(() => {
    const canvas = ref.current!;
    const render = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const c = canvas.getContext('2d')!;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint.current(c, w, h);
    };
    render();
    const observer = new ResizeObserver(render);
    observer.observe(canvas);
    void loadSprites().then(render);
    return () => observer.disconnect();
  }, [id]);

  return <canvas ref={ref} className={`thumb ${className}`} aria-hidden="true" />;
}
