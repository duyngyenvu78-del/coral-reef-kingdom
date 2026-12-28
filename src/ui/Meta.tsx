/** Ví tiền có nút "+", chấm báo và các bảng Shop / Nhiệm Vụ dùng chung cho Trang chủ và Bản đồ. */
import { adsLeft } from '../ads/ads.ts';
import { affordableSkins } from '../game/economy.ts';
import { hasClaim, missionsFor } from '../game/missions.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { Save } from '../storage.ts';
import { PearlIcon, ShellIcon } from './icons.tsx';

/** Chỉ sáng khi còn video miễn phí hoặc có skin vừa đủ tiền mà chưa xem. */
export const shopDot = (s: Save) => adsLeft(s, 'shopPearls') > 0 || adsLeft(s, 'shopShells') > 0 || affordableSkins(s).some((id) => !s.seenOffers.includes(id));
export const missionDot = (s: Save) => hasClaim(missionsFor(s));

export function Wallet({ save, onAdd }: { save: Save; onAdd: () => void }) {
  const { t, locale } = useI18n();
  const number = (n: number) => (n >= 10000 ? n.toLocaleString(locale, { notation: 'compact', maximumFractionDigits: 1 }) : n.toLocaleString(locale));
  return (
    <div className="wallet">
      {(['pearls', 'shells'] as const).map((id) => (
        <button key={id} className="pill add" data-wallet={id} title={t(`currency.${id}`)} aria-label={`${t(`currency.${id}`)}: ${save[id]} · ${t('btn.add')}`} onClick={onAdd}>
          {id === 'pearls' ? <PearlIcon /> : <ShellIcon />}
          <b>{number(save[id])}</b>
          <i aria-hidden="true">+</i>
        </button>
      ))}
    </div>
  );
}
