import { useEffect, useRef, type RefObject } from 'react';
import { createOceanScene, type SceneMode } from './oceanScene.ts';

/** `stage` là phần tử DOM đánh dấu vùng trống để cảnh đặt cổng/bàn cờ vào. */
export function SceneCanvas({ mode, stage }: { mode: SceneMode; stage?: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const scene = createOceanScene(canvas, mode, () => {
      const el = stage?.current;
      if (!el) return null;
      // offset* không đổi theo transform; offsetParent của vùng stage là .screen.
      return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
    });
    const observer = new ResizeObserver(() => scene.refresh());
    observer.observe(canvas);
    if (stage?.current) observer.observe(stage.current);
    return () => {
      observer.disconnect();
      scene.destroy();
    };
  }, [mode, stage]);

  return <canvas ref={ref} className="scene" aria-hidden="true" />;
}
