import { home, players, roles, settingsScreen, info } from './setup.js';
import { gameScreen } from './game.js';
import { loadPrefs } from './state.js';
import * as narrator from './narrator.js';

const SCREENS = { home, players, roles, settings: settingsScreen, info, game: gameScreen };
const view = document.getElementById('view');

// Screen stack. Every method is a plain function, so it can be passed as a callback.
// The browser history mirrors the stack, so the iPhone swipe-back gesture also works.
let stack = ['home'];

function draw() {
  const name = stack[stack.length - 1];
  view.className = `screen screen-${name}`;
  view.classList.remove('enter');
  void view.offsetWidth;
  view.classList.add('enter');
  SCREENS[name](view, nav);
}

export const nav = {
  current: () => stack[stack.length - 1],
  go: (name) => {
    stack.push(name);
    history.pushState({ depth: stack.length }, '');
    draw();
  },
  back: () => {
    if (stack.length > 1) history.back();
    else draw();
  },
  reset: (name = 'home') => {
    stack = name === 'home' ? ['home'] : ['home', name];
    history.replaceState({ depth: stack.length }, '');
    draw();
  },
};

window.addEventListener('popstate', () => {
  // Leaving the game screen with a swipe is fine: the game is saved and Resume brings it back.
  if (stack.length > 1) stack.pop();
  narrator.stop();
  draw();
});

narrator.setEnabled(loadPrefs().settings.narration);
history.replaceState({ depth: 1 }, '');
draw();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
