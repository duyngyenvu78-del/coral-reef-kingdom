import { useEffect, useRef, useState } from 'react';
import { levelById, playableStage } from '../game/reefWaves.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { FitText } from '../ui/FitText.tsx';
import { BackIcon, GearIcon, LockIcon } from '../ui/icons.tsx';
import { SettingsModal } from '../ui/SettingsModal.tsx';
import { useSave } from '../ui/useSave.ts';

const CHAPTERS = [1, 2, 3, 4, 5] as const;
const STAGES = [1, 2, 3, 4, 5] as const;

const order = (stage: string) => {
  const [c, s] = stage.split('-').map(Number);
  return c * 10 + s;
};

export function MapScreen({ onBack, onPlay, onReplay }: { onBack: () => void; onPlay: (stage: string) => void; onReplay: () => void }) {
  const { t } = useI18n();
  const save = useSave();
  const [settings, setSettings] = useState(false);
  const current = useRef<HTMLButtonElement>(null);
  const unlocked = order(save.unlockedStage);
  const latest = playableStage(save.unlockedStage);

  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <main className="screen map">
      <header className="topbar">
        <button className="btn icon glass" aria-label={t('btn.back')} onClick={onBack}>
          <BackIcon />
        </button>
        <h1 className="screen-title">
          <FitText text={t('map.title')} />
        </h1>
        <button className="btn icon glass" aria-label={t('btn.settings')} onClick={() => setSettings(true)}>
          <GearIcon />
        </button>
      </header>

      <div className="voyage">
        {CHAPTERS.map((chapter) => {
          const reached = order(`${chapter}-1`) <= unlocked;
          const open = reached && !!levelById(`${chapter}-1`);
          return (
            <section key={chapter} className={`chapter card theme-${chapter} ${open ? '' : 'soft-locked'}`}>
              <header>
                <span className="medal">{chapter}</span>
                <span className="chapter-name">
                  <small>{t('chapter.label', { n: chapter })}</small>
                  <FitText text={t(`chapter.${chapter}`)} />
                </span>
                {!open && (
                  <span className="lock" title={t('chapter.locked')}>
                    <LockIcon />
                  </span>
                )}
              </header>
              <ol className="route">
                {STAGES.map((s) => {
                  const id = `${chapter}-${s}`;
                  const playable = order(id) <= unlocked && !!levelById(id);
                  const stars = save.stars[id] ?? 0;
                  return (
                    <li key={id}>
                      <button
                        ref={id === latest ? current : undefined}
                        className={`node ${playable ? '' : 'locked'} ${id === latest ? 'current' : ''}`}
                        disabled={!playable}
                        aria-label={`${t('map.stage', { s: id })}${playable ? '' : ` · ${t('chapter.locked')}`}`}
                        onClick={() => onPlay(id)}
                      >
                        {id}
                      </button>
                      <span className="stars" aria-hidden="true">
                        {stars > 0 ? '★'.repeat(stars) : ''}
                      </span>
                    </li>
                  );
                })}
              </ol>
              {!open && <p className="hint">{t(reached ? 'soon.badge' : 'map.locked')}</p>}
            </section>
          );
        })}
        <section className="chapter card abyss soft-locked">
          <header>
            <span className="medal">∞</span>
            <span className="chapter-name">
              <FitText text={t('chapter.endless')} />
              <small>{t('map.endlessHint')}</small>
            </span>
            <span className="lock">
              <LockIcon />
            </span>
          </header>
        </section>
      </div>

      {settings && <SettingsModal onClose={() => setSettings(false)} onReplay={onReplay} />}
    </main>
  );
}
