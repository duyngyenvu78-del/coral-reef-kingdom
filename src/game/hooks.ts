/** Điểm nối giữa trận đấu và quảng cáo tự nguyện. Trả về true khi người chơi đã xem hết video. */
export interface BattleHooks {
  /** Thua trận: Cá Voi Xanh cứu nguy (rồi gọi whaleRescue). */
  offerRevive: () => Promise<boolean>;
  /** Đổi 3 thẻ Chúc Phúc (rồi gọi rerollBlessings). */
  offerReroll: () => Promise<boolean>;
  /** Nhân đôi phần thưởng cuối màn. */
  offerDoubleReward: () => Promise<boolean>;
}
