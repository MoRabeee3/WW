import { home, players, roles, settingsScreen, info } from './setup.js';
import { gameScreen } from './game.js';
import { loadPrefs } from './state.js';
import * as narrator from './narrator.js';

const SCREENS = { home, players, roles, settings: settingsScreen, info, game: gameScreen };
const view = document.getElementById('view');

export const nav = {
  stack: [],
  current() { return this.stack[this.stack.length - 1]; },
  go(name) { this.stack.push(name); draw(); },
  back() { if (this.stack.length > 1) this.stack.pop(); draw(); },
  reset(name = 'home') { this.stack = name === 'home' ? ['home'] : ['home', name]; draw(); },
};

function draw() {
  const name = nav.current();
  view.className = `screen screen-${name}`;
  view.classList.remove('enter');
  void view.offsetWidth;
  view.classList.add('enter');
  SCREENS[name](view, nav);
}

narrator.setEnabled(loadPrefs().settings.narration);
nav.reset('home');

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
