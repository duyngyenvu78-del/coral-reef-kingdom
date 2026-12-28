import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { HIDE_MOCK_MONETIZATION } from '../ads/adConfig.ts';
import { adHooks, maybeInterstitial } from '../ads/ads.ts';
import { sfx } from '../audio/audio.ts';
import { boostOf } from '../game/economy.ts';
import { advance, tally, type Tally } from '../game/missions.ts';
import { ITEM_IDS, type ItemId } from '../game/shopCatalog.ts';
import { ftueStep, type FtueStep } from '../game/ftue.ts';
import { BLESSING, synergiesOf, SYNERGIES, tagsOf } from '../game/reefBlessings.ts';
import {
  applyItem, castSkill, chooseBlessing, createBattle, drop, flanking, rerollBlessings, sell, sellValue, starsFor, startWave, step, summon, summonCost,
  whaleRescue, wipe,
} from '../game/reefEngine.ts';
import { levelById, nextStage } from '../game/reefWaves.ts';
import type { Battle, BattleEvent, BlessingId, SkillId, SynergyId, ZoneKind } from '../game/reefTypes.ts';
import { ENEMY_SPECS } from '../game/reefUnits.ts';
import { settle, settleEndless } from '../game/rewards.ts';
import { rosterOf } from '../game/squad.ts';
import { restore, snapshot as saveSnapshot, worthSaving } from '../game/snapshot.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { createBattleView, type ViewState } from '../render/battleCanvas.ts';
import { paintItem } from '../render/skins.ts';
import { getSave, updateSave } from '../storage.ts';
import { SCREEN, useBack } from '../ui/back.ts';
import { FitText } from '../ui/FitText.tsx';
import type { Key } from '../i18n/locales/en.ts';
import { FtueHand, type Point } from '../ui/FtueHand.tsx';
import { CloseIcon, CrackIcon, InkIcon, LaunchIcon, PauseIcon, PearlIcon, RecoverIcon, ShellIcon, ShieldIcon, SummonIcon, TagIcon, TideIcon, VideoIcon, VortexIcon, HomeIcon, MapIcon, RestartIcon } from '../ui/icons.tsx';
import { useTapGuard } from '../ui/guard.ts';
import { Thumb } from '../ui/Thumb.tsx';
import { PauseModal } from '../ui/PauseModal.tsx';
import { useSave } from '../ui/useSave.ts';

const DT = 1 / 30;
const HITSTOP = 0.035;

/** Phần trạng thái mà HUD cần; chỉ render lại React khi nó đổi. */
function hudOf(b: Battle) {
  const boss = b.enemies.find((e) => ENEMY_SPECS[e.kind].boss);
  return {
    phase: b.phase,
    wave: b.wave,
    pearls: b.pearls,
    cost: summonCost(b),
    charge: Math.floor(b.charge),
    tide: b.tide,
    blessings: b.blessings.join(),
    offers: b.offers.join(),
    rerolled: b.rerolled,
    whaled: b.whaled,
    board: b.cells.map((c) => c.unit?.id ?? c.type).join(),
    boss: boss
      ? {
          kind: boss.kind,
          hp: Math.ceil((boss.hp / boss.maxHp) * 100),
          armor: boss.maxShield > 0 ? Math.ceil((boss.shield / boss.maxShield) * 100) : null,
          shelled: boss.kind === 'emperor' && !boss.slow,
          inked: boss.kind === 'emperor' && boss.slow > 0,
          phase: boss.phase,
          mutant: boss.mutant,
        }
      : null,
  };
}
type Hud = ReturnType<typeof hudOf>;

interface Result {
  won: boolean;
  stars: number;
  pearls: number;
  shells: number;
  doubled?: boolean;
  /** Vực Thẳm: số sóng vượt được và kỷ lục. */
  endless?: { wave: number; best: number };
}

/** Vực Thẳm trả thưởng theo số sóng; đã trả rồi (trước khi được cứu) thì chỉ trả phần thêm. */
function payEndless(b: Battle) {
  const save = getSave();
  const full = settleEndless(save, b.wave);
  const before = settleEndless(save, b.paid);
  const pearls = full.pearls - before.pearls;
  const shells = full.shells - before.shells;
  b.paid = Math.max(b.paid, b.wave);
  return { pearls, shells, patch: { ...full.patch, pearls: save.pearls + pearls, shells: save.shells + shells } };
}

