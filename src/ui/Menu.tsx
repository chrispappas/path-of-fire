// The lore book (cats, places and words), player stats, and the end-of-book screen.
import { useEffect, useRef, useState } from 'preact/hooks';
import { CATS } from '../game/data/cats';
import { MOVES } from '../game/data/combat';
import { HUNT_SKILLS } from '../game/data/hunting';
import { LORE } from '../game/data/lore';
import { catName } from '../game/progress';
import { book2 } from '../game/story/book2/ch1';
import { book3 } from '../game/story/book3/ch1';
import { book4 } from '../game/story/book4/ch1';
import { book5 } from '../game/story/book5';
import { book6 } from '../game/story/book6';
import { SEASON_NAME } from '../game/seasons';
import { seasonOf } from '../game/story/steps';
import { catSpr } from '../game/sprites';
import { S, wipe } from '../game/state';
import { settings, type StickSide } from './settings';
import { store, type MenuTab } from './store';

const TABS: [MenuTab, string][] = [['cats', 'Cats'], ['lore', 'Places & words'], ['stats', 'Your stats'], ['settings', 'Settings']];
const standing = () => { const st = S.trust + S.friend; return st >= 4 ? 'Trusted' : st >= 2 ? 'Respected' : 'Newcomer'; };
const close = () => store.set({ menu: null });

function Portrait({ pal, on }: { pal: string; on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, 16, 12);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(catSpr(pal, 0, false), 0, 0);
    if (!on) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#222'; g.fillRect(0, 0, 16, 12); }
  }, [pal, on]);
  return <canvas ref={ref} width={16} height={12} />;
}

function End() {
  const st = S.trust + S.friend;
  return <div>
    <h1>{S.step >= 542 ? 'The Darkest Hour' : S.step >= 435 ? 'A Dangerous Path' : S.step >= 342 ? 'Rising Storm' : S.step >= 244 ? 'Forest of Secrets' : S.step >= 154 ? 'Fire and Ice' : 'Fireheart'}</h1>
    <p>{S.step >= 542
      ? 'You have finished Book 6. Tigerstar is gone, BloodClan has fled, and the four Clans live on. Firestar, leader of ThunderClan, has kept his promise to Bluestar.'
      : S.step >= 435
      ? 'You have finished Book 5. The pack is gone, and Bluestar has gone to hunt with StarClan. ThunderClan is yours to lead now, Fireheart.'
      : S.step >= 342
      ? 'You have finished Book 4. The forest burned and grew back, Yellowfang walks with StarClan, and ShadowClan has a new leader with amber eyes. Tigerstar is coming.'
      : S.step >= 244
      ? 'You have finished Book 3. Tigerclaw’s secret is out and he is gone from ThunderClan, and you, once a kittypet called Rusty, are now Clan deputy. But the forest has not seen the last of him.'
      : S.step >= 154
      ? 'You have finished Book 2. WindClan is home, Cinderpaw has found her path, and you have seen the darkness in Tigerclaw’s heart.'
      : 'You have finished the first part of the story. Rusty the kittypet is gone. In his place stands Fireheart, warrior of ThunderClan.'}</p>
    <p>{st >= 4 ? 'Bluestar trusts you deeply, Graystripe would follow you anywhere, and even Yellowfang has a soft spot for you (not that she’d admit it).'
      : st >= 2 ? 'Your Clanmates are starting to forget you were ever a kittypet. Most of them, anyway.'
      : 'Some cats still whisper “kittypet” behind your back. You’ll prove them wrong.'}</p>
    {S.step >= 435 && S.step < 500 && <button class="btn" onClick={() => { void book6(); }}>Begin Book 6: <i>The Darkest Hour</i></button>}
    {S.step >= 342 && S.step < 400 && <button class="btn" onClick={() => { void book5(); }}>Begin Book 5: <i>A Dangerous Path</i></button>}
    {S.step >= 244 && S.step < 300 && <button class="btn" onClick={() => { void book4(); }}>Begin Book 4: <i>Rising Storm</i></button>}
    {S.step >= 154 && S.step < 200 && <button class="btn" onClick={() => { void book3(); }}>Begin Book 3: <i>Forest of Secrets</i></button>}
    {S.step < 100 && <button class="btn" onClick={() => { void book2(); }}>Begin Book 2: <i>Fire and Ice</i></button>}
    <button class="btn" onClick={close}>Keep exploring camp</button>
  </div>;
}

