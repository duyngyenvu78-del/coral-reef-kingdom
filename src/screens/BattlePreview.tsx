import { useRef } from 'react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { UNIT_IDS } from '../render/reefArt.ts';
import { SceneCanvas } from '../render/SceneCanvas.tsx';
import { FitText } from '../ui/FitText.tsx';
import { BackIcon, MapIcon } from '../ui/icons.tsx';

export function BattlePreview({ stage, onHome, onMap }: { stage: string; onHome: () => void; onMap: () => void }) {
  const { t } = useI18n();
  const area = useRef<HTMLDivElement>(null);
  const chapter = stage.split('-')[0] as '1';

  return (
    <main className="screen battle">
      <SceneCanvas mode="battle" stage={area} />
      <header className="topbar">
        <button className="btn icon glass" aria-label={t('btn.home')} onClick={onHome}>
          <BackIcon />
        </button>
        <h1 className="screen-title">
          <FitText text={t('battle.stage', { chapter: t(`chapter.${chapter}`), s: stage })} />
        </h1>
        <span className="spacer" />
      </header>
      <p className="ready-chip">
        <FitText text={t('battle.ready')} />
      </p>
      <div className="stage" ref={area} />
      <ul className="roster">
        {UNIT_IDS.map((id) => (
          <li key={id} className={`card ${id}`}>
            {t(`unit.${id}`)}
          </li>
        ))}
      </ul>
      <div className="subrow two">
        <button className="btn gold" onClick={onHome}>
          <BackIcon />
          <FitText text={t('btn.home')} />
        </button>
        <button className="btn teal" onClick={onMap}>
          <MapIcon />
          <FitText text={t('btn.map')} />
        </button>
      </div>
    </main>
  );
}
