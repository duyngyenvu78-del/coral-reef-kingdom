import { useEffect } from 'react';
import { initAudio } from '../audio/audio.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { SceneCanvas } from '../render/SceneCanvas.tsx';
import { loadSprites } from '../render/spriteLoader.ts';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const { ready, t } = useI18n();

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    initAudio();
    const fonts = Promise.all(
      [500, 700, 800].map((w) => document.fonts.load(`${w} 20px "Baloo 2 Variable"`, 'Đế Chế Rạn San Hô Coral').catch(() => [])),
    );
    // Không để font/ảnh chậm giữ người chơi ở màn chờ.
    void Promise.all([Promise.race([Promise.all([fonts, loadSprites()]), wait(2500)]), wait(800)]).then(() => {
      if (alive) onDone();
    });
    return () => {
      alive = false;
    };
  }, [ready, onDone]);

  return (
    <main className="screen splash">
      <SceneCanvas mode="splash" />
      {/* Chưa hiện chữ trước khi biết ngôn ngữ của người chơi. */}
      {ready && <h1 className="splash-title">{t('app.title')}</h1>}
      <div className="loader" aria-hidden="true">
        <i />
      </div>
    </main>
  );
}
