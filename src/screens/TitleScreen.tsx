import { useRef, useState } from 'react';
import { chapterOf, playableStage } from '../game/reefWaves.ts';
import { endlessUnlocked } from '../game/rewards.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { SceneCanvas } from '../render/SceneCanvas.tsx';
import { hasProgress, updateSave } from '../storage.ts';
import { FitText } from '../ui/FitText.tsx';
import { GearIcon, GlobeIcon, HelpIcon, MapIcon, MissionIcon, ShopIcon, SoundIcon, SquadIcon } from '../ui/icons.tsx';
import { ArmyModal } from '../ui/ArmyModal.tsx';
import { DailyMissionsModal } from '../ui/DailyMissionsModal.tsx';
import { InfoModal, type Info } from '../ui/InfoModal.tsx';
import { missionDot, shopDot, Wallet } from '../ui/Meta.tsx';
import { ShopModal } from '../ui/ShopModal.tsx';
import { SettingsModal } from '../ui/SettingsModal.tsx';
import { useSave } from '../ui/useSave.ts';

export const VERSION = 'v0.1';

export function TitleScreen({ onPlay, onMap, onReplay }: { onPlay: (stage: string) => void; onMap: () => void; onReplay: () => void }) {
  const { t } = useI18n();
  const save = useSave();
  const stage = useRef<HTMLDivElement>(null);
  const [modal, setModal] = useState<Info | 'settings' | 'army' | 'shop' | 'missions' | null>(null);
  const audible = save.sound || save.music;
  // Trận đang dở được ưu tiên: nối lại đúng màn và đúng đợt sóng.
  const active = save.activeBattle;
  const current = active?.stageId ?? (endlessUnlocked(save) ? 'endless' : playableStage(save.unlockedStage));
  const chapter = chapterOf(current);
  const close = () => setModal(null);

  return (
    <main className="screen title">
      <SceneCanvas mode="title" stage={stage} />
      <header className="topbar">
        <Wallet save={save} onAdd={() => setModal('shop')} />
        <nav className="tools">
          <button className="btn icon glass" aria-label={t('btn.sound')} aria-pressed={audible} onClick={() => updateSave({ sound: !audible, music: !audible })}>
            <SoundIcon on={audible} />
          </button>
          <button className="btn icon glass" aria-label={t('btn.language')} onClick={() => setModal('language')}>
            <GlobeIcon />
          </button>
          <button className="btn icon glass" aria-label={t('btn.help')} onClick={() => setModal('help')}>
            <HelpIcon />
          </button>
          <button className="btn icon glass" aria-label={t('btn.settings')} onClick={() => setModal('settings')}>
            <GearIcon />
          </button>
        </nav>
      </header>

      <div className="logo-block">
        <h1 className="logo" aria-label={t('app.title')}>
          <FitText text={t('app.titleTop')} className="logo-top" />
          <FitText text={t('app.titleMain')} className="logo-main" />
        </h1>
        <p className="subtitle">
          <FitText text={t('app.subtitle')} />
        </p>
      </div>

      <div className="stage" ref={stage} />

      <div className="actions">
        <button className="btn play" onClick={() => onPlay(current)}>
          <FitText text={t(active || hasProgress(save) ? 'title.continue' : 'title.play')} className="play-main" />
          <FitText
            text={[
              current === 'endless' ? t('endless.short') : `${t(`chapter.${chapter}.short` as 'chapter.1.short')} · ${current}`,
              ...(active ? [t('battle.waveN', { n: active.waveIndex + 1 })] : []),
            ].join(' · ')}
            className="play-sub"
          />
        </button>
        <div className="subrow">
          <button className="btn teal nav" onClick={onMap}>
            <MapIcon />
            <FitText text={t('title.map')} />
          </button>
          <button className="btn violet nav" onClick={() => setModal('army')}>
            <SquadIcon />
            <FitText text={t('title.army')} />
          </button>
          <button className="btn gold nav" data-nav="shop" onClick={() => setModal('shop')}>
            <ShopIcon />
            <FitText text={t('title.shop')} />
            {shopDot(save) && <i className="dot-badge" />}
          </button>
          <button className="btn coral nav" data-nav="missions" aria-label={t('mission.title')} onClick={() => setModal('missions')}>
            <MissionIcon />
            <FitText text={t('mission.short')} />
            {missionDot(save) && <i className="dot-badge" />}
          </button>
        </div>
        <span className="version">{VERSION}</span>
      </div>

      {modal === 'settings' && <SettingsModal onClose={close} onReplay={onReplay} />}
      {(modal === 'language' || modal === 'help') && <InfoModal kind={modal} onClose={close} />}
      {modal === 'army' && <ArmyModal onClose={close} />}
      {modal === 'shop' && <ShopModal onClose={close} />}
      {modal === 'missions' && <DailyMissionsModal onClose={close} />}
    </main>
  );
}
