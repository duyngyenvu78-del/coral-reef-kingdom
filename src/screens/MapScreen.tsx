import { useEffect, useRef, useState } from 'react';
import { CHAPTERS, chapterOf, levelById, playableStage, stageOrder, stagesOf } from '../game/reefWaves.ts';
import type { Key } from '../i18n/locales/en.ts';
import type { EnemyKind } from '../game/reefTypes.ts';
import { endlessUnlocked } from '../game/rewards.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { SCREEN, useBack } from '../ui/back.ts';
import { FitText } from '../ui/FitText.tsx';
import { BackIcon, GearIcon, LockIcon, MissionIcon, TempleIcon } from '../ui/icons.tsx';
import { BUILDING_BOX, BUILDINGS, paintBuilding, restoredOf } from '../render/kingdom.ts';
import { DailyMissionsModal, ShopModal, SettingsModal } from '../ui/lazy.tsx';
import { missionDot, Wallet } from '../ui/Meta.tsx';
import { contactShadow, ENEMY_PAINTERS } from '../render/reefArt.ts';
import { Thumb } from '../ui/Thumb.tsx';
import { useSave } from '../ui/useSave.ts';

/** Mục cuối của thanh nhảy chương: Vực Thẳm. */
const ABYSS = CHAPTERS.length + 1;
/** Chương không có công trình phục hồi thì đầu thẻ hiện chân dung Boss. */
const portrait = (chapter: number) => {
  const stages = stagesOf(chapter);
  const waves = levelById(stages[stages.length - 1])!.waves;
  return waves[waves.length - 1][0].kind as EnemyKind & keyof typeof ENEMY_PAINTERS;
};

