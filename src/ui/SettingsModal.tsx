import { useState } from 'react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { resetSave, updateSave } from '../storage.ts';
import { LanguageList } from './LanguageList.tsx';
import { Modal } from './Modal.tsx';
import { useSave } from './useSave.ts';

/** URL tuyệt đối: trong app Android liên kết này mở bằng trình duyệt ngoài. */
const PRIVACY_URL = 'https://coral-reef-kingdom.vercel.app/privacy.html';

export function SettingsModal({ onClose, onReplay }: { onClose: () => void; onReplay: () => void }) {
  const { t, chooseAuto } = useI18n();
  const save = useSave();
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<'settings.resetDone' | null>(null);

  const toggle = (key: 'sound' | 'music', label: string) => (
    <div className="row">
      <span>{label}</span>
      <button className={`switch ${save[key] ? 'on' : ''}`} role="switch" aria-checked={save[key]} aria-label={label} onClick={() => updateSave({ [key]: !save[key] })}>
        <i />
        <b>{t(save[key] ? 'settings.on' : 'settings.off')}</b>
      </button>
    </div>
  );

  return (
    <Modal title={t('settings.title')} onClose={onClose}>
      {toggle('sound', t('settings.sfx'))}
      {toggle('music', t('settings.music'))}
      <h3>{t('settings.language')}</h3>
      <LanguageList />
      <button className="btn pale wide" onClick={onReplay}>
        {t('settings.replay')}
      </button>
      {confirming ? (
        <div className="confirm">
          <p>{t('settings.resetAsk')}</p>
          <div>
            <button className="btn pale" onClick={() => setConfirming(false)}>
              {t('settings.cancel')}
            </button>
            <button
              className="btn coral"
              onClick={() => {
                resetSave();
                chooseAuto();
                setConfirming(false);
                setNotice('settings.resetDone');
              }}
            >
              {t('settings.resetConfirm')}
            </button>
          </div>
        </div>
      ) : (
        <button
          className="btn coral wide"
          onClick={() => {
            setConfirming(true);
            setNotice(null);
          }}
        >
          {t('settings.reset')}
        </button>
      )}
      <a className="privacy-link" href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">
        {t('settings.privacy')}
      </a>
      {notice && (
        <p className="notice" role="status">
          {t(notice)}
        </p>
      )}
    </Modal>
  );
}
