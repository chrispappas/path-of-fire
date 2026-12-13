import { render } from 'preact';
import { App } from './ui/App';
import { startGamepad } from './ui/gamepad';
import './styles.css';

render(<App />, document.getElementById('app')!);
startGamepad();

// Dev only: poke the game from the browser console, e.g. PF.S.step, PF.battle('clawface').
if (import.meta.env.DEV) {
  void Promise.all([import('./game/state'), import('./game/battle'), import('./game/hunt'), import('./game/story/talk'), import('./game/story/scenes'), import('./game/engine')])
    .then(([state, b, h, t, sc, e]) => Object.assign(window, { PF: { ...state, ...b, ...h, ...t, ...sc, ...e } }));
}
