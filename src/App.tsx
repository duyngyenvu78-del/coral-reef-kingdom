import { useCallback, useRef, useState } from 'react';
import { sfx } from './audio/audio.ts';
import { BattleScreen } from './screens/BattleScreen.tsx';
import { MapScreen } from './screens/MapScreen.tsx';
import { SplashScreen } from './screens/SplashScreen.tsx';
import { TitleScreen } from './screens/TitleScreen.tsx';
import { updateSave } from './storage.ts';

type Screen = { name: 'splash' | 'title' | 'map' } | { name: 'battle'; stage: string; run: number };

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
  const runs = useRef(0);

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
  // `run` đổi mỗi lần để Thử lại dựng trận mới.
  const play = (stage: string) => go({ name: 'battle', stage, run: ++runs.current });
  const replay = () => {
    updateSave({ ftueDone: false });
    play('1-1');
  };

  return (
    <div className="backdrop">
      <div className="frame">
        {screen.name === 'splash' && <SplashScreen onDone={toTitle} />}
        {screen.name === 'title' && <TitleScreen onPlay={play} onMap={toMap} onReplay={replay} />}
        {screen.name === 'map' && <MapScreen onBack={toTitle} onPlay={play} onReplay={replay} />}
        {screen.name === 'battle' && <BattleScreen key={screen.run} stage={screen.stage} onPlay={play} onMap={toMap} />}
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
