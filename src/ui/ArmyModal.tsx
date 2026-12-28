import { useState } from 'react';
import { sfx } from '../audio/audio.ts';
import { levelOf, upgrade } from '../game/economy.ts';
import { UNIT_KINDS, UNIT_SPECS, TIER_POWER } from '../game/reefUnits.ts';
import type { Tier } from '../game/reefTypes.ts';
import { upgradeCost, upgradeFactor } from '../game/shopCatalog.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { unitCard } from '../render/skins.ts';
import { getSave, updateSave } from '../storage.ts';
import { FitText } from './FitText.tsx';
import { useTapGuard } from './guard.ts';
import { PearlIcon, ShellIcon, TagIcon } from './icons.tsx';
import { Sheet } from './Sheet.tsx';
import { Thumb } from './Thumb.tsx';
import { useSave } from './useSave.ts';

const TIERS: Tier[] = [1, 2, 3, 4, 5];
const ROLE = { turtle: 'tide', lobster: 'hammer', octopus: 'frost', seahorse: 'light' } as const;

export function ArmyModal({ onClose }: { onClose: () => void }) {
  const { t, locale } = useI18n();
  const save = useSave();
  const guard = useTapGuard();
  const [tier, setTier] = useState<Tier>(1);
  const [burst, setBurst] = useState<{ kind: string; key: number } | null>(null);
  const number = (n: number) => Math.round(n).toLocaleString(locale);

  return (
    <Sheet
      kind="army"
      title={t('army.title')}
      onClose={onClose}
      tabs={
        <div className="tiers" role="radiogroup" aria-label={t('army.tier')}>
          {TIERS.map((n) => (
            <button key={n} role="radio" aria-checked={tier === n} data-tier={n} className={`tier t${n} ${tier === n ? 'on' : ''}`} onClick={() => setTier(n)}>
              C{n}
            </button>
          ))}
        </div>
      }
    >
      <div className="squad">
        {UNIT_KINDS.map((kind) => {
          const level = levelOf(save, kind);
          const cost = upgradeCost(level);
          const power = TIER_POWER[tier] * upgradeFactor(level);
          return (
            <article key={kind} className="good hero" data-unit={kind}>
              <Thumb
                id={`${kind}${tier}${save.equippedUnitSkin}`}
                className="tall"
                draw={(c, w, h) => unitCard(c, w / 2, h - Math.min(w, h) * 0.19, Math.min(w, h) * 0.84, kind, tier, save.equippedUnitSkin)}
              />
              {burst?.kind === kind && (
                <span className="burst" key={burst.key} aria-hidden="true">
                  {Array.from({ length: 12 }, (_, i) => (
                    <i key={i} style={{ '--a': `${i * 30}deg` } as React.CSSProperties} />
                  ))}
                </span>
              )}
              <h3>
                <FitText text={t(`unit.${kind}`)} />
              </h3>
              <p className="role">
                <span>
                  <TagIcon tag={ROLE[kind]} />
                  {t(`army.${kind}`)}
                </span>
              </p>
              <dl className="stats">
                <div>
                  <dt>{t('army.hp')}</dt>
                  <dd data-stat="hp">{number(UNIT_SPECS[kind].hp * power)}</dd>
                </div>
                <div>
                  <dt>{t('army.atk')}</dt>
                  <dd data-stat="atk">{number(UNIT_SPECS[kind].damage * power)}</dd>
                </div>
              </dl>
              <span className="level">
                <b>{t('army.level', { n: level })}</b>
                <span className="meter">
                  <i style={{ width: `${level * 10}%` }} />
                </span>
              </span>
              <button
                className="btn gold wide stack"
                data-act="upgrade"
                disabled={!cost}
                onClick={() =>
                  guard(() => {
                    const patch = upgrade(getSave(), kind);
                    if (!patch) return sfx('deny');
                    updateSave(patch);
                    sfx('charged');
                    sfx('bubble');
                    setBurst({ kind, key: performance.now() });
                  })
                }
              >
                <FitText text={t(cost ? 'army.upgrade' : 'army.max')} />
                {cost && (
                  <span className="costs">
                    <span className={`price ${save.pearls < cost.pearls ? 'short' : ''}`}>
                      <PearlIcon />
                      {cost.pearls}
                    </span>
                    <span className={`price ${save.shells < cost.shells ? 'short' : ''}`}>
                      <ShellIcon />
                      {cost.shells}
                    </span>
                  </span>
                )}
              </button>
            </article>
          );
        })}
      </div>
    </Sheet>
  );
}