/** Lưu trận đang dở (thoát app, đổi mạng hay về Bản đồ đều nối lại được). */
function persist(b: Battle) {
  if (!worthSaving(b)) return;
  updateSave({
    activeBattle: saveSnapshot(b),
    ...(b.level.endless ? { bestEndlessWave: Math.max(getSave().bestEndlessWave, b.wave) } : null),
  });
}

/** Sự kiện trận → âm thanh, rung khung, khựng hình. */
function feedback(e: BattleEvent, view: ReturnType<typeof createBattleView>, hitstop: { left: number; last: number }) {
  view.push(e);
  const freeze = () => {
    const now = performance.now();
    if (now - hitstop.last < 260) return;
    hitstop.last = now;
    hitstop.left = HITSTOP;
  };
  switch (e.type) {
    case 'item':
      if (e.item === 'hammer') {
        view.shake(12);
        freeze();
        return sfx('armor', 0.7);
      }
      return sfx(e.item === 'shield' ? 'shield' : e.item === 'star' ? 'milestone' : 'charged');
    case 'evolve': return sfx('merge', 2 ** (((e.tier - 2) * 3) / 12));
    case 'whale':
      view.shake(8);
      return sfx('whale');
    case 'summon': return sfx('summon');
    case 'merge':
      sfx('merge', 2 ** (((e.tier - 2) * 3) / 12));
      view.shake(3 + e.tier);
      return freeze();
    case 'smash':
      sfx(e.armored ? 'armor' : 'hammer');
      if (e.armored) {
        view.shake(4);
        freeze();
      }
      return;
    case 'shot': return sfx('ink');
    case 'heal': return sfx('bubble', 1.4);
    case 'spikes': return sfx('splat', 1.6);
    case 'boom': return sfx('splat', 0.7);
    case 'beam': return sfx('ray');
    case 'zap': return sfx('zap');
    case 'gateHit':
      sfx('gate');
      return view.shake(6);
    case 'full': case 'poor': return sfx('deny');
    case 'sell': case 'econ': return sfx('coin');
    case 'charged': return sfx('charged');
    case 'vortex': return sfx('vortex');
    case 'shield': return sfx('shield');
    case 'blessing': return sfx('card');
    case 'won': return sfx('win');
    case 'lost': return sfx('lose');
    case 'shellBreak':
      view.shake(5);
      return sfx('armor', 0.8);
    case 'wipe': return sfx('wipe');
    case 'hazard':
      view.shake(e.kind === 'whirl' ? 3 : 5);
      return sfx(e.kind === 'spark' ? 'zap' : e.kind === 'whirl' ? 'vortex' : 'splat', 0.9);
    case 'inkSpray': return sfx('splat');
    case 'phase':
      view.shake(14);
      // Khựng lâu hơn một nhịp để thấy rõ Boss đổi pha.
      hitstop.left = 0.22;
      return sfx('phase');
    case 'stunWave': return sfx('zap', 0.6);
    case 'pulse': return sfx('shield', 1.5);
    case 'synergy': return sfx('synergy');
    case 'milestone': return sfx('milestone');
  }
}