export function MapScreen({ onBack, onPlay, onReplay }: { onBack: () => void; onPlay: (stage: string) => void; onReplay: () => void }) {
  const { t } = useI18n();
  const save = useSave();
  const [modal, setModal] = useState<'settings' | 'shop' | 'missions' | null>(null);
  const restored = restoredOf(save.chapterClearCount, save.stars);
  const built = restored.filter(Boolean).length;
  const current = useRef<HTMLButtonElement>(null);
  const unlocked = stageOrder(save.unlockedStage);
  const abyss = endlessUnlocked(save);
  const latest = save.activeBattle?.stageId ?? (abyss ? 'endless' : playableStage(save.unlockedStage));

  useBack(onBack, SCREEN);

  const home = latest === 'endless' ? ABYSS : chapterOf(latest);
  const voyage = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(home);

  const jump = (n: number, smooth = true) => document.getElementById(`chapter-${n}`)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  /** Chương đang nằm trên cùng khung nhìn, để thanh nhảy chương đi theo khi cuộn. */
  const onScroll = () => {
    const box = voyage.current!.getBoundingClientRect();
    const hit = [...voyage.current!.children].find((el) => el.getBoundingClientRect().bottom > box.top + Math.min(90, box.height / 3));
    if (!hit) return;
    // Hai cột (iPad) hay cuối danh sách: chương đang chọn còn hiện trọn thì giữ nguyên.
    setSeen((n) => {
      const picked = document.getElementById(`chapter-${n}`)!.getBoundingClientRect();
      return picked.top >= box.top - 4 && picked.bottom <= box.bottom + 4 ? n : Number(hit.id.split('-')[1]);
    });
  };
  useEffect(() => {
    jump(home, false);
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
        <button className="btn icon coral" data-nav="missions" aria-label={t('mission.title')} onClick={() => setModal('missions')}>
          <MissionIcon />
          {missionDot(save) && <i className="dot-badge" />}
        </button>
        <button className="btn icon glass" aria-label={t('btn.settings')} onClick={() => setModal('settings')}>
          <GearIcon />
        </button>
      </header>

      <div className="mapbar">
        <Wallet save={save} onAdd={() => setModal('shop')} />
        {/* Công trình Vương Quốc đã phục hồi (chỉ chương 1–5 có công trình), không phải tiến độ chương. */}
        <span className="rebuilt" role="img" aria-label={t('kingdom.restored', { n: built })} title={t('kingdom.restored', { n: built })}>
          <TempleIcon />
          <b>
            {built}/{BUILDINGS.length}
          </b>
        </span>
        <button className="btn icon glass" data-act="here" aria-label={t('map.current')} title={t('map.current')} onClick={() => (setSeen(home), jump(home))}>
          ◎
        </button>
      </div>

      <nav className="jump">
        {[...CHAPTERS, ABYSS].map((n) => (
          <button
            key={n}
            data-chapter={n}
            className={`dot theme-${n === ABYSS ? 'abyss' : n} ${seen === n ? 'on' : ''}`}
            aria-current={seen === n}
            aria-label={n === ABYSS ? t('chapter.endless') : t('chapter.label', { n })}
            onClick={() => (setSeen(n), jump(n))}
          >
            {n === ABYSS ? '∞' : n}
          </button>
        ))}
      </nav>

      <div className="voyage" ref={voyage} onScroll={onScroll}>
        {CHAPTERS.map((chapter) => {
          const stages = stagesOf(chapter);
          const open = stageOrder(stages[0]) <= unlocked;
          const total = stages.reduce((sum, id) => sum + (save.stars[id] ?? 0), 0);
          const building = BUILDINGS[chapter - 1];
          const focus = stages.includes(latest) ? latest : ([...stages].reverse().find((id) => stageOrder(id) <= unlocked) ?? stages[0]);
          return (
            <section key={chapter} id={`chapter-${chapter}`} className={`chapter card theme-${chapter} ${open ? '' : 'soft-locked'}`}>
              <header>
                <span className="medal">{chapter}</span>
                <span className="chapter-name">
                  <small>{t('chapter.label', { n: chapter })}</small>
                  <FitText text={t(`chapter.${chapter}` as Key)} />
                </span>
                {building ? (
                  <span className={`landmark ${restored[chapter - 1] ? 'lit' : ''}`} data-landmark={building}>
                    <Thumb
                      id={building}
                      draw={(c, w, h) => {
                        const box = BUILDING_BOX[building];
                        const k = Math.min(w / (box.w + 16), h / (box.h + 24));
                        c.translate(w / 2, h - 8 * k - 1);
                        c.scale(k, k);
                        // bệ cát và bóng tiếp xúc như ở màn chính
                        c.fillStyle = '#d8cf9e';
                        c.beginPath();
                        c.ellipse(0, 1, box.w * 0.6, box.w * 0.13, 0, 0, Math.PI * 2);
                        c.fill();
                        contactShadow(c, box.w * 0.08, 0, box.w * 0.52, box.w * 0.11, 0.6);
                        paintBuilding(c, building);
                      }}
                    />
                  </span>
                ) : (
                  <span className={`landmark ${save.stars[stages[stages.length - 1]] ? 'lit' : ''}`} data-landmark={portrait(chapter)}>
                    <Thumb
                      id={portrait(chapter)}
                      draw={(c, w, h) => {
                        c.translate(w / 2, h - 3);
                        c.scale(w / 124, w / 124);
                        ENEMY_PAINTERS[portrait(chapter)](c);
                      }}
                    />
                  </span>
                )}
                {open ? (
                  <span className="tally">★ {total}/{stages.length * 3}</span>
                ) : (
                  <span className="lock" title={t('chapter.locked')}>
                    <LockIcon />
                  </span>
                )}
              </header>
              <ol className="route">
                {stages.map((id) => {
                  const playable = stageOrder(id) <= unlocked;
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
              {open && chapter > 5 && (
                <p className="stage-name">
                  <FitText text={`${focus} · ${t(`stage.${focus}.name` as Key)}`} />
                </p>
              )}
              {!open && <p className="hint">{t('map.locked')}</p>}
            </section>
          );
        })}
        <section id={`chapter-${ABYSS}`} className={`chapter card abyss ${abyss ? '' : 'soft-locked'}`}>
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
