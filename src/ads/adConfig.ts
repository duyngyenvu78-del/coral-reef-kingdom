/** Cấu hình quảng cáo: đổi tần suất/giới hạn ở đây, không đụng tới adapter. */
export type Placement = 'whale' | 'reroll' | 'double' | 'shopPearls' | 'shopShells' | 'shopSkin';

/**
 * Bản store chưa gắn SDK quảng cáo / thanh toán thật: ẩn mọi nút quảng cáo giả và mở ProMax miễn phí.
 * Đặt trong .env.android; bản web để trống.
 */
export const HIDE_MOCK_MONETIZATION = typeof import.meta.env !== 'undefined' && import.meta.env.VITE_HIDE_MOCK_MONETIZATION === 'true';

export const AD_CONFIG = {
  /** Số lượt mỗi ngày; vị trí không khai thì không giới hạn theo ngày (đã giới hạn theo trận). */
  dailyCaps: { shopPearls: 3, shopShells: 2, shopSkin: 3 } as Partial<Record<Placement, number>>,
  rewardedSeconds: 3,
  /** Interstitial chỉ từ màn 1-4 trở đi. */
  interstitialMinStage: 4,
  interstitialCooldownSec: 180,
};
