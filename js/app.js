import { t } from './text.js';

const history = [];

export function show(name, { push = true } = {}) {
  const current = document.querySelector('.screen.active');
  const next = document.querySelector(`.screen[data-screen="${name}"]`);
  if (!next) return;
  if (current && push) history.push(current.dataset.screen);
  current?.classList.remove('active');
  next.classList.add('active');
  window.scrollTo(0, 0);
}

export function back() {
  const prev = history.pop() ?? 'home';
  show(prev, { push: false });
}

function fillText(root = document) {
  root.querySelectorAll('[data-text]').forEach((el) => {
    el.textContent = t(el.dataset.text);
  });
}

function onTap(e) {
  const go = e.target.closest('[data-go]');
  if (go) return show(go.dataset.go);
  if (e.target.closest('[data-back]')) return back();
}

fillText();
document.addEventListener('click', onTap);
show('home', { push: false });
