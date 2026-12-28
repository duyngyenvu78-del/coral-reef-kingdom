import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HIDE_MOCK_MONETIZATION } from '../ads/adConfig.ts';
import { adsLeft, rewarded } from '../ads/ads.ts';
import { sfx } from '../audio/audio.ts';
import { buyItem, buySkin, equip, equippedKey, exchange, grantPremium, openChest, owns, premiumOwned, watchSkin, affordableSkins, type Loot } from '../game/economy.ts';
import {
  ART_BUNDLE, CHEST, EXCHANGE, FREE_PEARLS, FREE_SHELLS, ITEM_IDS, ITEM_PRICES, PREMIUM_IDS, SKINS, STARTER_PACK,
  type BoardSkin, type FxSkin, type PremiumId, type Price, type Skin, type SkinKind, type UnitSkin,
} from '../game/shopCatalog.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { Key } from '../i18n/locales/en.ts';
import { UNIT_IDS } from '../render/reefArt.ts';
import { boardThumb, paintFx, paintItem, unitCard } from '../render/skins.ts';
import { getSave, updateSave, type Save } from '../storage.ts';
import { OVERLAY, useBack } from './back.ts';
import { FitText } from './FitText.tsx';
import { useTapGuard } from './guard.ts';
import { PearlIcon, ShellIcon, VideoIcon } from './icons.tsx';
import { Sheet } from './Sheet.tsx';
import { Thumb } from './Thumb.tsx';
import { useSave } from './useSave.ts';

export type ShopTab = 'gear' | 'board' | 'unit' | 'fx' | 'packs';
const TABS: ShopTab[] = ['gear', 'board', 'unit', 'fx', ...(HIDE_MOCK_MONETIZATION ? [] : (['packs'] as const))];

const Cost = ({ price }: { price: Price }) => (
  <span className="price">
    {price.currency === 'pearls' ? <PearlIcon /> : <ShellIcon />}
    {price.amount}
  </span>
);

const skinName = (id: Skin['id']) => `skin.${id}` as Key;

export function skinPreview(id: Skin['id'], kind: SkinKind) {
  return (c: CanvasRenderingContext2D, w: number, h: number) => {
    if (kind === 'board') boardThumb(c, w, h, id as BoardSkin);
    else if (kind === 'unit') {
      // Hai hàng so le để mỗi quân đủ lớn mà nhìn rõ skin.
      const s = Math.min(w * 0.54, h * 0.66);
      UNIT_IDS.forEach((unit, i) => unitCard(c, w / 2 + [-0.45, 0.45, -0.92, 0.92][i] * s * 0.95, i < 2 ? h - s * 0.66 : h - s * 0.28, s, unit, 1, id as UnitSkin));
    } else {
      // Nền biển sâu để hiệu ứng nhạt vẫn thấy rõ.
      const sea = c.createRadialGradient(w * 0.35, h * 0.3, 4, w / 2, h / 2, w * 0.7);
      sea.addColorStop(0, '#2a9cc0');
      sea.addColorStop(1, '#0a3560');
      c.fillStyle = sea;
      c.beginPath();
      c.roundRect(0, 0, w, h, 14);
      c.fill();
      paintFx(c, id as FxSkin, w / 2, h / 2 + 4, Math.min(w, h) * 0.55, 0.32, 11);
    }
  };
}

