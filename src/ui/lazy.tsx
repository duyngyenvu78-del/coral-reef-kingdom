/** Các bảng nặng chỉ tải khi cần: khung đầu (Splash, Title) nhẹ hơn. */
import { lazy, Suspense, useEffect, type ComponentProps, type ComponentType } from 'react';

const loaders = {
  shop: () => import('./ShopModal.tsx').then((m) => m.ShopModal),
  army: () => import('./ArmyModal.tsx').then((m) => m.ArmyModal),
  missions: () => import('./DailyMissionsModal.tsx').then((m) => m.DailyMissionsModal),
  settings: () => import('./SettingsModal.tsx').then((m) => m.SettingsModal),
};

/** Tải sẵn lúc máy rảnh để lần bấm đầu tiên mở ngay. */
export function preloadModals() {
  const run = () => Object.values(loaders).forEach((load) => void load().catch(() => {}));
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1200);
}

/** Tải chunk lỗi (mất mạng) thì tự đóng thay vì làm sập cả app. */
function Unavailable({ onClose }: { onClose: () => void }) {
  useEffect(onClose, [onClose]);
  return null;
}

function deferred<P extends { onClose: () => void }>(load: () => Promise<ComponentType<P>>) {
  const Inner = lazy(() => load().then((c) => ({ default: c }), () => ({ default: Unavailable as unknown as ComponentType<P> })));
  const Component = Inner as unknown as ComponentType<P>;
  return (props: P) => (
    // Chỉ phủ tối trong lúc chờ: không chớp trắng.
    <Suspense fallback={<div className="veil" />}>
      <Component {...props} />
    </Suspense>
  );
}

export const ShopModal = deferred<ComponentProps<typeof import('./ShopModal.tsx').ShopModal>>(loaders.shop);
export const ArmyModal = deferred<ComponentProps<typeof import('./ArmyModal.tsx').ArmyModal>>(loaders.army);
export const DailyMissionsModal = deferred<ComponentProps<typeof import('./DailyMissionsModal.tsx').DailyMissionsModal>>(loaders.missions);
export const SettingsModal = deferred<ComponentProps<typeof import('./SettingsModal.tsx').SettingsModal>>(loaders.settings);
