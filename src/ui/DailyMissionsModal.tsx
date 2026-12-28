import { useEffect, useState } from 'react';
import { sfx } from '../audio/audio.ts';
import { CHEST_NEEDS, CHEST_REWARD, GOALS, MISSION_REWARD, chestReady, claim, claimChest, claimable, done, missionsFor, today, type MissionId } from '../game/missions.ts';
import type { ItemId } from '../game/shopCatalog.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { paintItem } from '../render/skins.ts';
import { getSave, updateSave } from '../storage.ts';
import { FitText } from './FitText.tsx';
import { useTapGuard } from './guard.ts';
import { PearlIcon, ShellIcon } from './icons.tsx';
import { Sheet } from './Sheet.tsx';
import { Thumb } from './Thumb.tsx';
import { useSave } from './useSave.ts';

export function DailyMissionsModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const save = useSave();
  const guard = useTapGuard();
  const [item, setItem] = useState<ItemId | null>(null);
  const daily = missionsFor(save);
  const finished = daily.ids.filter((id) => done(daily, id)).length;

  // Sang ngày mới: ghi bộ nhiệm vụ mới để tiến độ bắt đầu từ đó.
  useEffect(() => {
    if (getSave().dailyMissions?.date !== today()) updateSave({ dailyMissions: missionsFor(getSave()) });
  }, []);

  const take = (ids: MissionId[]) =>
    guard(() => {
      const patch = claim(getSave(), ids);
      if (!patch) return;
      updateSave(patch);
      sfx('coin');
    });

  const reward = (pearls: number, shells: number) => (
    <span className="loot-row">
      <span className="price">
        <PearlIcon />
        {pearls}
      </span>
      <span className="price">
        <ShellIcon />
        {shells}
      </span>
    </span>
  );

  return (
    <Sheet kind="missions" title={t('mission.title')} onClose={onClose}>
      <ul className="missions">
        {daily.ids.map((id) => {
          const have = daily.progress[id] ?? 0;
          const claimed = daily.claimed.includes(id);
          return (
            <li key={id} className="mission" data-mission={id}>
              <div>
                <strong>{t(`mission.${id}`, { n: GOALS[id] })}</strong>
                <span className="meter">
                  <i style={{ width: `${Math.min(100, (have / GOALS[id]) * 100)}%` }} />
                </span>
                <small>
                  {Math.min(have, GOALS[id])}/{GOALS[id]}
                  {reward(MISSION_REWARD.pearls, MISSION_REWARD.shells)}
                </small>
              </div>
              <button className={`btn ${claimed ? 'pale' : 'teal'}`} data-act="claim" disabled={claimed || !done(daily, id)} onClick={() => take([id])}>
                <FitText text={t(claimed ? 'mission.claimed' : 'mission.claim')} />
              </button>
            </li>
          );
        })}
      </ul>
      {claimable(daily).length > 1 && (
        <button className="btn teal wide" data-act="claim-all" onClick={() => take(daily.ids)}>
          {t('mission.claimAll')}
        </button>
      )}
      <div className="daily-chest">
        <Thumb id="chest" draw={(c, w, h) => paintItem(c, 'chest', w / 2, h / 2 + 3, h * 0.95)} />
        <div>
          <h3>{t('mission.chest')}</h3>
          <span className="milestones">
            {daily.ids.map((id, i) => (
              <i key={id} className={`${i < finished ? 'on' : ''} ${i === CHEST_NEEDS - 1 ? 'goal' : ''}`} />
            ))}
          </span>
          <small>
            {Math.min(finished, CHEST_NEEDS)}/{CHEST_NEEDS}
            {reward(CHEST_REWARD.pearls, CHEST_REWARD.shells)}
          </small>
          {item && <p className="notice">+1 {t(`item.${item}.name`)}</p>}
          <button
            className={`btn wide ${daily.chest ? 'pale' : 'gold'}`}
            data-act="daily-chest"
            disabled={!chestReady(daily)}
            onClick={() =>
              guard(() => {
                const opened = claimChest(getSave());
                if (!opened) return;
                updateSave(opened.patch);
                setItem(opened.item);
                sfx('milestone');
              })
            }
          >
            <FitText text={t(daily.chest ? 'mission.claimed' : 'mission.claim')} />
          </button>
        </div>
      </div>
    </Sheet>
  );
}
