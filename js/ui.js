// Small DOM helpers shared by every screen.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function mount(root, ...children) {
  root.replaceChildren(...children.flat(Infinity).filter(Boolean));
  root.scrollTop = 0;
  window.scrollTo(0, 0);
}

export function button(label, onClick, cls = '') {
  return h('button', { class: `btn ${cls}`.trim(), onClick }, label);
}

export function topBar(title, { onBack, right } = {}) {
  return h('header', { class: 'bar' },
    onBack ? h('button', { class: 'icon-btn', 'aria-label': 'Back', onClick: onBack }, '‹') : h('span', { class: 'bar-pad' }),
    h('h2', {}, title),
    right || h('span', { class: 'bar-pad' }),
  );
}

// A grid of player names. Tap to select, up to `count`.
export function playerPicker({ options, count = 1, selected = [], onChange, labels = {} }) {
  const chosen = [...selected];
  const grid = h('div', { class: 'picker' });
  const draw = () => {
    grid.replaceChildren(...options.map((p) => {
      const on = chosen.includes(p.id);
      return h('button', {
        class: `pick ${on ? 'on' : ''}`,
        onClick: () => {
          if (on) chosen.splice(chosen.indexOf(p.id), 1);
          else {
            if (count === 1) chosen.length = 0;
            else if (chosen.length >= count) chosen.shift();
            chosen.push(p.id);
          }
          draw();
          onChange?.([...chosen]);
        },
      }, p.name, labels[p.id] ? h('small', {}, labels[p.id]) : null);
    }));
  };
  draw();
  return grid;
}

export function toggle(label, checked, onChange, hint) {
  const input = h('input', { type: 'checkbox', checked: checked || null, onChange: (e) => onChange(e.target.checked) });
  return h('label', { class: 'row toggle' },
    h('span', { class: 'row-main' }, h('span', {}, label), hint ? h('small', {}, hint) : null),
    input, h('span', { class: 'switch' }));
}

export function modal(content, { onClose } = {}) {
  const close = () => { overlay.remove(); onClose?.(); };
  const overlay = h('div', { class: 'overlay', onClick: (e) => { if (e.target === overlay) close(); } },
    h('div', { class: 'sheet' }, content, button('Close', close)));
  document.body.append(overlay);
  return close;
}

export function confirmBox(message, yesLabel, onYes) {
  let close;
  const content = h('div', {}, h('p', { class: 'sheet-text' }, message), button(yesLabel, () => { close(); onYes(); }, 'danger'));
  close = modal(content);
}

export function teamClass(team) {
  return { village: 'team-village', wolves: 'team-wolves', solo: 'team-solo' }[team] || '';
}