function Stats() {
  const [sure, setSure] = useState(false);
  const rows: [string, string | number][] = [['Name', S.name], ['Season', SEASON_NAME[seasonOf()]], ['Level', S.lvl], ['Experience', `${S.xp}/${S.lvl * 20}`], ['Health', S.max],
    ['Strength', S.str], ['Speed', S.agi], ['Toughness', S.def], ['Herbs', S.herbs], ['Clan standing', standing()]];
  return <div>
    <div class="stat">{rows.map(([a, b]) => <div key={a}>{a}<b>{b}</b></div>)}</div>
    <h2>Battle moves</h2>
    {S.moves.map((m) => <p key={m}>{MOVES[m]!.n}: {MOVES[m]!.d}</p>)}
    <h2>Hunting skills</h2>
    {HUNT_SKILLS.map((k) => (S.skills.includes(k.id) ? <p key={k.id}>{k.n}: {k.d}</p> : <p key={k.id} class="small">Level {k.lvl}: not learned yet</p>))}
    <div class="row" style={{ marginTop: '16px' }}>
      <button class="btn" onClick={() => { if (!sure) setSure(true); else { wipe(); location.reload(); } }}>
        {sure ? 'Tap again to erase your progress' : 'Start a new game'}
      </button>
    </div>
  </div>;
}

function Settings() {
  const opts: [StickSide, string][] = [['left', 'Left'], ['right', 'Right'], ['off', 'Off']];
  return <div>
    <h2>Joystick</h2>
    <p class="small">An on-screen stick for walking with your thumb. You can still tap anywhere to walk there.</p>
    <div class="tabs">{opts.map(([v, n]) => <button key={v} class="btn" aria-pressed={settings.stick === v} onClick={() => settings.setStick(v)}>{n}</button>)}</div>
    {!import.meta.env.DEV && <>
      <h2>Chapter picker</h2>
      <p class="small">A toolbar under the game for jumping to any chapter or step. Handy for replaying a favourite scene. Jumping changes your save.</p>
      <div class="tabs">{([[true, 'On'], [false, 'Off']] as const).map(([v, n]) => <button key={n} class="btn" aria-pressed={settings.dev === v} onClick={() => settings.setDev(v)}>{n}</button>)}</div>
    </>}
  </div>;
}

export function Menu({ tab }: { tab: MenuTab }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  return (
    <div class="ov"><div class="inner">
      <div class="row" style={{ justifyContent: 'space-between' }}><h2>Clan lore</h2><button class="btn" onClick={close}>Back to the forest</button></div>
      <div class="tabs">{TABS.map(([k, n]) => <button key={k} class="btn" aria-pressed={k === tab} onClick={() => store.set({ menu: k })}>{n}</button>)}</div>
      {tab === 'end' && <End />}
      {tab === 'stats' && <Stats />}
      {tab === 'settings' && <Settings />}
      {tab === 'cats' && <div class="cards">{Object.keys(CATS).filter((k) => CATS[k]!.d).map((k) => {
        const on = !!S.codex[k];
        return <div key={k} class={'card' + (on ? '' : ' lock')}>
          <Portrait pal={CATS[k]!.pal} on={on} />
          <div><b>{on ? catName(k) : '???'}</b><p>{on ? CATS[k]!.d : 'You haven’t met this cat yet.'}</p></div>
        </div>;
      })}</div>}
      {tab === 'lore' && <div class="cards">{Object.keys(LORE).map((k) => {
        const on = !!S.lore[k];
        return <div key={k} class={'card' + (on ? '' : ' lock')}><div><b>{on ? LORE[k]![0] : '???'}</b><p>{on ? LORE[k]![1] : 'Not discovered yet.'}</p></div></div>;
      })}</div>}
    </div></div>
  );
}
