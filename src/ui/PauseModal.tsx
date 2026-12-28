import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { updateSave } from '../storage.ts';
import { FitText } from './FitText.tsx';
import { CloseIcon, FlagIcon, HomeIcon, LaunchIcon, MapIcon, MusicIcon, RestartIcon, SoundIcon } from './icons.tsx';
import { useSave } from './useSave.ts';

interface Props {
  onResume: () => void;
  onRestart: () => void;
  onMap: () => void;
  onHome: () => void;
  onAbandon: () => void;
}

export function PauseModal({ onResume, onRestart, onMap, onHome, onAbandon }: Props) {
  const { t } = useI18n();
  const save = useSave();
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (asking ? setAsking(false) : onResume());
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [asking, onResume]);

  const toggle = (key: 'sound' | 'music', label: string) => (
    <button className={`quick ${save[key] ? 'on' : ''}`} role="switch" aria-checked={save[key]} aria-label={label} data-toggle={key} onClick={() => updateSave({ [key]: !save[key] })}>
      {key === 'sound' ? <SoundIcon on={save.sound} /> : <MusicIcon on={save.music} />}
    </button>
  );

  const small = (act: string, tone: string, icon: React.ReactNode, label: string, run: () => void) => (
    <button className={`btn ${tone} stack tile`} data-act={act} onClick={run}>
      {icon}
      <FitText text={label} />
    </button>
  );

  return (
    <div className="veil">
      <div className="modal card ocean pause" role="dialog" aria-modal="true" aria-label={t('battle.paused')}>
        <header>
          <h2>
            <FitText text={t('battle.paused')} />
          </h2>
          <button className="btn icon coral" data-act="close-pause" aria-label={t('btn.close')} onClick={onResume}>
            <CloseIcon />
          </button>
        </header>
        <div className="modal-body">
          <div className="quick-row">
            {toggle('sound', t('settings.sfx'))}
            {toggle('music', t('settings.music'))}
          </div>
          <button className="btn gold wide primary" data-act="resume" onClick={onResume}>
            <LaunchIcon />
            <FitText text={t('battle.resume')} />
          </button>
          <div className="tiles">
            {small('restart', 'teal', <RestartIcon />, t('battle.restart'), onRestart)}
            {small('map', 'violet', <MapIcon />, t('btn.map'), onMap)}
            {small('home', 'pale', <HomeIcon />, t('btn.home'), onHome)}
          </div>
          {asking ? (
            <div className="confirm">
              <p>{t('battle.abandonAsk')}</p>
              <div>
                <button className="btn pale" data-act="abandon-no" onClick={() => setAsking(false)}>
                  <CloseIcon />
                  {t('settings.cancel')}
                </button>
                <button className="btn coral" data-act="abandon-yes" onClick={onAbandon}>
                  <FlagIcon />
                  {t('battle.abandon')}
                </button>
              </div>
            </div>
          ) : (
            <button className="btn pale quit" data-act="abandon" onClick={() => setAsking(true)}>
              <FlagIcon />
              {t('battle.abandon')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