export function BattleScreen({ stage, resume, onPlay, onMap, onHome }: { stage: string; resume: boolean; onPlay: (stage: string) => void; onMap: () => void; onHome: () => void }) {
  const { t, locale } = useI18n();
  const save = useSave();
  const level = levelById(stage)!;
  const [saved] = useState(() => {
    const active = getSave().activeBattle;
    return resume && active?.stageId === stage ? restore(active) : null;
  });
  const [ftue, setFtue] = useState(() => !saved && stage === '1-1' && !getSave().ftueDone);
  const battle = useRef<Battle>(null);
  if (!battle.current) {
    const boost = boostOf(getSave());
    battle.current = saved ?? createBattle(level, (Date.now() % 1e9) | 0, ftue, boost, rosterOf(getSave()));
    battle.current.boost = boost;
  }
  const b = battle.current;
  const counts = useRef<Tally>({});
  /** Ghi tiến độ nhiệm vụ đã gom trong trận. */
  const flush = useCallback(() => {
    const patch = advance(getSave(), counts.current);
    counts.current = {};
    if (patch) updateSave(patch);
  }, []);
  const [armed, setArmed] = useState<ItemId | null>(null);
  const armedRef = useRef<ItemId | null>(null);
  armedRef.current = armed;
  const guard = useTapGuard();
  const [waiting, setWaiting] = useState(false);
  const doubled = useRef(false);
  const settleTimer = useRef<number>(undefined);

  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const recover = useRef<HTMLButtonElement>(null);
  const summonBtn = useRef<HTMLButtonElement>(null);
  const launchBtn = useRef<HTMLButtonElement>(null);
  const view = useRef<ReturnType<typeof createBattleView>>(null);
  const ui = useRef<ViewState>({ selected: null, drag: null, aim: null, hintUntil: 0 });
  const press = useRef<{ cell: number; x: number; y: number; wasSelected: number | null } | null>(null);
  const run = useRef({ speed: 1, paused: false, aiming: false, held: false });

  const [hud, setHud] = useState<Hud>(() => hudOf(b));
  const [speed, setSpeed] = useState(1);
  // Nối lại giữa đợt sóng thì tạm dừng để người chơi kịp nhìn.
  const [paused, setPaused] = useState(() => saved?.phase === 'battle');
  const [banner, setBanner] = useState<{ id: SynergyId; key: number } | null>(null);
  const wiping = useRef(false);
  const [skill, setSkill] = useState<SkillId>('vortex');
  const [aiming, setAiming] = useState(false);
  const [selling, setSelling] = useState<number | null>(null);
  const [shake, setShake] = useState<{ id: number; what: 'full' | 'poor' } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [blessReady, setBlessReady] = useState(false);
  /** Chương 6–10: thẻ giới thiệu màn ('intro') hoặc chú giải một loại ô. */
  const [tip, setTip] = useState<'intro' | ZoneKind | null>(() => (level.zones && !saved ? 'intro' : null));
  const [hand, setHand] = useState<{ step: number; at: Point; to?: Point; close: Point } | null>(null);
  run.current = { speed, paused: paused || run.current.held, aiming, held: run.current.held };
  const skillRef = useRef(skill);
  skillRef.current = skill;

  const finishFtue = useCallback(() => {
    setFtue(false);
    setHand(null);
    updateSave({ ftueDone: true });
  }, []);

  // ── Vòng lặp: mô phỏng bước cố định, vẽ mỗi khung hình ──
  useEffect(() => {
    const scene = createBattleView(canvas.current!, () => {
      const el = area.current;
      return el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null;
    });
    view.current = scene;
    scene.resize();
    const observer = new ResizeObserver(() => scene.resize());
    observer.observe(canvas.current!);
    observer.observe(area.current!);
    const hitstop = { left: 0, last: 0 };
    let raf = 0;
    let previous = performance.now();
    let acc = 0;
    let shown = '';
    let phase = b.phase;
    const frame = (ms: number) => {
      const real = Math.min(0.05, Math.max(0, (ms - previous) / 1000));
      previous = ms;
      if (hitstop.left > 0) hitstop.left -= real;
      else if (!run.current.paused) {
        acc += real * run.current.speed;
        for (; acc >= DT; acc -= DT) step(b, DT);
      }
      for (const e of b.events.splice(0)) {
        feedback(e, scene, hitstop);
        tally(counts.current, e, !!level.endless);
        if (e.type === 'full' || e.type === 'poor') setShake({ id: ms, what: e.type });
        if (e.type === 'full') ui.current.hintUntil = performance.now() + 1400;
        if (e.type === 'synergy') setBanner({ id: e.id, key: ms });
        if (e.type === 'waveStart' && flanking(b)) sfx('current');
        if (e.type === 'won' || e.type === 'lost') {
          const won = e.type === 'won';
          const stars = won ? starsFor(b) : 0;
          if (level.endless) {
            const best = getSave().bestEndlessWave;
            const reward = payEndless(b);
            updateSave({ ...reward.patch, activeBattle: null });
            settleTimer.current = window.setTimeout(() => setResult({ won, stars, pearls: reward.pearls, shells: reward.shells, endless: { wave: b.wave, best: Math.max(best, b.wave) } }), 900);
          } else {
            const reward = settle(getSave(), stage, won, stars);
            updateSave({ ...reward.patch, activeBattle: null });
            settleTimer.current = window.setTimeout(() => setResult({ won, stars, pearls: reward.pearls, shells: reward.shells }), 900);
          }
          setFtue(false);
          flush();
        }
      }
      // Hết đợt, chọn xong thẻ: lưu lại.
      if (b.phase !== phase) {
        phase = b.phase;
        flush();
        persist(b);
      }
      scene.draw(b, ui.current);
      const next = hudOf(b);
      const json = JSON.stringify(next);
      if (json !== shown) {
        shown = json;
        setHud(next);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const onHide = () => {
      if (!document.hidden) return;
      flush();
      persist(b);
      if (b.phase === 'battle') setPaused(true);
    };
    const onLeave = () => {
      flush();
      persist(b);
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onLeave);
    // Móc cho scripts/shots.mjs: chỉ bật khi URL có ?debug=1.
    if (new URLSearchParams(window.location.search).has('debug'))
      Object.assign(window, { __battle: { state: b, cellPos: scene.cellPos, project: scene.project, hold: (on: boolean) => (run.current.paused = run.current.held = on) } });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settleTimer.current);
      flush();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onLeave);
      scene.destroy();
    };
  }, [b, stage]);

  // Thẻ Chúc Phúc hiện sau khi hiệu ứng hết đợt sóng kịp chạy.
  useEffect(() => {
    if (hud.phase !== 'blessing') return setBlessReady(false);
    const id = setTimeout(() => setBlessReady(true), 700);
    return () => clearTimeout(id);
  }, [hud.phase]);

  // ── Hướng dẫn 3 bước ──
  const guide: FtueStep | null = ftue ? ftueStep(b) : null;
  const guideKey = guide ? JSON.stringify(guide) : '';
  useLayoutEffect(() => {
    if (!guide) return setHand(null);
    const place = () => {
      const scene = view.current;
      const host = root.current;
      if (!scene || !host) return;
      const base = host.getBoundingClientRect();
      const scale = base.width / host.offsetWidth || 1;
      const center = (el: HTMLElement): Point => {
        const r = el.getBoundingClientRect();
        return { x: (r.left + r.width / 2 - base.left) / scale, y: (r.top + r.height / 2 - base.top) / scale };
      };
      const board = scene.boardRect();
      const close = { x: board.right - 22, y: board.top - 34 };
      if (guide.step === 2) {
        const from = scene.cellPos(guide.from);
        const to = scene.cellPos(guide.to);
        setHand({ step: 2, at: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, close });
      } else {
        const el = guide.step === 1 ? summonBtn.current : launchBtn.current;
        if (el) setHand({ step: guide.step, at: center(el), close });
      }
    };
    place();
    const id = setTimeout(place, 450);
    window.addEventListener('resize', place);
    return () => {
      clearTimeout(id);
      window.removeEventListener('resize', place);
    };
  }, [guideKey, locale]);

  // ── Thao tác trên sân: kéo-thả và chạm-chạm ──
  const point = (e: { clientX: number; clientY: number }) => {
    const el = canvas.current!;
    const r = el.getBoundingClientRect();
    const k = el.offsetWidth / r.width || 1;
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
  };
  const over = (el: HTMLElement | null, e: { clientX: number; clientY: number }) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  };
  const select = (cell: number | null) => {
    ui.current.selected = cell;
    setSelling(cell);
  };
  const occupied = (i: number) => !!b.cells[i].unit || b.cells[i].type === 'shell_econ';

  const cast = (p: Point) => {
    const w = view.current!.toWorld(p.x, p.y);
    if (castSkill(b, skillRef.current, w.x, w.y)) {
      setAiming(false);
      ui.current.aim = null;
    }
  };

  /** Dùng đạo cụ tại điểm chạm; không có tác dụng thì giữ nguyên trong túi. */
  const useOn = (item: ItemId, p: Point) => {
    const scene = view.current!;
    if (getSave().consumables[item] <= 0) return setArmed(null);
    const at = scene.toWorld(p.x, p.y);
    if (!applyItem(b, item, { ...at, cell: scene.cellAt(p.x, p.y) })) {
      sfx('deny');
      return;
    }
    const stock = getSave().consumables;
    updateSave({ consumables: { ...stock, [item]: stock[item] - 1 } });
    persist(b);
    setArmed(null);
    ui.current.aim = null;
  };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (armedRef.current) {
      press.current = null;
      return useOn(armedRef.current, p);
    }
    if (run.current.aiming) {
      ui.current.aim = p;
      return;
    }
    const cell = view.current!.cellAt(p.x, p.y);
    if (cell === null) return select(null);
    if (b.cells[cell].ink > 0) {
      wiping.current = true;
      wipe(b, cell);
      return select(null);
    }
    press.current = { cell, x: p.x, y: p.y, wasSelected: ui.current.selected };
  };
  const onMove = (e: ReactPointerEvent) => {
    const p = point(e);
    if (wiping.current) {
      const cell = view.current!.cellAt(p.x, p.y);
      if (cell !== null) wipe(b, cell);
      return;
    }
    if (run.current.aiming) {
      if (e.buttons || e.pointerType === 'mouse') ui.current.aim = p;
      return;
    }
    const start = press.current;
    if (!start || !occupied(start.cell)) return;
    if (ui.current.drag || Math.hypot(p.x - start.x, p.y - start.y) > 9) {
      ui.current.drag = { from: start.cell, ...p };
      setSelling(start.cell);
    }
  };
  const onUp = (e: ReactPointerEvent) => {
    const p = point(e);
    wiping.current = false;
    if (run.current.aiming) return cast(p);
    const start = press.current;
    press.current = null;
    if (!start) return;
    const dragged = ui.current.drag;
    ui.current.drag = null;
    const cell = view.current!.cellAt(p.x, p.y);
    if (dragged) {
      if (over(recover.current, e)) sell(b, start.cell);
      else if (cell !== null) drop(b, start.cell, cell);
      return select(null);
    }
    const from = start.wasSelected;
    if (from !== null && from !== start.cell && b.cells[from].unit && b.cells[start.cell].type === 'normal') {
      drop(b, from, start.cell);
      return select(null);
    }
    select(from === start.cell || !occupied(start.cell) ? null : start.cell);
  };
  const onCancel = () => {
    wiping.current = false;
    press.current = null;
    ui.current.drag = null;
    ui.current.aim = null;
  };

  const charged = hud.charge >= 100 && hud.phase === 'battle';
  useEffect(() => {
    if (!charged) {
      setAiming(false);
      ui.current.aim = null;
    }
  }, [charged]);

  const items = ftue || (hud.phase !== 'prep' && hud.phase !== 'battle') ? [] : ITEM_IDS.filter((id) => save.consumables[id] > 0);
  const blessings = hud.blessings ? (hud.blessings.split(',') as BlessingId[]) : [];
  const tags = tagsOf(blessings);
  const active = synergiesOf(blessings);
  const offers = hud.offers ? (hud.offers.split(',') as BlessingId[]) : [];
  const fighting = hud.phase === 'battle';
  const sellCell = selling !== null ? b.cells[selling] : null;
  const sellPrice = sellCell?.unit ? sellValue(sellCell.unit.tier) : sellCell?.type === 'shell_econ' ? sellValue(1) : null;
  const next = level.endless ? '' : nextStage(stage) || 'endless';
  const number = (n: number) => n.toLocaleString(locale);
  const synergyBadges = SYNERGIES.map((s) => ({ ...s, have: s.needs.filter((tag) => tags.includes(tag)).length })).filter((s) => s.have > 0);
  const title = level.endless
    ? `${t('endless.short')} · ${t('battle.waveN', { n: hud.wave + 1 })}`
    : `${t('map.stage', { s: stage })} · ${t('battle.wave', { n: Math.min(hud.wave + 1, level.waves.length), total: level.waves.length })}`;

  useEffect(() => {
    if (!banner) return;
    const id = setTimeout(() => setBanner(null), 2200);
    return () => clearTimeout(id);
  }, [banner]);

  /** Rời bảng kết quả: chỉ lúc này mới được phép chèn interstitial. */
  const leave = (go: () => void) =>
    guard(() => {
      void maybeInterstitial(stage);
      go();
    });

  // Back trong trận mở bảng Tạm dừng; ở bảng kết quả thì về bản đồ.
  useBack(() => {
    if (result) leave(onMap);
    else if (b.phase !== 'won' && b.phase !== 'lost') setPaused(true);
  }, SCREEN);

  const rescue = async () => {
    setWaiting(true);
    const ok = await adHooks.offerRevive();
    setWaiting(false);
    if (ok && whaleRescue(b)) {
      setResult(null);
      persist(b);
    }
  };

  const double = async () => {
    if (!result || doubled.current) return;
    setWaiting(true);
    const ok = await adHooks.offerDoubleReward();
    setWaiting(false);
    if (!ok || doubled.current) return;
    doubled.current = true;
    const s = getSave();
    updateSave({ pearls: s.pearls + result.pearls, shells: s.shells + result.shells });
    sfx('coin');
    setResult({ ...result, doubled: true });
  };

  const reroll = async () => {
    setWaiting(true);
    const ok = await adHooks.offerReroll();
    setWaiting(false);
    if (ok && rerollBlessings(b)) {
      sfx('card');
      persist(b);
    }
  };

  /** Bỏ trận (chơi lại hoặc từ bỏ). Vực Thẳm vẫn được thưởng theo số sóng đã qua. */
  const discard = () => {
    const reward = level.endless && b.wave > 0 ? payEndless(b).patch : null;
    b.phase = 'lost'; // không cho lưu lại nữa
    updateSave({ ...reward, activeBattle: null });
  };

  return (
    <main className="screen battle" ref={root}>
      <canvas ref={canvas} className="scene field" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} />

      <header className="topbar hud-top">
        <button className="btn icon glass" aria-label={t('battle.pause')} onClick={() => setPaused(true)}>
          <PauseIcon />
        </button>
        <div className="hud-title">
          <h1>
            <FitText text={title} />
          </h1>
          <div className={`chips ${(level.zones?.length ?? 0) + Number(hud.tide !== 'none') > 2 ? 'tight' : ''}`}>
            {hud.tide !== 'none' && (
              <span className={`chip tide ${hud.tide}`}>
                <TideIcon up={hud.tide === 'high'} />
                <b>{t(`tide.${hud.tide}`)}</b>
              </span>
            )}
            {level.zones?.map(({ kind }) => (
              <button key={kind} className={`chip zone ${kind}`} data-zone={kind} aria-expanded={tip === kind} onClick={() => setTip(tip === kind ? null : kind)}>
                <b>{t(`zone.${kind}`)}</b>
              </button>
            ))}
          </div>
        </div>
        <div className="purse">
          <span key={shake?.what === 'poor' ? shake.id : 0} className={`pill ${shake?.what === 'poor' ? 'nope' : ''}`} aria-label={`${t('currency.pearls')}: ${hud.pearls}`}>
            <PearlIcon />
            <b>{number(hud.pearls)}</b>
          </span>
          <span className="pill" aria-label={`${t('currency.shells')}: ${save.shells}`}>
            <ShellIcon />
            <b>{number(save.shells)}</b>
          </span>
        </div>
      </header>

      <div className="stage" ref={area}>
        {tip && !(tip === 'intro' && (hud.wave > 0 || hud.phase !== 'prep')) && (
          <button className="stage-tip" data-tip={tip} onClick={() => setTip(null)}>
            <strong>{tip === 'intro' ? t(`stage.${stage}.name` as Key) : t(`zone.${tip}`)}</strong>
            <span>{tip === 'intro' ? t(`stage.${stage}.tip` as Key) : t(`zone.${tip}.tip`)}</span>
          </button>
        )}
        {hud.boss && (
          <div className="boss" data-shelled={hud.boss.shelled} data-inked={hud.boss.inked} data-phase={hud.boss.phase}>
            <FitText text={`${hud.boss.mutant ? `${t('enemy.mutant')} · ` : ''}${t(`enemy.${hud.boss.kind}` as Key)}`} />
            {hud.boss.armor !== null && (
              <span className="armor-row">
                {hud.boss.shelled || (hud.boss.kind !== 'emperor' && hud.boss.armor > 0) ? <ShieldIcon /> : <CrackIcon />}
                <span className="armor">
                  <i style={{ width: `${Math.max(0, hud.boss.armor)}%` }} />
                </span>
                {hud.boss.inked && <InkIcon />}
              </span>
            )}
            <span className="meter">
              <i style={{ width: `${Math.max(0, hud.boss.hp)}%` }} />
            </span>
          </div>
        )}
        {synergyBadges.length > 0 && (
          <div className="synergies">
            {synergyBadges.map((s) => (
              <button key={s.id} className={`badge ${s.have === 2 ? 'on' : ''}`} data-id={s.id} aria-label={`${t(`synergy.${s.id}`)} ${s.have}/2`} onClick={() => setBanner({ id: s.id, key: performance.now() })}>
                <span>
                  {s.needs.map((tag) => (
                    <span key={tag} className={tags.includes(tag) ? `have ${tag}` : 'miss'}>
                      <TagIcon tag={tag} />
                    </span>
                  ))}
                </span>
                <b>{s.have}/2</b>
              </button>
            ))}
          </div>
        )}
        {banner && (
          <div className={`synergy-banner ${active.includes(banner.id) ? 'on' : ''}`} key={banner.key} role="status">
            {SYNERGIES.find((s) => s.id === banner.id)!.needs.map((tag) => (
              <TagIcon key={tag} tag={tag} />
            ))}
            <strong>{t(`synergy.${banner.id}`)}</strong>
          </div>
        )}
      </div>

      <div className="dock">
        {items.length > 0 && (
          <div className="items" role="toolbar" aria-label={t('item.bar')}>
            {items.map((item) => (
              <button
                key={item}
                className={`item ${armed === item ? 'armed' : ''}`}
                data-item={item}
                aria-pressed={armed === item}
                aria-label={`${t(`item.${item}.name`)} ×${save.consumables[item]}`}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setAiming(false);
                  ui.current.aim = null;
                  select(null);
                  setArmed(armed === item ? null : item);
                }}
                onPointerMove={(e) => {
                  // Kéo thẳng từ nút vào ô hoặc sân.
                  if (e.buttons && !over(e.currentTarget, e) && item === 'hammer') ui.current.aim = point(e);
                }}
                onPointerUp={(e) => {
                  ui.current.aim = null;
                  if (!over(e.currentTarget, e) && over(area.current, e)) useOn(item, point(e));
                }}
              >
                <Thumb id={item} draw={(c, w, h) => paintItem(c, item, w / 2, h / 2 + 1, h * 0.95)} />
                <b>{save.consumables[item]}</b>
              </button>
            ))}
          </div>
        )}

        <div className="tabs" role="tablist" aria-label={t('staff.name')}>
          {(['vortex', 'shield'] as const).map((id) => (
            <button key={id} role="tab" aria-selected={skill === id} aria-label={t(`staff.${id}`)} className={`tab ${skill === id ? 'on' : ''}`} onClick={() => setSkill(id)}>
              {id === 'vortex' ? <VortexIcon /> : <ShieldIcon />}
            </button>
          ))}
        </div>
        <div className="controls">
          <button
            ref={summonBtn}
            key={shake?.what === 'full' || shake?.what === 'poor' ? shake.id : 'summon'}
            className={`btn ctl teal summon ${shake ? 'nope' : ''} ${hud.pearls < hud.cost ? 'dim' : ''}`}
            onClick={() => summon(b)}
          >
            <SummonIcon />
            <FitText text={t('battle.summon')} />
            <span className="price">
              <PearlIcon />
              {hud.cost}
            </span>
          </button>

          <div className="staff">
            <button
              className={`btn ctl violet charge ${charged ? 'ready' : ''} ${aiming ? 'aiming' : ''}`}
              style={{ '--charge': `${hud.charge}%` } as React.CSSProperties}
              aria-label={`${t('staff.name')} ${hud.charge}%`}
              onPointerDown={(e) => {
                if (!charged) return;
                setAiming(!aiming);
                ui.current.aim = null;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                // Kéo thẳng từ nút lên chiến trường.
                if (charged && e.buttons && !over(e.currentTarget, e)) {
                  setAiming(true);
                  ui.current.aim = point(e);
                }
              }}
              onPointerUp={(e) => {
                if (charged && !over(e.currentTarget, e) && over(area.current, e)) cast(point(e));
              }}
            >
              <span className="ring">{skill === 'vortex' ? <VortexIcon /> : <ShieldIcon />}</span>
              <FitText text={charged ? t(`staff.${skill}`) : `${hud.charge}%`} />
            </button>
          </div>

          {fighting ? (
            <button className="btn ctl gold speed" aria-label={t('battle.speed')} onClick={() => setSpeed(speed === 1 ? 2 : 1)}>
              <span className={speed === 1 ? 'on' : ''}>×1</span>
              <span className={speed === 2 ? 'on' : ''}>×2</span>
            </button>
          ) : (
            <button
              ref={launchBtn}
              className="btn ctl coral"
              disabled={hud.phase !== 'prep'}
              onClick={() => {
                if (ftue) finishFtue();
                startWave(b);
              }}
            >
              <LaunchIcon />
              <FitText text={t('battle.launch')} />
            </button>
          )}

          <button
            ref={recover}
            className={`btn ctl pale recover ${sellPrice !== null ? 'armed' : ''} ${shake?.what === 'full' ? 'nope' : ''}`}
            onClick={() => {
              if (selling !== null && sell(b, selling)) select(null);
            }}
          >
            <RecoverIcon />
            <FitText text={t('battle.recover')} />
            {sellPrice !== null && (
              <span className="price">
                <PearlIcon />+{sellPrice}
              </span>
            )}
          </button>
        </div>
      </div>

      {hand && (
        <>
          <FtueHand key={`${hand.step}`} at={hand.at} to={hand.to} />
          <button className="btn icon glass ftue-skip" style={{ left: hand.close.x - 22, top: hand.close.y - 22 }} aria-label={t('btn.close')} onClick={finishFtue}>
            <CloseIcon />
          </button>
        </>
      )}

      {blessReady && offers.length > 0 && (
        <div className="veil">
          <div className="modal card" role="dialog" aria-modal="true" aria-label={t('bless.title')}>
            <header>
              <h2>{t('bless.title')}</h2>
            </header>
            <div className="modal-body">
              {offers.map((id) => {
                const completes = synergiesOf([...blessings, id]).find((s) => !active.includes(s));
                return (
                  <button key={id} className={`blessing ${BLESSING[id].tag}`} data-id={id} onClick={() => chooseBlessing(b, id)}>
                    <span className="gem">
                      <TagIcon tag={BLESSING[id].tag} />
                    </span>
                    <span className="words">
                      <strong>{t(`bless.${id}.name`)}</strong>
                      <span>{t(`bless.${id}.desc`)}</span>
                      {completes && <em>★ {t(`synergy.${completes}`)}</em>}
                    </span>
                  </button>
                );
              })}
              {!HIDE_MOCK_MONETIZATION && hud.rerolled !== hud.wave && (
                <button className="btn violet wide" data-act="reroll" disabled={waiting} onClick={reroll}>
                  <VideoIcon />
                  {t('ad.reroll')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {paused && !result && (
        <PauseModal
          onResume={() => setPaused(false)}
          onRestart={() => {
            discard();
            onPlay(stage);
          }}
          onMap={() => {
            persist(b);
            onMap();
          }}
          onHome={() => {
            persist(b);
            onHome();
          }}
          onAbandon={() => {
            discard();
            onMap();
          }}
        />
      )}

      {result && (
        <div className="veil">
          <div className={`modal card ocean result ${result.won ? 'won' : 'lost'}`} role="dialog" aria-modal="true" aria-label={t(result.endless ? 'endless.over' : result.won ? 'battle.win' : 'battle.lose')}>
            <header>
              <h2>
                <FitText text={t(result.endless ? 'endless.over' : result.won ? 'battle.win' : 'battle.lose')} />
              </h2>
            </header>
            <div className="modal-body">
              {result.endless ? (
                <dl className="record">
                  <div>
                    <dt>{t('endless.reached')}</dt>
                    <dd>{number(result.endless.wave)}</dd>
                  </div>
                  <div>
                    <dt>{t('endless.best')}</dt>
                    <dd>{number(result.endless.best)}</dd>
                  </div>
                </dl>
              ) : (
                <div className="big-stars" aria-label={`${result.stars}/3`}>
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={n <= result.stars ? 'on' : ''}>
                      ★
                    </span>
                  ))}
                </div>
              )}
              <div className="rewards">
                <span className="pill">
                  <PearlIcon />
                  <b>+{result.pearls * (result.doubled ? 2 : 1)}</b>
                </span>
                {result.shells > 0 && (
                  <span className="pill">
                    <ShellIcon />
                    <b>+{result.shells * (result.doubled ? 2 : 1)}</b>
                  </span>
                )}
              </div>
              {!HIDE_MOCK_MONETIZATION && !result.won && !hud.whaled && (
                <button className="btn teal wide stack" data-act="whale" disabled={waiting} onClick={rescue}>
                  <span>
                    <VideoIcon />
                    {t('ad.whale')}
                  </span>
                  <small>{t('ad.whaleDesc')}</small>
                </button>
              )}
              {!HIDE_MOCK_MONETIZATION && (result.won || result.endless) && result.pearls + result.shells > 0 && !doubled.current && (
                <button className="btn violet wide" data-act="double" disabled={waiting} onClick={double}>
                  <VideoIcon />
                  {t('ad.double')}
                  <b>×2</b>
                </button>
              )}
              {result.doubled && <p className="notice">{t('ad.doubled')}</p>}
              {result.won && levelById(next) && (
                <button className="btn gold wide primary" data-act="next" onClick={() => leave(() => onPlay(next))}>
                  <LaunchIcon />
                  <FitText text={t(next === 'endless' ? 'endless.short' : 'battle.next')} />
                </button>
              )}
              <div className="tiles">
                <button className={`btn stack tile ${result.won ? 'teal' : 'coral'}`} data-act="retry" onClick={() => leave(() => onPlay(stage))}>
                  <RestartIcon />
                  <FitText text={t('battle.retry')} />
                </button>
                <button className="btn violet stack tile" data-act="map" onClick={() => leave(onMap)}>
                  <MapIcon />
                  <FitText text={t('btn.map')} />
                </button>
                <button className="btn pale stack tile" data-act="home" onClick={() => leave(onHome)}>
                  <HomeIcon />
                  <FitText text={t('btn.home')} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
