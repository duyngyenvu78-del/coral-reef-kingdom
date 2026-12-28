/** Chỗ cắm cho Prompt 4. Chưa truyền hook nào thì không hiện nút nào. */
import type { Battle } from './reefTypes.ts';

export interface BattleHooks {
  /** Thua trận: trả về true nếu người chơi được cứu (rồi gọi revive). */
  offerRevive?: (battle: Battle) => Promise<boolean>;
  /** Đổi 3 thẻ Chúc Phúc (rồi gọi rerollBlessings). */
  offerReroll?: (battle: Battle) => Promise<boolean>;
  /** Nhân đôi phần thưởng cuối màn. */
  offerDoubleReward?: () => Promise<boolean>;
}
