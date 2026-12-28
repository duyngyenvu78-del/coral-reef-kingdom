import { useCallback, useRef, useState } from 'react';
import { sfx } from './audio/audio.ts';
import { BattlePreview } from './screens/BattlePreview.tsx';
import { MapScreen } from './screens/MapScreen.tsx';
import { SplashScreen } from './screens/SplashScreen.tsx';
import { TitleScreen } from './screens/TitleScreen.tsx';

type Screen = { name: 'splash' | 'title' | 'map' } | { name: 'battle'; stage: string };

/** Chuyển cảnh bọt nước 0.35s; đổi màn ở giữa hiệu ứng. */
const WIPE_MS = 350;
const BUBBLES = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37) % 104 - 4}%`,
  width: `${14 + ((i * 53) % 70)}px`,
  animationDelay: `${(i % 6) * 14}ms`,
}));

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'splash' });
  const [wiping, setWiping] = useState(false);
  const busy = useRef(false);

  const go = useCallback((next: Screen) => {
    if (busy.current) return;
    busy.current = true;
    setWiping(true);
    sfx('bubble');
    setTimeout(() => setScreen(next), WIPE_MS / 2);
    setTimeout(() => {
      setWiping(false);
      busy.current = false;
    }, WIPE_MS);
  }, []);

  const toTitle = useCallback(() => go({ name: 'title' }), [go]);
  const toMap = () => go({ name: 'map' });
  const play = (stage: string) => go({ name: 'battle', stage });

  return (
    <div className="backdrop">
      <div className="frame">
        {screen.name === 'splash' && <SplashScreen onDone={toTitle} />}
        {screen.name === 'title' && <TitleScreen onPlay={play} onMap={toMap} />}
        {screen.name === 'map' && <MapScreen onBack={toTitle} onPlay={play} />}
        {screen.name === 'battle' && <BattlePreview stage={screen.stage} onHome={toTitle} onMap={toMap} />}
        {wiping && (
          <div className="wipe" aria-hidden="true">
            {BUBBLES.map((style, i) => (
              <i key={i} style={style} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
