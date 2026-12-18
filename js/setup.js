// Screens before the game starts: home, players, roles, settings, role guide.

import { h, mount, button, topBar, toggle, modal, teamClass } from './ui.js';
import { ROLES, GROUPS, TEAM_NAMES, allowedCounts, suggestedRoles, balance, validateSetup } from './roles.js';
import { t, RULES_SUMMARY } from './text.js';
import { loadPrefs, updatePrefs, loadGame, saveGame } from './state.js';
import { createGame } from './rules.js';
import * as narrator from './narrator.js';

// ---------- home ----------

export function home(root, nav) {
  const saved = loadGame();
  mount(root,
    h('div', { class: 'home-hero' },
      h('div', { class: 'moon', 'aria-hidden': 'true' }),
      h('h1', {}, t('appTitle')),
      h('p', { class: 'subtitle' }, t('appSubtitle'))),
    h('div', { class: 'actions' },
      saved ? button(t('resumeGame'), () => nav.go('game'), 'primary') : null,
      button(t('newGame'), () => nav.go('players'), saved ? '' : 'primary'),
      h('div', { class: 'actions-row' },
        button(t('rolesInfo'), () => nav.go('info')),
        button(t('settings'), () => nav.go('settings')))),
  );
}

// ---------- players ----------

export function players(root, nav) {
  let names = [...loadPrefs().names];
  const save = () => updatePrefs({ names });

  const input = h('input', {
    class: 'text-input', type: 'text', placeholder: 'Player name', maxlength: 20,
    autocapitalize: 'words', autocomplete: 'off', enterkeyhint: 'done',
    onKeydown: (e) => { if (e.key === 'Enter') add(); },
  });
  const list = h('ol', { class: 'name-list' });
  const count = h('span');
  const next = button('', () => nav.go('roles'), 'primary');
  const warn = h('p', { class: 'warn' });

  function add() {
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) return;
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) {
      warn.textContent = `${name} is already in the list.`;
      return;
    }
    if (names.length >= 20) {
      warn.textContent = 'The game supports up to 20 players.';
      return;
    }
    names.push(name);
    input.value = '';
    save();
    draw();
    input.focus();
  }

  function move(i, d) {
    const j = i + d;
    if (j < 0 || j >= names.length) return;
    [names[i], names[j]] = [names[j], names[i]];
    save();
    draw();
  }

  function draw() {
    warn.textContent = '';
    list.replaceChildren(...names.map((n, i) => h('li', { class: 'name-row' },
      h('span', { class: 'seat' }, i + 1),
      h('span', { class: 'name' }, n),
      h('button', { class: 'mini', 'aria-label': 'Move up', onClick: () => move(i, -1), disabled: i === 0 || null }, '↑'),
      h('button', { class: 'mini', 'aria-label': 'Move down', onClick: () => move(i, 1), disabled: i === names.length - 1 || null }, '↓'),
      h('button', { class: 'mini danger', 'aria-label': 'Remove', onClick: () => { names.splice(i, 1); save(); draw(); } }, '✕'),
    )));
    count.textContent = `${names.length} player${names.length === 1 ? '' : 's'}`;
    next.textContent = names.length < 5 ? `Add at least ${5 - names.length} more` : 'Next: choose roles';
    next.disabled = names.length < 5;
  }

  mount(root,
    topBar(t('playersTitle'), { onBack: nav.back, right: count }),
    h('div', { class: 'content' },
      h('p', { class: 'hint' }, 'Add names in seating order, going clockwise around the table. Some roles depend on who sits next to whom.'),
      h('div', { class: 'add-row' }, input, button('Add', add, 'primary small')),
      warn,
      list,
      names.length ? null : h('p', { class: 'placeholder' }, 'No players yet.')),
    h('footer', { class: 'footer' }, next),
  );
  draw();
}

// ---------- roles ----------

export function roleCard(id, { large = false } = {}) {
  const r = ROLES[id];
  return h('div', { class: `role-card ${teamClass(r.team)} ${large ? 'large' : ''}` },
    h('div', { class: 'role-icon' }, r.icon),
    h('div', { class: 'role-name' }, r.name),
    h('div', { class: 'team-chip' }, TEAM_NAMES[r.team]),
    h('p', { class: 'role-desc' }, r.desc));
}

export function showRoleInfo(id) {
  modal(roleCard(id, { large: true }));
}

