/** Cấu hình quảng cáo: đổi tần suất/giới hạn ở đây, không đụng tới adapter. */
export type Placement = 'whale' | 'reroll' | 'double' | 'shopPearls' | 'shopShells' | 'shopSkin';

export const AD_CONFIG = {
  /** Số lượt mỗi ngày; vị trí không khai thì không giới hạn theo ngày (đã giới hạn theo trận). */
  dailyCaps: { shopPearls: 3, shopShells: 2, shopSkin: 3 } as Partial<Record<Placement, number>>,
  rewardedSeconds: 3,
  /** Interstitial chỉ từ màn 1-4 trở đi. */
  interstitialMinStage: 4,
  interstitialCooldownSec: 180,
};