export function ShopModal({ tab: start = 'gear', onClose }: { tab?: ShopTab; onClose: () => void }) {
  const { t } = useI18n();
  const save = useSave();
  const guard = useTapGuard();
  const [tab, setTab] = useState<ShopTab>(start);
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null);
  const [loot, setLoot] = useState<Loot | null>(null);
  const [asking, setAsking] = useState<{ id: PremiumId | Skin['id']; name: string } | null>(null);
  useBack(() => setAsking(null), OVERLAY, !!asking);
  useBack(() => setLoot(null), OVERLAY, !!loot);
  const say = (key: Key) => setToast({ text: t(key), key: performance.now() });

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 1600);
    return () => clearTimeout(id);
  }, [toast]);

  // Đã thấy các món vừa đủ tiền: tắt chấm báo cho chúng.
  useEffect(() => {
    const s = getSave();
    const fresh = affordableSkins(s).filter((id) => !s.seenOffers.includes(id));
    if (fresh.length) updateSave({ seenOffers: [...s.seenOffers, ...fresh] });
  }, []);

  /** Mọi giao dịch đọc bản lưu mới nhất và chặn bấm đúp. */
  const trade = (deal: (s: Save) => Partial<Save> | null, done: Key = 'shop.done') =>
    guard(() => {
      const patch = deal(getSave());
      if (!patch) {
        sfx('deny');
        return say('shop.poor');
      }
      updateSave(patch);
      sfx('coin');
      say(done);
    });

  const gift = async (placement: 'shopPearls' | 'shopShells', currency: 'pearls' | 'shells', amount: number) => {
    if (!(await rewarded(placement))) return;
    updateSave({ [currency]: getSave()[currency] + amount });
    sfx('coin');
    say('shop.done');
  };

  const watch = async (skin: Skin) => {
    if (!(await rewarded('shopSkin'))) return;
    const patch = watchSkin(getSave(), skin.id);
    if (patch) updateSave(patch);
    sfx('coin');
  };

  const skinCards = (kind: SkinKind) =>
    SKINS.filter((k) => k.kind === kind && !(HIDE_MOCK_MONETIZATION && k.premium && !owns(save, k.id))).map((skin) => {
      const mine = owns(save, skin.id);
      const worn = save[equippedKey[kind]] === skin.id;
      return (
        <article key={skin.id} className={`good ${skin.premium ? 'promax' : ''} ${worn ? 'worn' : ''}`} data-skin={skin.id}>
          {skin.premium && <span className="tag">{t('shop.promax')}</span>}
          <Thumb id={skin.id} className="wide" draw={skinPreview(skin.id, kind)} />
          <h3>
            <FitText text={t(skinName(skin.id))} />
          </h3>
          {mine ? (
            <button className={`btn wide ${worn ? 'pale' : 'teal'}`} data-act="equip" disabled={worn} onClick={() => trade((s) => equip(s, skin.id))}>
              <FitText text={t(worn ? 'shop.equipped' : 'shop.equip')} />
            </button>
          ) : skin.premium ? (
            <button className="btn gold wide" data-act="premium" onClick={() => setAsking({ id: skin.id, name: t(skinName(skin.id)) })}>
              <FitText text={t('shop.unlock')} />
            </button>
          ) : (
            <div className="pair">
              <button className="btn violet" data-act="buy" onClick={() => trade((s) => buySkin(s, skin.id))}>
                <Cost price={skin.price!} />
              </button>
              {skin.videos && !HIDE_MOCK_MONETIZATION && (
                <button className="btn teal" data-act="video" disabled={adsLeft(save, 'shopSkin') <= 0} onClick={() => watch(skin)}>
                  <VideoIcon />
                  <b>
                    {save.skinAdProgress[skin.id] ?? 0}/{skin.videos}
                  </b>
                </button>
              )}
            </div>
          )}
        </article>
      );
    });

  // Còn tab nằm ngoài mép phải thì làm mờ mép đó để gợi ý vuốt.
  const nav = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);
  const checkMore = () => {
    const el = nav.current;
    if (el) setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };
  useLayoutEffect(checkMore);

  const gifts = [
    { placement: 'shopPearls', currency: 'pearls', amount: FREE_PEARLS, name: 'shop.pearlBag' },
    { placement: 'shopShells', currency: 'shells', amount: FREE_SHELLS, name: 'shop.shellBag' },
  ] as const;
  const range = ([a, b]: readonly number[]) => `${a}–${b}`;
  const percent = (n: number) => Math.round(n * 100);

  return (
    <Sheet
      kind="shop"
      title={t('shop.title')}
      onClose={onClose}
      tabs={
        <nav className={`shop-tabs ${more ? 'more' : ''}`} role="tablist" ref={nav} onScroll={checkMore}>
          {TABS.map((id) => (
            <button key={id} role="tab" aria-selected={tab === id} data-tab={id} className={`shop-tab ${tab === id ? 'on' : ''} ${id === 'packs' ? 'gold' : ''}`} onClick={(e) => (setTab(id), e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }))}>
              {t(`shop.tab.${id}`)}
            </button>
          ))}
        </nav>
      }
    >
      <div className="goods" key={tab}>
        {tab === 'gear' && (
          <>
            {!HIDE_MOCK_MONETIZATION && gifts.map((g) => {
              const left = adsLeft(save, g.placement);
              return (
                <article key={g.placement} className="good free" data-gift={g.currency}>
                  <Thumb id={g.currency} draw={(c, w, h) => paintItem(c, g.currency, w / 2, h / 2 + 2, h * 0.92)} />
                  <h3>
                    <FitText text={t(g.name)} />
                  </h3>
                  <p>{t('shop.left', { n: left })}</p>
                  <button className="btn teal wide" data-act="video" disabled={left <= 0} onClick={() => gift(g.placement, g.currency, g.amount)}>
                    <VideoIcon />
                    <span className="price">
                      +{g.amount}
                      {g.currency === 'pearls' ? <PearlIcon /> : <ShellIcon />}
                    </span>
                  </button>
                </article>
              );
            })}
            {ITEM_IDS.map((item) => (
              <article key={item} className="good" data-item={item}>
                <Thumb id={item} draw={(c, w, h) => paintItem(c, item, w / 2, h / 2 + 2, h * 0.92)} />
                <h3>
                  <FitText text={t(`item.${item}.name`)} />
                </h3>
                <p>{t(`item.${item}.desc`)}</p>
                <p className="have">{t('shop.owned', { n: save.consumables[item] })}</p>
                <div className="pair">
                  {ITEM_PRICES[item].map(({ qty, price }) => (
                    <button key={qty} className="btn violet stack" data-qty={qty} onClick={() => trade((s) => buyItem(s, item, qty))}>
                      <b>×{qty}</b>
                      <Cost price={price} />
                    </button>
                  ))}
                </div>
              </article>
            ))}
            <article className="good full chest">
              <Thumb id="chest" draw={(c, w, h) => paintItem(c, 'chest', w / 2, h / 2 + 3, h * 0.95)} />
              <div>
                <h3>{t('shop.chest')}</h3>
                <p>{t('shop.odds.shells', { a: range(CHEST.shells.low), pa: percent(1 - CHEST.shells.highChance), b: range(CHEST.shells.high), pb: percent(CHEST.shells.highChance) })}</p>
                <p>{t('shop.odds.rest', { p: range(CHEST.pearls), one: percent(1 - CHEST.twoItemChance), two: percent(CHEST.twoItemChance) })}</p>
                <button
                  className="btn gold wide"
                  data-act="chest"
                  onClick={() =>
                    guard(() => {
                      const opened = openChest(getSave());
                      if (!opened) {
                        sfx('deny');
                        return say('shop.poor');
                      }
                      updateSave(opened.patch);
                      sfx('milestone');
                      setLoot(opened.loot);
                    })
                  }
                >
                  <FitText text={t('shop.open')} />
                  <Cost price={CHEST.price} />
                </button>
              </div>
            </article>
            {EXCHANGE.map((deal) => (
              <article key={deal.id} className="good swap">
                <h3>{t('shop.exchange')}</h3>
                <button className="btn pale wide" data-act={deal.id} onClick={() => trade((s) => exchange(s, deal.id))}>
                  <Cost price={deal.give} />
                  <span aria-hidden="true">→</span>
                  <Cost price={deal.get} />
                </button>
              </article>
            ))}
          </>
        )}
        {(tab === 'board' || tab === 'unit' || tab === 'fx') && skinCards(tab)}
        {tab === 'packs' &&
          PREMIUM_IDS.map((id) => {
            const mine = premiumOwned(save, id);
            return (
              <article key={id} className="good full promax pack" data-pack={id}>
                <span className="tag">{t('shop.promax')}</span>
                <h3>{t(`pack.${id}.name`)}</h3>
                <p>
                  {id === 'artBundle'
                    ? t('shop.includes', { list: ART_BUNDLE.map((skin) => t(skinName(skin))).join(', ') })
                    : id === 'abyssStarter'
                      ? t('pack.abyssStarter.desc', { p: STARTER_PACK.pearls, s: STARTER_PACK.shells, n: STARTER_PACK.each })
                      : t(`pack.${id}.desc`)}
                </p>
                <button className={`btn wide ${mine ? 'pale' : 'gold'}`} data-act="premium" disabled={mine} onClick={() => setAsking({ id, name: t(`pack.${id}.name`) })}>
                  <FitText text={t(mine ? 'shop.equipped' : 'shop.unlock')} />
                </button>
              </article>
            );
          })}
      </div>

      {toast && (
        <p className="toast" role="status" key={toast.key}>
          {toast.text}
        </p>
      )}

      {asking && (
        <div className="inner-veil">
          <div className="card ask" role="alertdialog" aria-label={asking.name}>
            <strong>{t('shop.confirm', { name: asking.name })}</strong>
            <p className="fine">{t('shop.trial')}</p>
            <div className="pair">
              <button className="btn pale" data-act="no" onClick={() => setAsking(null)}>
                {t('settings.cancel')}
              </button>
              <button
                className="btn gold unlock"
                data-act="yes"
                onClick={() => {
                  trade((s) => grantPremium(s, asking.id));
                  setAsking(null);
                }}
              >
                {t('shop.unlock')}
              </button>
            </div>
          </div>
        </div>
      )}

      {loot && (
        <div className="inner-veil">
          <div className="card ask loot" role="alertdialog" aria-label={t('shop.chest')}>
            <span className="burst" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <i key={i} style={{ '--a': `${i * 30}deg` } as React.CSSProperties} />
              ))}
            </span>
            <div className="rewards">
              <span className="pill">
                <PearlIcon />
                <b>+{loot.pearls}</b>
              </span>
              <span className="pill">
                <ShellIcon />
                <b>+{loot.shells}</b>
              </span>
            </div>
            <div className="drops">
              {loot.items.map((item, i) => (
                <figure key={i}>
                  <Thumb id={item} draw={(c, w, h) => paintItem(c, item, w / 2, h / 2, h * 0.9)} />
                  <figcaption>{t(`item.${item}.name`)}</figcaption>
                </figure>
              ))}
            </div>
            <button className="btn teal wide" data-act="loot-ok" onClick={() => setLoot(null)}>
              {t('btn.close')}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