export function roles(root, nav) {
  const prefs = loadPrefs();
  const n = prefs.names.length;
  let counts = { ...(prefs.roleCounts || suggestedRoles(n)) };
  let settings = { ...prefs.settings };
  const save = () => updatePrefs({ roleCounts: counts, settings });

  const summary = h('div', { class: 'summary' });
  const meter = h('div', { class: 'meter' }, h('div', { class: 'meter-fill' }));
  const problems = h('div', { class: 'problems' });
  const start = button('Deal roles', startGame, 'primary');
  const groupsEl = h('div');

  function setCount(id, value) {
    if (value) counts[id] = value; else delete counts[id];
    save();
    draw();
  }

  function stepper(id) {
    const opts = allowedCounts(id);
    const cur = counts[id] || 0;
    const i = opts.indexOf(cur);
    if (ROLES[id].max === 1) {
      return h('button', { class: `pill ${cur ? 'on' : ''}`, onClick: () => setCount(id, cur ? 0 : 1) }, cur ? 'In' : 'Add');
    }
    return h('div', { class: 'stepper' },
      h('button', { class: 'mini', disabled: i <= 0 || null, onClick: () => setCount(id, opts[i - 1]) }, '−'),
      h('span', { class: 'count' }, cur),
      h('button', { class: 'mini', disabled: i >= opts.length - 1 || null, onClick: () => setCount(id, opts[i + 1]) }, '+'));
  }

  function draw() {
    const special = Object.entries(counts).reduce((s, [, v]) => s + v, 0);
    const villagers = Math.max(0, n - special);
    const score = balance(counts, n);
    const verdict = score > 6 ? 'Easy for the village' : score < -6 ? 'Hard for the village' : 'Balanced';
    summary.replaceChildren(
      h('div', {}, h('strong', {}, n), ' players'),
      h('div', {}, h('strong', {}, special), ' special roles'),
      h('div', {}, h('strong', {}, villagers), ' villagers'));
    const pct = Math.max(0, Math.min(100, 50 + score * 3));
    meter.firstChild.style.width = `${pct}%`;
    meter.dataset.label = `${verdict} (${score > 0 ? '+' : ''}${score})`;

    const list = validateSetup(counts, n);
    problems.replaceChildren(...list.map((p) => h('p', { class: 'warn' }, p)));
    start.disabled = list.length > 0;

    groupsEl.replaceChildren(...GROUPS.map((grp) => h('section', { class: 'group' },
      h('h3', {}, grp.name),
      ...Object.entries(ROLES)
        .filter(([id, r]) => r.group === grp.id && id !== 'villager')
        .map(([id, r]) => h('div', { class: `role-row ${teamClass(r.team)} ${counts[id] ? 'picked' : ''}` },
          h('button', { class: 'role-row-main', onClick: () => showRoleInfo(id) },
            h('span', { class: 'role-row-icon' }, r.icon),
            h('span', { class: 'role-row-text' }, h('span', {}, r.name), h('small', {}, TEAM_NAMES[r.team]))),
          stepper(id))))));
  }

  function startGame() {
    const g = createGame({ names: prefs.names, roleCounts: counts, settings });
    saveGame(g);
    narrator.setEnabled(settings.narration);
    nav.reset('game');
  }

  mount(root,
    topBar(t('rolesTitle'), { onBack: nav.back, right: button('Suggest', () => { counts = suggestedRoles(n); save(); draw(); }, 'small') }),
    h('div', { class: 'content' },
      summary,
      meter,
      h('p', { class: 'hint' }, 'Tap a role to read what it does. Empty seats become Villagers.'),
      groupsEl,
      h('section', { class: 'group' },
        h('h3', {}, 'Options'),
        toggle('Elect a Mayor on day 1', settings.electMayor, (v) => { settings.electMayor = v; save(); },
          'The Mayor\'s vote counts twice and breaks ties. When the Mayor dies, they pick the next one.'))),
    h('footer', { class: 'footer' }, problems, start),
  );
  draw();
}

// ---------- settings ----------

export function settingsScreen(root, nav) {
  let { settings } = loadPrefs();
  const save = () => {
    updatePrefs({ settings });
    narrator.setEnabled(settings.narration);
    const g = loadGame();
    if (g) { g.settings = { ...g.settings, ...settings }; saveGame(g); }
  };
  const timer = h('select', { class: 'select', onChange: (e) => { settings.timerMinutes = Number(e.target.value); save(); } },
    ...[0, 1, 2, 3, 4, 5, 7, 10].map((m) => h('option', { value: m, selected: settings.timerMinutes === m || null }, m ? `${m} min` : 'Off')));

  mount(root,
    topBar(t('settings'), { onBack: nav.back }),
    h('div', { class: 'content' },
      h('section', { class: 'group' },
        toggle('Spoken narration', settings.narration, (v) => { settings.narration = v; save(); },
          narrator.supported() ? 'The phone reads the night out loud.' : 'This browser cannot speak.'),
        button('Test the voice', () => { narrator.setEnabled(true); narrator.unlock(); narrator.say('Night falls. Everyone, close your eyes.'); }, 'small'),
        toggle('Show roles of dead players', settings.revealRoles, (v) => { settings.revealRoles = v; save(); },
          'When someone dies, everyone sees what they were.'),
        h('label', { class: 'row' }, h('span', { class: 'row-main' }, h('span', {}, 'Discussion timer'), h('small', {}, 'A countdown during the day.')), timer)),
      h('p', { class: 'hint' }, 'Tip: in Safari, tap Share, then Add to Home Screen. The game then opens full screen and works without internet.')),
  );
}

// ---------- role guide ----------

export function info(root, nav) {
  mount(root,
    topBar(t('rolesInfo'), { onBack: nav.back }),
    h('div', { class: 'content' },
      h('section', { class: 'group' },
        h('h3', {}, 'How to play'),
        h('ol', { class: 'rules' }, ...RULES_SUMMARY.map((r) => h('li', {}, r)))),
      ...GROUPS.map((grp) => h('section', { class: 'group' },
        h('h3', {}, grp.name),
        ...Object.keys(ROLES).filter((id) => ROLES[id].group === grp.id).map((id) => roleCard(id)))),
      h('section', { class: 'group' },
        h('h3', {}, 'Mayor'),
        h('p', { class: 'hint' }, 'Not a card. If turned on, the village elects a Mayor on day 1. The Mayor\'s vote counts twice and breaks ties. When the Mayor dies, they pick the next one.'))),
  );
}
