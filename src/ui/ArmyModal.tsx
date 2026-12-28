import { useRef, useState } from 'react';
import { sfx } from '../audio/audio.ts';
import { levelOf, upgrade } from '../game/economy.ts';
import { UNIT_KINDS, UNIT_SPECS, TIER_POWER, UNLOCK_CHAPTER } from '../game/reefUnits.ts';
import type { Tier, UnitKind } from '../game/reefTypes.ts';
import { cleanLoadout, equip, unitUnlocked } from '../game/squad.ts';
import { upgradeCost, upgradeFactor } from '../game/shopCatalog.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { unitCard } from '../render/skins.ts';
import { getSave, updateSave } from '../storage.ts';
import { FitText } from './FitText.tsx';
import { useTapGuard } from './guard.ts';
import { LockIcon, PearlIcon, ShellIcon, TagIcon } from './icons.tsx';
import { Sheet } from './Sheet.tsx';
import { Thumb } from './Thumb.tsx';
import { useSave } from './useSave.ts';

const TIERS: Tier[] = [1, 2, 3, 4, 5];
const ROLE = { turtle: 'tide', lobster: 'hammer', octopus: 'frost', seahorse: 'light', anemone: 'pearl', puffer: 'frost', starfish: 'light', mantis: 'hammer', lionfish: 'tide', nautilus: 'pearl' } as const;

export function ArmyModal({ onClose }: { onClose: () => void }) {
  const { t, locale } = useI18n();
  const save = useSave();
  const guard = useTapGuard();
  const [tier, setTier] = useState<Tier>(1);
  const [burst, setBurst] = useState<{ kind: string; key: number } | null>(null);
  const number = (n: number) => Math.round(n).toLocaleString(locale);
  const squad = cleanLoadout(save.loadout, save);
  // Đổi quân: chọn ô rồi bấm Trang bị, hoặc bấm Trang bị rồi chọn ô.
  const [slot, setSlot] = useState<number | null>(null);
  const [pending, setPending] = useState<UnitKind | null>(null);
  const loadoutRef = useRef<HTMLElement>(null);

  const place = (at: number, kind: UnitKind) => {
    updateSave({ loadout: equip(cleanLoadout(getSave().loadout, getSave()), at, kind) });
    sfx('bubble');
    setSlot(null);
    setPending(null);
  };
  const tapSlot = (at: number) => {
    if (pending) return place(at, pending);
    setSlot(slot === at ? null : at);
  };
  const tapEquip = (kind: UnitKind) => {
    if (slot !== null) return place(slot, kind);
    setPending(pending === kind ? null : kind);
    loadoutRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const card = (kind: UnitKind, shown: Tier) => (c: CanvasRenderingContext2D, w: number, h: number) =>
    unitCard(c, w / 2, h - Math.min(w, h) * 0.19, Math.min(w, h) * 0.84, kind, shown, save.equippedUnitSkin);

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
      <section className={`loadout ${pending ? 'picking' : ''}`} ref={loadoutRef}>
        <h3 aria-live="polite">
          <FitText text={pending ? t('army.pick') : t('army.loadout')} />
        </h3>
        <div className="slots">
          {squad.map((kind, i) => (
            <button key={i} className={`slot ${slot === i ? 'on' : ''}`} data-slot={i} data-unit-in={kind} aria-pressed={slot === i} aria-label={t(`unit.${kind}`)} onClick={() => tapSlot(i)}>
              <Thumb id={`slot${kind}${tier}${save.equippedUnitSkin}`} draw={card(kind, tier)} />
            </button>
          ))}
        </div>
      </section>
      <div className="squad">
        {UNIT_KINDS.map((kind) => {
          const level = levelOf(save, kind);
          const cost = upgradeCost(level);
          const power = TIER_POWER[tier] * upgradeFactor(level);
          const open = unitUnlocked(save, kind);
          const worn = squad.includes(kind);
          return (
            <article key={kind} className={`good hero ${worn ? 'worn' : ''} ${open ? '' : 'sealed'}`} data-unit={kind}>
              <Thumb id={`${kind}${tier}${save.equippedUnitSkin}`} className="tall" draw={card(kind, tier)} />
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
              {open ? (
                <>
                  <span className="level">
                    <b>{t('army.level', { n: level })}</b>
                    <span className="meter">
                      <i style={{ width: `${level * 10}%` }} />
                    </span>
                  </span>
                  <button className={`btn wide ${worn ? 'pale' : 'teal'} ${pending === kind ? 'picked' : ''}`} data-act="equip" disabled={worn} aria-pressed={pending === kind} onClick={() => tapEquip(kind)}>
                    <FitText text={t(worn ? 'shop.equipped' : 'shop.equip')} />
                  </button>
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
                </>
              ) : (
                <p className="seal">
                  <LockIcon />
                  <span>{t('army.unlock', { n: UNLOCK_CHAPTER[kind]! })}</span>
                </p>
              )}
            </article>
          );
        })}
      </div>
    </Sheet>
  );
}
