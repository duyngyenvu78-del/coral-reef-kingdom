/**
 * Rewarded-First. Game chỉ gọi rewarded() / maybeInterstitial(); SDK thật (AdMob qua Capacitor)
 * sau này chỉ cần cài đặt AdAdapter và gọi setAdAdapter().
 */
import type { BattleHooks } from '../game/hooks.ts';
import { today } from '../game/missions.ts';
import { getSave, updateSave, type Save } from '../storage.ts';
import { AD_CONFIG, HIDE_MOCK_MONETIZATION, type Placement } from './adConfig.ts';

export interface AdAdapter {
  /** true khi người chơi xem đủ để nhận thưởng. */
  showRewarded(placement: Placement): Promise<boolean>;
  showInterstitial(): Promise<void>;
}

export interface AdRequest {
  id: number;
  placement: Placement;
  finish: (rewarded: boolean) => void;
}

/** Bản web: AdOverlay đăng ký ở đây để vẽ video mô phỏng. */
let request: AdRequest | null = null;
let requests = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
export const getAdRequest = () => request;
export const subscribeAds = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const WebMockAdAdapter: AdAdapter = {
  showRewarded: (placement) =>
    new Promise((resolve) => {
      request = {
        id: ++requests,
        placement,
        finish: (rewarded) => {
          if (!request) return;
          request = null;
          emit();
          resolve(rewarded);
        },
      };
      emit();
    }),
  // Bản web preview không chèn quảng cáo ép, chỉ ghi log để kiểm tra tần suất.
  showInterstitial: async () => console.debug('[ads] interstitial'),
};

let adapter: AdAdapter = WebMockAdAdapter;
export const setAdAdapter = (next: AdAdapter) => void (adapter = next);

const watched = (save: Save, placement: Placement) => (save.adDailyCounts.date === today() ? (save.adDailyCounts.counts[placement] ?? 0) : 0);

/** Số lượt còn lại hôm nay (Infinity nếu không giới hạn). */
export const adsLeft = (save: Save, placement: Placement) => {
  if (HIDE_MOCK_MONETIZATION) return 0;
  const cap = AD_CONFIG.dailyCaps[placement];
  return cap === undefined ? Infinity : Math.max(0, cap - watched(save, placement));
};

let busy = false;

/** Xem video nhận thưởng. false = huỷ, hết lượt, hoặc đang có video khác (chống bấm đúp). */
export async function rewarded(placement: Placement): Promise<boolean> {
  if (busy || adsLeft(getSave(), placement) <= 0) return false;
  busy = true;
  try {
    const ok = await adapter.showRewarded(placement);
    if (ok) {
      const save = getSave();
      const counts = save.adDailyCounts.date === today() ? save.adDailyCounts.counts : {};
      updateSave({ adDailyCounts: { date: today(), counts: { ...counts, [placement]: (counts[placement] ?? 0) + 1 } } });
    }
    return ok;
  } catch {
    return false;
  } finally {
    busy = false;
  }
}

/** Tính từ lúc mở app để không chen quảng cáo ngay màn đầu của phiên. */
let lastInterstitial = Date.now();

export function interstitialDue(save: Save, stage: string, now = Date.now(), last = lastInterstitial) {
  const [chapter, index] = stage.split('-').map(Number);
  const late = stage === 'endless' || chapter > 1 || index >= AD_CONFIG.interstitialMinStage;
  return !save.noAds && save.ftueDone && late && now - last >= AD_CONFIG.interstitialCooldownSec * 1000;
}

/** Gọi sau khi trận đã kết thúc và người chơi rời bảng kết quả; không bao giờ giữa trận. */
export async function maybeInterstitial(stage: string) {
  if (busy || !interstitialDue(getSave(), stage)) return;
  lastInterstitial = Date.now();
  await adapter.showInterstitial().catch(() => {});
}

export const adHooks: BattleHooks = {
  offerRevive: () => rewarded('whale'),
  offerReroll: () => rewarded('reroll'),
  offerDoubleReward: () => rewarded('double'),
};
