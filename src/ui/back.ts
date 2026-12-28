/**
 * Một chỗ xử lý "quay lại": nút Back phần cứng Android và phím Esc.
 * Lớp phủ (bảng, hộp hỏi) luôn được ưu tiên hơn màn hình bên dưới; cùng mức thì cái mở sau thắng.
 */
import { useEffect, useRef } from 'react';

interface Entry {
  run: { current: () => void };
  level: number;
}

const stack: Entry[] = [];
export const SCREEN = 0;
export const OVERLAY = 1;

/** false = không còn gì để đóng (đang ở màn chính). */
export function goBack() {
  let top: Entry | undefined;
  for (const entry of stack) if (!top || entry.level >= top.level) top = entry;
  top?.run.current();
  return !!top;
}

export function useBack(handler: () => void, level = OVERLAY, enabled = true) {
  const run = useRef(handler);
  run.current = handler;
  useEffect(() => {
    if (!enabled) return;
    const entry = { run, level };
    stack.push(entry);
    return () => void stack.splice(stack.indexOf(entry), 1);
  }, [level, enabled]);
}

/** Gắn một lần khi mở app. Chỉ trong app Android mới tải @capacitor/app. */
export function listenBack() {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.repeat) goBack();
  });
  const native = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (!native?.isNativePlatform?.()) return;
  void import('@capacitor/app').then(({ App }) =>
    App.addListener('backButton', () => {
      // Màn chính: thu nhỏ app (tiến trình vẫn còn) thay vì tắt hẳn.
      if (!goBack()) void App.minimizeApp();
    }),
  );
}
