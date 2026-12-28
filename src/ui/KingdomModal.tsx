import { useI18n } from '../i18n/I18nProvider.tsx';
import type { Key } from '../i18n/locales/en.ts';
import { BUILDINGS } from '../render/kingdom.ts';
import { BuildingThumb } from './BuildingThumb.tsx';
import { Modal } from './Modal.tsx';

/** Xem nhanh 10 công trình Vương Quốc: mỗi chương thắng phục hồi một công trình. */
export function KingdomModal({ restored, onClose }: { restored: boolean[]; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Modal title={t('kingdom.title')} onClose={onClose}>
      <p className="kingdom-explain">{t('kingdom.explain')}</p>
      <ul className="monuments">
        {BUILDINGS.map((id, i) => (
          <li key={id} className={restored[i] ? 'lit' : ''} data-monument={id}>
            <BuildingThumb id={id} lit={restored[i]} />
            <span>
              <small>
                {t('chapter.label', { n: i + 1 })} {restored[i] ? '✓' : ''}
              </small>
              <b>{t(`building.${id}` as Key)}</b>
              <em>{t(`building.${id}.desc` as Key)}</em>
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
