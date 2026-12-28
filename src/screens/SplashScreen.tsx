import { useEffect, useRef, useState } from 'react';
import { initAudio } from '../audio/audio.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { reducedMotion } from '../render/reefArt.ts';
import { SceneCanvas } from '../render/SceneCanvas.tsx';
import { loadSprites } from '../render/spriteLoader.ts';
import { FitText } from '../ui/FitText.tsx';
import { VERSION } from './TitleScreen.tsx';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const { ready, t } = useI18n();
  const stage = useRef<HTMLDivElement>(null);
  /** Mốc đã đạt thật: ngôn ngữ, font, ảnh. Số hiển thị chỉ đuổi theo mốc, không giữ người chơi lại. */
  const [goal, setGoal] = useState(35);
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);
  const percent = done ? 100 : Math.round(shown);

  useEffect(() => {
    if (reducedMotion()) return void setShown(goal);
    let raf = requestAnimationFrame(function step() {
      setShown((v) => (goal - v < 0.5 ? goal : v + (goal - v) * 0.1));
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [goal]);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    initAudio();
    setGoal(60);
    const reach = () => alive && setGoal((g) => g + 18);
    const fonts = Promise.all(
      [500, 700, 800].map((w) => document.fonts.load(`${w} 20px "Baloo 2 Variable"`, 'Đế Chế Rạn San Hô Coral').catch(() => [])),
    ).then(reach);
    // Không để font/ảnh chậm giữ người chơi ở màn chờ.
    void Promise.all([Promise.race([Promise.all([fonts, loadSprites().then(reach)]), wait(2500)]), wait(800)]).then(() => {
      if (!alive) return;
      setDone(true);
      onDone();
    });
    return () => {
      alive = false;
    };
  }, [ready, onDone]);

  return (
    <main className={`screen splash ${ready ? 'ready' : ''}`}>
      <SceneCanvas mode="splash" stage={stage} />
      {/* Chữ giữ chỗ nhưng ẩn cho tới khi biết ngôn ngữ của người chơi. */}
      <div className="splash-head">
        <h1 className="logo" aria-label={t('app.title')}>
          <FitText text={t('app.titleTop')} className="logo-top" />
          <FitText text={t('app.titleMain')} className="logo-main" />
        </h1>
        <p className="tagline">{t('splash.tagline')}</p>
      </div>
      <div className="stage" ref={stage} />
      <div className="splash-foot">
        <div className="loader" role="progressbar" aria-label={t('splash.loading')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <i style={{ width: `${percent}%` }} />
          <b>{percent}%</b>
        </div>
        <p className="load-status">{t(done ? 'splash.ready' : 'splash.loading')}</p>
        <p className="version">{VERSION} · Coral Reef Studio</p>
      </div>
    </main>
  );
}
