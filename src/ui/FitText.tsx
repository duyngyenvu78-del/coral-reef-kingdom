import { useLayoutEffect, useRef } from 'react';

/** Một dòng duy nhất: tự thu cỡ chữ cho vừa khung, không bao giờ rớt chữ. */
export function FitText({ text, className = '' }: { text: string; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const outer = box.current!;
    const el = inner.current!;
    const fit = () => {
      el.style.fontSize = '';
      const room = outer.clientWidth;
      const need = el.offsetWidth;
      if (room && need > room) el.style.fontSize = `${Math.floor((room / need) * 98) / 100}em`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    void document.fonts.ready.then(fit);
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [text]);

  return (
    <span ref={box} className={`fit ${className}`}>
      <span ref={inner} data-text={text}>
        {text}
      </span>
    </span>
  );
}
