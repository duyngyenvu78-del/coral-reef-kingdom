import { useEffect, useRef, useState } from 'react';
import { levelById, playableStage } from '../game/reefWaves.ts';
import { endlessUnlocked } from '../game/rewards.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { FitText } from '../ui/FitText.tsx';
import { BackIcon, GearIcon, LockIcon, MissionIcon } from '../ui/icons.tsx';
import { BUILDING_BOX, BUILDINGS, paintBuilding, restoredOf } from '../render/kingdom.ts';
import { DailyMissionsModal } from '../ui/DailyMissionsModal.tsx';
import { missionDot, Wallet } from '../ui/Meta.tsx';
import { ShopModal } from '../ui/ShopModal.tsx';
import { contactShadow } from '../render/reefArt.ts';
import { Thumb } from '../ui/Thumb.tsx';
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
  const [modal, setModal] = useState<'settings' | 'shop' | 'missions' | null>(null);
  const restored = restoredOf(save.chapterClearCount, save.stars);
  const current = useRef<HTMLButtonElement>(null);
  const unlocked = order(save.unlockedStage);
  const abyss = endlessUnlocked(save);
  const latest = save.activeBattle?.stageId ?? (abyss ? 'endless' : playableStage(save.unlockedStage));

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
        <button className="btn icon glass" aria-label={t('btn.settings')} onClick={() => setModal('settings')}>
          <GearIcon />
        </button>
      </header>

      <div className="mapbar">
        <Wallet save={save} onAdd={() => setModal('shop')} />
        <span className="restored" aria-label={t('kingdom.restored', { n: restored.filter(Boolean).length })}>
          {restored.map((on, i) => (
            <i key={i} className={on ? 'on' : ''} />
          ))}
        </span>
        <button className="btn icon coral" data-nav="missions" aria-label={t('mission.title')} onClick={() => setModal('missions')}>
          <MissionIcon />
          {missionDot(save) && <i className="dot-badge" />}
        </button>
      </div>

      <nav className="jump">
        {[...CHAPTERS, 6].map((n) => (
          <button key={n} className={`dot theme-${n}`} aria-label={n === 6 ? t('chapter.endless') : t('chapter.label', { n })} onClick={() => document.getElementById(`chapter-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
            {n === 6 ? '∞' : n}
          </button>
        ))}
      </nav>

      <div className="voyage">
        {CHAPTERS.map((chapter) => {
          const open = order(`${chapter}-1`) <= unlocked && !!levelById(`${chapter}-1`);
          const total = STAGES.reduce((sum, s) => sum + (save.stars[`${chapter}-${s}`] ?? 0), 0);
          return (
            <section key={chapter} id={`chapter-${chapter}`} className={`chapter card theme-${chapter} ${open ? '' : 'soft-locked'}`}>
              <header>
                <span className="medal">{chapter}</span>
                <span className="chapter-name">
                  <small>{t('chapter.label', { n: chapter })}</small>
                  <FitText text={t(`chapter.${chapter}`)} />
                </span>
                <span className={`landmark ${restored[chapter - 1] ? 'lit' : ''}`} data-landmark={BUILDINGS[chapter - 1]}>
                  <Thumb
                    id={BUILDINGS[chapter - 1]}
                    draw={(c, w, h) => {
                      const box = BUILDING_BOX[BUILDINGS[chapter - 1]];
                      const k = Math.min(w / (box.w + 16), h / (box.h + 24));
                      c.translate(w / 2, h - 8 * k - 1);
                      c.scale(k, k);
                      // bệ cát và bóng tiếp xúc như ở màn chính
                      c.fillStyle = '#d8cf9e';
                      c.beginPath();
                      c.ellipse(0, 1, box.w * 0.6, box.w * 0.13, 0, 0, Math.PI * 2);
                      c.fill();
                      contactShadow(c, box.w * 0.08, 0, box.w * 0.52, box.w * 0.11, 0.6);
                      paintBuilding(c, BUILDINGS[chapter - 1]);
                    }}
                  />
                </span>
                {open ? (
                  <span className="tally">★ {total}/15</span>
                ) : (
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
                        data-stage={id}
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
              {!open && <p className="hint">{t('map.locked')}</p>}
            </section>
          );
        })}
        <section id="chapter-6" className={`chapter card abyss ${abyss ? '' : 'soft-locked'}`}>
          <header>
            <span className="medal">∞</span>
            <span className="chapter-name">
              <FitText text={t('chapter.endless')} />
              <small>{abyss ? `♛ ${t('endless.best')}: ${save.bestEndlessWave}` : t('map.endlessHint')}</small>
            </span>
            {abyss ? (
              <button ref={latest === 'endless' ? current : undefined} className={`node crown ${latest === 'endless' ? 'current' : ''}`} data-stage="endless" aria-label={t('chapter.endless')} onClick={() => onPlay('endless')}>
                ♛
              </button>
            ) : (
              <span className="lock">
                <LockIcon />
              </span>
            )}
          </header>
        </section>
      </div>

      {modal === 'settings' && <SettingsModal onClose={() => setModal(null)} onReplay={onReplay} />}
      {modal === 'shop' && <ShopModal onClose={() => setModal(null)} />}
      {modal === 'missions' && <DailyMissionsModal onClose={() => setModal(null)} />}
    </main>
  );
}
