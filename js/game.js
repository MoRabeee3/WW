// The game itself. The current screen is stored in g.stage, so a game can be resumed
// exactly where it stopped.

import { h, mount, button, playerPicker, modal, confirmBox, toggle, teamClass } from './ui.js';
import { ROLES, TEAM_NAMES } from './roles.js';
import * as R from './rules.js';
import { STEP_TEXT, SAY, WIN_TEXT, newsText } from './text.js';
import { loadGame, saveGame, clearGame, loadPrefs, updatePrefs } from './state.js';
import * as narrator from './narrator.js';
import { roleCard } from './setup.js';

let g = null;
let root = null;
let nav = null;
let timers = [];

export function gameScreen(r, n) {
  root = r;
  nav = n;
  g = loadGame();
  if (!g) { nav.reset('home'); return; }
  narrator.setEnabled(g.settings.narration);
  keepAwake();
  render();
}

// ---------- plumbing ----------

function save() { saveGame(g); }

function setStage(stage) {
  g.stage = stage;
  save();
  render();
}

function later(fn, ms) { timers.push(setTimeout(() => { if (nav.current() === 'game') fn(); }, ms)); }
function every(fn, ms) { timers.push(setInterval(fn, ms)); }
function clearTimers() { timers.forEach((x) => { clearTimeout(x); clearInterval(x); }); timers = []; }

const VIEWS = { reveal, nightIntro, step, turn, news, pending, mayor, day, power, vote, direct, voteResult, over };

function render() {
  clearTimers();
  if (nav.current() !== 'game') return;
  const s = g.stage;
  mount(root, VIEWS[s.type](s));
}

const name = (id) => R.player(g, id).name;
const names = (ids) => ids.map(name).join(', ');

function header(title, { menu = true, sub } = {}) {
  return h('header', { class: 'bar game-bar' },
    h('span', { class: 'bar-pad' }),
    h('div', { class: 'bar-title' }, h('h2', {}, title), sub ? h('small', {}, sub) : null),
    menu ? h('button', { class: 'icon-btn menu-btn', 'aria-label': 'Menu', onClick: openMenu }, '⋯') : h('span', { class: 'bar-pad' }));
}

function footer(...children) {
  return h('footer', { class: 'footer' }, ...children);
}

let wakeLock = null;
async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && g && g.phase !== 'over' && nav?.current() === 'game') keepAwake();
});

// ---------- menu ----------

function statusBadges(p) {
  const b = [];
  if (g.mayorId === p.id) b.push('🎖️ Mayor');
  if ((g.silenced || []).includes(p.id)) b.push('🤫 Silenced');
  if (p.idiotRevealed) b.push('🤪 Village Idiot, no vote');
  if (p.princeUsed) b.push('🤴 Prince');
  if (p.mayorRevealed) b.push('🎖️ Mayor, 2 votes');
  if (p.priestRevealed) b.push('✝️ Priest');
  if (p.gunnerRevealed) b.push(`🔫 Gunner, ${p.bullets ?? 0} bullet${p.bullets === 1 ? '' : 's'} left`);
  return b;
}

function openMenu() {
  let close;
  const list = h('ul', { class: 'status-list' }, ...g.players.map((p) => h('li', { class: p.alive ? '' : 'dead' },
    h('span', { class: 'name' }, p.name),
    h('small', {}, [
      p.alive ? 'Alive' : 'Dead',
      ...statusBadges(p),
    ].join(' · ')))));
  const content = h('div', {},
    h('h3', { class: 'sheet-title' }, 'Players'),
    list,
    toggle('Spoken narration', g.settings.narration, (v) => {
      g.settings.narration = v;
      narrator.setEnabled(v);
      updatePrefs({ settings: { ...loadPrefs().settings, narration: v } });
      save();
    }),
    button('Go to home screen (game is saved)', () => { close(); clearTimers(); narrator.stop(); nav.reset('home'); }),
    button('End this game', () => { close(); confirmBox('End the game for everyone? This cannot be undone.', 'End game', () => { clearTimers(); narrator.stop(); clearGame(); nav.reset('home'); }); }, 'danger'));
  close = modal(content);
}

// ---------- role reveal ----------

function reveal(s) {
  const p = g.players[s.index];
  const last = s.index === g.players.length - 1;
  const progress = h('p', { class: 'progress' }, `Player ${s.index + 1} of ${g.players.length}`);

  if (!s.open) {
    return [
      header('Your roles'),
      h('div', { class: 'center-stage' },
        progress,
        h('p', { class: 'big-label' }, 'Pass the phone to'),
        h('p', { class: 'big-name' }, p.name),
        h('p', { class: 'hint' }, 'Nobody else should look at the screen.')),
      footer(button(`I am ${p.name}`, () => setStage({ ...s, open: true }), 'primary')),
    ];
  }

  let seen = !!s.seen;
  const done = button('Done, hide my role', () => {
    if (last) setStage({ type: 'nightIntro' });
    else setStage({ type: 'reveal', index: s.index + 1, open: false });
  }, 'primary');
  done.disabled = !seen;

  const card = h('div', { class: 'reveal-card' }, roleCard(p.role, { large: true }));
  const label = h('span', { class: 'hold-label' }, '👆', h('br'), 'Press and hold here to see your role');
  const pad = h('div', { class: 'hold-pad' }, label, card);
  const showCard = (e) => {
    e.preventDefault();
    pad.classList.add('pressed');
    if (!seen) { seen = true; done.disabled = false; g.stage.seen = true; save(); }
  };
  const hideCard = () => pad.classList.remove('pressed');
  pad.addEventListener('pointerdown', showCard);
  ['pointerup', 'pointercancel'].forEach((ev) => pad.addEventListener(ev, hideCard));
  pad.addEventListener('contextmenu', (e) => e.preventDefault());

  return [
    header(p.name, { sub: 'Your secret role' }),
    h('div', { class: 'center-stage reveal-stage' }, progress, pad),
    footer(h('p', { class: 'hint' }, 'Remember your role, then hand the phone on.'), done),
  ];
}

// ---------- night ----------

function nightIntro() {
  const n = g.night + 1;
  if (g.settings.nightStyle === 'pass') {
    return [
      header(`Night ${n}`),
      h('div', { class: 'center-stage night-sky' },
        h('div', { class: 'moon small', 'aria-hidden': 'true' }),
        h('p', { class: 'big-label' }, 'Night falls.'),
        h('p', { class: 'hint' }, 'Pass the phone around the table. Everyone takes a turn, even with nothing to do, so nobody can tell who has a power.')),
      footer(button('Start the night', () => {
        narrator.unlock();
        narrator.chime('night');
        narrator.say(`Night ${n}. Pass the phone around.`);
        startPassNight(g);
        render();
      }, 'primary')),
    ];
  }
  return [
    header(`Night ${n}`),
    h('div', { class: 'center-stage night-sky' },
      h('div', { class: 'moon small', 'aria-hidden': 'true' }),
      h('p', { class: 'big-label' }, 'Everyone, close your eyes.'),
      h('p', { class: 'hint' }, 'Put the phone in the middle of the table, screen up. When your role is called, open your eyes, take the phone, make your choice and put it back.')),
    footer(button('Start the night', () => {
      narrator.unlock();
      narrator.chime('night');
      narrator.say(SAY.nightFalls(n));
      R.startNight(g);
      setStage({ type: 'step-wait', index: -1 });
    }, 'primary')),
  ];
}

function enterStep(index) {
  if (index >= g.nightSteps.length) return endNight();
  const id = g.nightSteps[index];
  const fake = !R.isStepActive(g, id);
  narrator.say(STEP_TEXT[id].wake);
  setStage({ type: 'step', index, id, fake, open: false, result: null });
}

function finishStep(s) {
  narrator.say(STEP_TEXT[s.id].sleep);
  setStage({ type: 'step-wait', index: s.index });
}

VIEWS['step-wait'] = (s) => {
  later(() => enterStep(s.index + 1), 2500);
  return [header(`Night ${g.night}`, { menu: false }), h('div', { class: 'center-stage night-sky' }, h('p', { class: 'big-label' }, 'Close your eyes.'), h('div', { class: 'dots' }, h('i'), h('i'), h('i')))];
};

function step(s) {
  const txt = STEP_TEXT[s.id];
  const top = header(`Night ${g.night}`, { menu: false });
  const title = h('div', { class: 'step-title' }, h('div', { class: 'step-icon' }, txt.icon), h('h2', {}, txt.title));
  const wakeLine = `${txt.wake.split('.')[0]}.`;

  if (s.fake) {
    // Nobody can act. Wait a random time so the timing gives nothing away.
    later(() => finishStep(s), 6000 + Math.random() * 6000);
    return [top, h('div', { class: 'center-stage night-sky' }, title, h('p', { class: 'big-label' }, wakeLine), h('div', { class: 'dots' }, h('i'), h('i'), h('i')))];
  }

  if (!s.open) {
    return [top,
      h('div', { class: 'center-stage night-sky' }, title, h('p', { class: 'big-label' }, wakeLine), h('p', { class: 'hint' }, 'Only this role should look. Tap to start.')),
      footer(button(txt.me, () => setStage({ ...s, open: true }), 'primary'))];
  }

  if (s.result) return [top, title, resultView(s.id, s.result), footer(button('Done, close my eyes', () => finishStep(s), 'primary'))];

  // Private news for this role (a Tough Guy they attacked), shown once.
  const holders = s.id === 'wolves' ? R.living(g).filter(R.isWolf) : R.holders(g, s.id);
  const notes = holders.flatMap((p) => p.notes || []);
  if (notes.length) {
    return [top, title, h('div', { class: 'content' }, h('ul', { class: 'news' }, ...notes.map((n) => h('li', {}, noteText(n))))),
      footer(button('Got it', () => { holders.forEach((p) => R.readNotes(g, p)); save(); render(); }, 'primary'))];
  }

  if (['lovers', 'masons', 'minion', 'newwolves'].includes(s.id)) {
    const info = R.stepInfo(g, s.id);
    return [top, title, h('div', { class: 'content' }, h('p', { class: 'prompt' }, txt.prompt), infoList(info.players)),
      footer(button('Done, close my eyes', () => act(s, {}), 'primary'))];
  }
  if (s.id === 'copied') {
    const info = R.stepInfo(g, 'copied');
    return [top, title, h('div', { class: 'content' }, h('p', { class: 'prompt' }, txt.prompt), infoList(info.players, true)),
      footer(button('Done, close my eyes', () => act(s, {}), 'primary'))];
  }
  if (s.id === 'littlegirl') return [top, title, ...peekView((pl) => act(s, pl))];
  if (s.id === 'witch') return [top, title, ...witchView(R.stepInfo(g, 'witch'), (pl) => act(s, pl), 'Done, close my eyes')];
  return [top, title, ...actionView(s.id, (pl) => act(s, pl), 'Done, close my eyes')];
}

function act(s, payload) {
  const res = R.applyStep(g, s.id, payload);
  if (res) setStage({ ...s, result: { ...res, target: payload.targets?.[0] } });
  else { save(); finishStep(s); }
}

function infoList(players, showRoles = false) {
  if (!players.length) return h('p', { class: 'hint' }, 'Nobody.');
  return h('ul', { class: 'info-list' }, ...players.map((p) => h('li', {}, showRoles ? `${ROLES[p.role].icon} ` : '', p.name)));
}

// A pick-a-player action. submit(payload) is called on confirm.
function actionView(id, submit, emptyLabel = 'Continue', actor = null) {
  const txt = STEP_TEXT[id];
  const tg = R.stepTargets(g, id, actor);
  let chosen = [];
  let convert = false;
  const confirm = button('Confirm', () => submit({ targets: chosen, convert }), 'primary');
  const update = () => { confirm.disabled = chosen.length !== tg.count; };

  const extra = [];
  if (id === 'wolves') {
    const info = R.stepInfo(g, 'wolves');
    extra.push(h('p', { class: 'hint' }, 'Your pack: ', h('strong', {}, names(info.players.map((p) => p.id)))));
    if (info.revenge) extra.push(h('p', { class: 'warn' }, 'The Wolf Cub died. Tonight you kill two players.'));
    if (info.canConvert && tg.count === 1) {
      extra.push(toggle('Alpha Wolf: turn the victim into a werewolf instead', false, (v) => { convert = v; },
        'Works once per game. If the victim is protected, nothing happens.'));
    }
  }
  if (tg.sick) {
    return [h('div', { class: 'content' }, h('p', { class: 'prompt' }, '🤢 You ate the Leper last night and feel sick. No killing tonight.')),
      footer(button(emptyLabel, () => submit({ targets: [] }), 'primary'))];
  }
  const doctorSelfUsed = actor ? actor.selfUsed : R.holders(g, 'doctor').some((d) => d.selfUsed);
  if (id === 'doctor') extra.push(h('p', { class: 'hint' }, doctorSelfUsed ? 'You have already protected yourself once, so you can\'t pick yourself again.' : 'You can protect yourself, but only once per game.'));
  if (id === 'harlot') extra.push(h('p', { class: 'hint' }, 'If the player you visit is a werewolf or the Serial Killer, or is killed tonight, you die.'));
  if (id === 'fox') extra.push(h('p', { class: 'hint' }, 'You check the player you pick and the living players on either side of them.'));

  if (!tg.options.length || tg.count === 0) {
    return [h('div', { class: 'content' }, h('p', { class: 'prompt' }, 'There is nobody you can pick tonight.')),
      footer(button(emptyLabel, () => submit({ targets: [] }), 'primary'))];
  }

  const picker = playerPicker({ options: tg.options, count: tg.count, onChange: (c) => { chosen = c; update(); } });
  update();
  return [
    h('div', { class: 'content' }, h('p', { class: 'prompt' }, txt.prompt), ...extra, picker),
    footer(tg.optional ? button('Skip', () => submit({ targets: [] })) : null, confirm),
  ];
}

// info: from stepInfo or witchTurnInfo. If info.decided is false, the wolves have not chosen
// yet, so the Witch can only save "tonight's victim, whoever it is".
function witchView(info, submit, doneLabel = 'Done') {
  let heal = null;
  let poison = null;
  const parts = [];
  const blind = info.decided === false;

  if (blind) parts.push(h('p', { class: 'prompt' }, 'The wolves have not chosen their victim yet.'));
  else if (info.victims.length) parts.push(h('p', { class: 'prompt' }, 'Tonight the wolves attacked: ', h('strong', {}, names(info.victims.map((p) => p.id)))));
  else parts.push(h('p', { class: 'prompt' }, 'The wolves attacked nobody tonight.'));

  if (info.canHeal && blind) {
    parts.push(h('h3', {}, '🧪 Healing potion'));
    parts.push(toggle('Save tonight\'s victim, whoever it is', false, (v) => { heal = v ? 'pack' : null; },
      'Uses your only healing potion.'));
  } else if (info.canHeal && info.victims.length) {
    parts.push(h('h3', {}, '🧪 Healing potion'));
    parts.push(playerPicker({ options: info.victims, count: 1, onChange: (c) => { heal = c[0] ?? null; } }));
    parts.push(h('p', { class: 'hint' }, 'Tap a name to save them. Tap again to cancel.'));
  } else if (!info.canHeal) parts.push(h('p', { class: 'hint' }, 'Your healing potion is used up.'));

  if (info.firstNight) parts.push(h('p', { class: 'hint' }, 'The poison potion can\'t be used on the first night.'));
  else if (info.canPoison) {
    parts.push(h('h3', {}, '☠️ Poison potion'));
    parts.push(playerPicker({ options: info.poisonOptions, count: 1, onChange: (c) => { poison = c[0] ?? null; } }));
    parts.push(h('p', { class: 'hint' }, 'Tap a name to poison them. Leave empty to keep the potion.'));
  } else if (!info.firstNight) parts.push(h('p', { class: 'hint' }, 'Your poison potion is used up.'));

  return [h('div', { class: 'content' }, ...parts),
    footer(button('Skip', () => submit({ heal: null, poison: null })), button(doneLabel, () => submit({ heal, poison }), 'primary'))];
}

function resultView(id, r) {
  let text;
  let good = true;
  if (id === 'seer') {
    const role = ROLES[r.role];
    good = !r.wolf;
    return h('div', { class: 'center-stage' },
      h('p', { class: 'big-label' }, `${name(r.target)} is ${role.max === 1 ? 'the' : 'a'}`),
      h('div', { class: `result ${good ? 'good' : 'bad'}` }, `${role.icon} ${role.name}`));
  }
  if (id === 'fox') {
    good = !r.wolf;
    text = r.wolf ? `There is a werewolf among ${names(r.checked)}.` : `No werewolf among ${names(r.checked)}. You have lost your power.`;
  }
  if (id === 'sorceress') { good = !r.seer; text = `${name(r.target)} ${r.seer ? 'is the Seer' : 'is not the Seer'}.`; }
  if (id === 'auraseer') {
    good = r.aura !== 'evil';
    text = { good: `${name(r.target)} has a good aura (village team).`, evil: `${name(r.target)} has an evil aura (wolf team).`, unknown: `${name(r.target)}'s aura is unknown (plays alone).` }[r.aura];
  }
  if (id === 'littlegirl') {
    good = !r.caught;
    text = r.saw != null ? `You saw a werewolf: ${name(r.saw)}.` : r.caught ? 'The werewolves caught you peeking. You will not survive the night.' : 'It was too dark to see anything.';
  }
  return h('div', { class: 'center-stage' }, h('div', { class: `result ${good ? 'good' : 'bad'}` }, text));
}


function noteText(n) {
  if (n.kind === 'toughSaw') {
    const role = ROLES[n.role];
    return `${name(n.id)} attacked you. They are ${role.max === 1 ? 'the' : 'a'} ${role.name}. You survived, but your wounds will kill you at the end of the day.`;
  }
  if (n.kind === 'toughMet') return `${name(n.id)} is the Tough Guy. They survived your attack, but their wounds will kill them at the end of the day.`;
  return '';
}

function peekView(submit) {
  return [h('div', { class: 'content' }, h('p', { class: 'prompt' }, STEP_TEXT.littlegirl.prompt)),
    footer(button('Keep my eyes shut', () => submit({ peek: false })), button('Peek', () => submit({ peek: true }), 'primary'))];
}

// ---------- pass-the-phone night ----------
// Each living player takes the phone in turn, sees their role and acts right away.

export function startPassNight(game) {
  R.startNight(game);
  game.turnOrder = R.turnOrder(game);
  game.stage = { type: 'turn', i: 0, open: false };
  saveGame(game);
}

function nextTurn(s) {
  if (s.i + 1 >= g.turnOrder.length) return endNight();
  setStage({ type: 'turn', i: s.i + 1, open: false });
}

function compactRole(p) {
  const r = ROLES[p.role];
  return h('button', { class: `role-strip ${teamClass(r.team)}`, onClick: () => modal(roleCard(p.role, { large: true })) },
    h('span', { class: 'role-row-icon' }, r.icon),
    h('span', { class: 'role-row-text' }, h('span', {}, r.name), h('small', {}, `${TEAM_NAMES[r.team]} · tap for details`)));
}

function turn(s) {
  const p = R.player(g, g.turnOrder[s.i]);
  const first = g.night === 1;
  const title = first ? 'Your role' : `Night ${g.night}`;
  const progress = h('p', { class: 'progress' }, `Turn ${s.i + 1} of ${g.turnOrder.length}`);

  if (!s.open) {
    return [
      header(title),
      h('div', { class: 'center-stage night-sky' },
        progress,
        h('p', { class: 'big-label' }, 'Pass the phone to'),
        h('p', { class: 'big-name' }, p.name),
        h('p', { class: 'hint' }, 'Nobody else should look at the screen.')),
      footer(button(`I am ${p.name}`, () => setStage({ ...s, open: true, steps: R.playerSteps(g, p), k: 0, result: null }), 'primary')),
    ];
  }

  const top = header(p.name, { menu: false, sub: title });
  const card = first && s.k === 0 && !s.result ? roleCard(p.role) : compactRole(p);

  if (s.result) {
    return [top, card, resultView(s.result.id, s.result),
      footer(button('Next', () => advanceTurn(s), 'primary'))];
  }
  return [top, card, ...turnStepView(s, p, s.steps[s.k])];
}

function advanceTurn(s) {
  const k = s.k + 1;
  if (k >= s.steps.length) return nextTurn(s);
  setStage({ ...s, k, result: null });
}

function turnSubmit(s, p, id, payload = {}) {
  let res = null;
  if (id === 'wolfvote') R.applyWolfVote(g, p.id, payload.targets || [], payload.convert);
  else if (id === 'turned') R.markTurned(g, p);
  else if (id === 'notes') R.readNotes(g, p);
  else if (id === 'copied') R.markCopied(g, p);
  else if (!['lovers', 'masons', 'minion', 'suspect', 'idle'].includes(id)) res = R.applyStep(g, id, payload, p);
  if (res) return setStage({ ...s, result: { ...res, id, target: payload.targets?.[0] } });
  save();
  advanceTurn(s);
}

function infoStep(prompt, body, onOk) {
  return [h('div', { class: 'content' }, h('p', { class: 'prompt' }, prompt), body), footer(button('Got it', onOk, 'primary'))];
}

function turnStepView(s, p, id) {
  const submit = (payload) => turnSubmit(s, p, id, payload);
  const info = R.turnInfo(g, p, id);

  switch (id) {
    case 'notes':
      return [h('div', { class: 'content' }, h('ul', { class: 'news' }, ...info.notes.map((n) => h('li', {}, noteText(n))))),
        footer(button('Got it', () => submit(), 'primary'))];
    case 'copied': {
      const role = ROLES[info.role];
      return infoStep(`🎭 ${info.from ? info.from.name : 'The player you copied'} has died. You are now ${role.max === 1 ? 'the' : 'a'} ${role.icon} ${role.name}, on their side.`,
        h('p', { class: 'hint' }, role.desc), () => submit());
    }
    case 'littlegirl':
      return peekView(submit);
    case 'turned':
      return infoStep('🐾 You were bitten in the night. You are now a werewolf and win with the wolves.', null, () => submit());
    case 'lovers':
      return infoStep(`💞 You are in love with ${info.partner.name}. If one of you dies, the other dies of a broken heart.`,
        info.mixed ? h('p', { class: 'warn' }, 'One of you is a wolf and the other is not. You now play together and win if you are the last two alive.') : null,
        () => submit());
    case 'masons':
      return infoStep(info.players.length ? 'Your fellow Masons. You can trust them:' : 'You are the only Mason left.', infoList(info.players), () => submit());
    case 'minion':
      return infoStep('The werewolves are:', infoList(info.players), () => submit());
    case 'idle':
      return [h('div', { class: 'content' }, h('p', { class: 'prompt' }, 'You have nothing to do tonight.')),
        footer(button('Skip', () => submit(), 'primary'))];
    case 'suspect': {
      let chosen = null;
      const ok = button('Confirm', () => submit(), 'primary');
      ok.disabled = true;
      return [h('div', { class: 'content' },
        h('p', { class: 'prompt' }, 'You have nothing to do tonight. So nobody can tell, pick who you suspect most.'),
        h('p', { class: 'hint' }, 'This choice is not used in the game.'),
        playerPicker({ options: R.living(g).filter((x) => x.id !== p.id), count: 1, onChange: (c) => { chosen = c[0] ?? null; ok.disabled = chosen == null; } })),
      footer(ok)];
    }
    case 'wolfvote': {
      const tg = R.stepTargets(g, 'wolves');
      let chosen = [];
      let convert = false;
      const ok = button('Confirm', () => submit({ targets: chosen, convert }), 'primary');
      const update = () => { ok.disabled = chosen.length !== tg.count; };
      const extra = [h('p', { class: 'hint' }, 'Your pack: ', h('strong', {}, names(info.pack.map((x) => x.id))))];
      if (info.votes.length) {
        extra.push(h('ul', { class: 'vote-list' }, ...info.votes.map((v) => h('li', {}, `${v.voter.name} voted for `, h('strong', {}, v.targets.map((x) => x.name).join(' and '))))));
      }
      extra.push(h('p', { class: 'hint' }, 'Every wolf votes on their turn. The most votes wins; a tie is settled at random.'));
      if (info.sick) return infoStep('🤢 You ate the Leper last night and the pack feels sick. No killing tonight.', null, () => submit({ targets: [] }));
      if (info.revenge) extra.push(h('p', { class: 'warn' }, 'The Wolf Cub died. Tonight you kill two players.'));
      if (info.canConvert && tg.count === 1) {
        extra.push(toggle('Alpha Wolf: turn the victim into a werewolf instead', false, (v) => { convert = v; },
          'Works once per game. If the victim is protected, nothing happens.'));
      }
      if (!tg.options.length) return infoStep('There is nobody you can attack tonight.', null, () => submit({ targets: [] }));
      const picker = playerPicker({ options: tg.options, count: tg.count, onChange: (c) => { chosen = c; update(); } });
      update();
      return [h('div', { class: 'content' }, h('p', { class: 'prompt' }, tg.count === 2 ? 'Vote for two victims.' : 'Vote for a victim.'), ...extra, picker), footer(ok)];
    }
    case 'witch':
      return witchView(R.witchTurnInfo(g, p), submit, 'Confirm');
    default:
      return actionView(id, submit, 'Continue', p);
  }
}

function endNight() {
  if (g.settings.nightStyle === 'pass') R.finalizeWolves(g);
  R.resolveNight(g);
  narrator.chime('morning');
  narrator.say(SAY.morning);
  g.news.forEach((n) => narrator.say(newsText(n, g)));
  setStage({ type: 'news', title: `Morning of day ${g.day}`, next: 'day' });
}

// ---------- news, pending, flow ----------

function news(s) {
  return [
    header(s.title),
    h('div', { class: 'content' },
      h('ul', { class: 'news' }, ...g.news.map((n) => h('li', { class: `news-${n.type}` }, newsText(n, g))))),
    footer(button('Continue', () => continueFlow(s.next), 'primary')),
  ];
}

function continueFlow(next) {
  if (g.pending.length) return setStage({ type: 'pending', next });
  if (R.finishIfWon(g)) {
    narrator.say(WIN_TEXT[g.winner.winner].title);
    return setStage({ type: 'over' });
  }
  if (next === 'day') return enterDay();
  return setStage({ type: 'nightIntro' });
}

// After deaths, each dead player takes the phone in private, one by one. A Hunter shoots;
// everyone else just says goodbye. From the outside every death looks the same.
function pending(s) {
  const item = g.pending[0];
  const who = name(item.id);

  if (item.type === 'mayor') {
    let chosen = null;
    const confirm = button('Confirm', () => {
      g.news = [];
      R.resolvePending(g, chosen);
      g.news.forEach((n) => narrator.say(newsText(n, g)));
      if (g.news.length) setStage({ type: 'news', title: 'New Mayor', next: s.next });
      else continueFlow(s.next);
    }, 'primary');
    confirm.disabled = true;
    return [header('The Mayor'), h('div', { class: 'content' },
      h('div', { class: 'step-title' }, h('div', { class: 'step-icon' }, '🎖️')),
      h('p', { class: 'prompt' }, `${who} was the Mayor. ${who}, pick the next Mayor.`),
      playerPicker({ options: R.pendingTargets(g, item), count: 1, onChange: (c) => { chosen = c[0] ?? null; confirm.disabled = chosen == null; } })),
    footer(button('No new Mayor', () => { g.news = []; R.resolvePending(g, null); continueFlow(s.next); }), confirm)];
  }

  if (!s.open) {
    return [
      header(item.type === 'note' ? 'Private message' : 'Last words'),
      h('div', { class: 'center-stage' },
        h('p', { class: 'big-label' }, 'Pass the phone to'),
        h('p', { class: 'big-name' }, who),
        h('p', { class: 'hint' }, item.type === 'note' ? 'Something happened to you in the night. Read it alone.' : 'Every player who dies takes the phone once, alone. Nobody else should look.')),
      footer(button(`I am ${who}`, () => setStage({ ...s, open: true }), 'primary')),
    ];
  }

  const done = (target) => {
    g.news = [];
    R.resolvePending(g, target);
    g.news.forEach((n) => narrator.say(newsText(n, g)));
    if (g.news.length) setStage({ type: 'news', title: 'News', next: s.next });
    else continueFlow(s.next);
  };

  if (item.type === 'junior') {
    let chosen = null;
    const confirm = button('Take them with me', () => done(chosen), 'danger');
    confirm.disabled = true;
    return [header(who, { menu: false, sub: 'You have died' }), h('div', { class: 'content' },
      h('div', { class: 'step-title' }, h('div', { class: 'step-icon' }, ROLES.juniorwolf.icon)),
      h('p', { class: 'prompt' }, 'You were the Junior Werewolf. Pick a player who is not a wolf to die with you.'),
      playerPicker({ options: R.pendingTargets(g, item), count: 1, onChange: (c) => { chosen = c[0] ?? null; confirm.disabled = chosen == null; } })),
    footer(button('Nobody', () => done(null)), confirm)];
  }

  if (item.type === 'note') {
    const p = R.player(g, item.id);
    return [header(who, { menu: false, sub: 'Private message' }), h('div', { class: 'content' },
      h('ul', { class: 'news' }, ...(p.notes || []).map((n) => h('li', {}, noteText(n))))),
    footer(button('Got it', () => done(null), 'primary'))];
  }

  if (item.type === 'hunter') {
    let chosen = null;
    const confirm = button('Shoot', () => done(chosen), 'danger');
    confirm.disabled = true;
    return [header(who, { menu: false, sub: 'You have died' }), h('div', { class: 'content' },
      h('div', { class: 'step-title' }, h('div', { class: 'step-icon' }, ROLES.hunter.icon)),
      h('p', { class: 'prompt' }, 'You were the Hunter. Take one last shot.'),
      playerPicker({ options: R.pendingTargets(g, item), count: 1, onChange: (c) => { chosen = c[0] ?? null; confirm.disabled = chosen == null; } })),
    footer(button('Hold fire', () => done(null)), confirm)];
  }

  return [header(who, { menu: false, sub: 'You have died' }), h('div', { class: 'center-stage' },
    h('div', { class: 'step-icon' }, '🪦'),
    h('p', { class: 'big-label' }, 'You are out of the game.'),
    h('p', { class: 'hint' }, 'Keep your role secret and stay quiet until the game ends. Pass the phone back.')),
  footer(button('Got it', () => done(null), 'primary'))];
}

// ---------- day ----------

function enterDay() {
  if (g.settings.electMayor && g.mayorId == null && !g.mayorElectionDone) return setStage({ type: 'mayor' });
  setStage({ type: 'day' });
}

function mayor() {
  let chosen = null;
  const confirm = button('Confirm', () => {
    R.electMayor(g, chosen);
    g.mayorElectionDone = true;
    narrator.say(`${name(chosen)} is the Mayor.`);
    setStage({ type: 'day' });
  }, 'primary');
  confirm.disabled = true;
  return [header('Elect a Mayor'), h('div', { class: 'content' },
    h('p', { class: 'prompt' }, 'Talk it over and agree on a Mayor. Their vote counts twice and breaks ties.'),
    playerPicker({ options: R.living(g), count: 1, onChange: (c) => { chosen = c[0] ?? null; confirm.disabled = chosen == null; } })),
  footer(button('Skip', () => { g.mayorElectionDone = true; setStage({ type: 'day' }); }), confirm)];
}

function timerView() {
  const total = (g.settings.timerMinutes || 0) * 60;
  if (!total) return null;
  let left = total;
  let running = false;
  let id = null;
  const face = h('div', { class: 'timer-face' });
  const startBtn = button('Start timer', () => toggleRun(), 'small');
  const draw = () => {
    face.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    face.classList.toggle('low', left <= 10);
    startBtn.textContent = running ? 'Pause' : left === total ? 'Start timer' : 'Resume';
  };
  function toggleRun() {
    running = !running;
    if (running) {
      id = setInterval(() => {
        left = Math.max(0, left - 1);
        if (left === 0) { clearInterval(id); running = false; narrator.chime('soft'); narrator.say('Time is up.'); }
        draw();
      }, 1000);
      timers.push(id);
    } else clearInterval(id);
    draw();
  }
  draw();
  return h('div', { class: 'timer' }, face, h('div', { class: 'timer-btns' }, startBtn,
    button('+30s', () => { left += 30; draw(); }, 'small'),
    button('Reset', () => { clearInterval(id); running = false; left = total; draw(); }, 'small')));
}

function day() {
  const alive = R.living(g);
  return [
    header(`Day ${g.day}`, { sub: `${alive.length} alive` }),
    h('div', { class: 'content' },
      h('p', { class: 'hint' }, 'Talk it over. Who do you trust? Who is lying?'),
      timerView(),
      h('ul', { class: 'status-list' }, ...alive.map((p) => h('li', {},
        h('span', { class: 'name' }, p.name),
        statusBadges(p).length ? h('small', {}, statusBadges(p).join(' · ')) : null)))),
    footer(
      R.DAY_POWER_ROLES.some((r) => R.inDeck(g, r)) ? button('Use a day power', () => setStage({ type: 'power' })) : null,
      button('Start the secret vote', () => { narrator.say(SAY.vote); setStage({ type: 'vote', i: 0, votes: {}, open: false }); }, 'primary')),
  ];
}

// Priest, Gunner and Mayor act in the open, during the day. The player picks their own name,
// then sees what they can do.
const POWER_TEXT = {
  priest: { title: '✝️ Holy water', verb: 'Throw holy water', note: 'If they are a werewolf, they die and you are revealed. If not, you die.' },
  gunner: { title: '🔫 Gun', verb: 'Shoot', note: 'Everyone will learn you are the Gunner.' },
  mayor: { title: '🎖️ Mayor', verb: 'Reveal that I am the Mayor', note: 'From now on your vote counts twice.' },
};

function power(s) {
  if (s.who == null) {
    let chosen = null;
    const ok = button('That is me', () => setStage({ type: 'power', who: chosen }), 'primary');
    ok.disabled = true;
    return [header('Day power'), h('div', { class: 'content' },
      h('p', { class: 'prompt' }, 'Who wants to use a power?'),
      h('p', { class: 'hint' }, 'Priest, Gunner and Mayor act during the day, in front of everyone.'),
      playerPicker({ options: R.living(g), count: 1, onChange: (c) => { chosen = c[0] ?? null; ok.disabled = chosen == null; } })),
    footer(button('Back', () => setStage({ type: 'day' })), ok)];
  }
  const p = R.player(g, s.who);
  const powers = R.dayPowers(g, p);
  const back = button('Back', () => setStage({ type: 'day' }));
  if (!powers.length) {
    return [header(p.name, { menu: false, sub: 'Day power' }), h('div', { class: 'center-stage' },
      h('p', { class: 'big-label' }, 'You have no power to use now.')), footer(back)];
  }
  const use = (id, target) => {
    if (!R.useDayPower(g, p, id, target)) return;
    g.news.forEach((n) => narrator.say(newsText(n, g)));
    setStage({ type: 'news', title: `Day ${g.day}`, next: 'day' });
  };
  const blocks = powers.map((pw) => {
    const txt = POWER_TEXT[pw.id];
    const head = h('h3', {}, txt.title, pw.id === 'gunner' ? ` (${pw.bullets} bullet${pw.bullets === 1 ? '' : 's'})` : '');
    if (!pw.ready) {
      const why = pw.id === 'gunner' && g.day > 1 ? 'You already shot today.' : 'Not on day 1.';
      return h('div', {}, head, h('p', { class: 'hint' }, why));
    }
    if (pw.id === 'mayor') return h('div', {}, head, h('p', { class: 'hint' }, txt.note), button(txt.verb, () => use('mayor'), 'primary'));
    let chosen = null;
    const go = button(txt.verb, () => confirmBox(`${txt.verb} at ${name(chosen)}?`, txt.verb, () => use(pw.id, chosen)), 'danger');
    go.disabled = true;
    return h('div', {}, head, h('p', { class: 'hint' }, txt.note),
      playerPicker({ options: R.dayPowerTargets(g, p), count: 1, onChange: (c) => { chosen = c[0] ?? null; go.disabled = chosen == null; } }), go);
  });
  return [header(p.name, { menu: false, sub: 'Day power' }), h('div', { class: 'content' }, ...blocks), footer(back)];
}

// Secret ballot: the phone goes round, each voter picks alone, then the phone hides it.
// Only the totals and the outcome are shown, never who voted for whom.
function vote(s) {
  const vs = R.voters(g);
  if (s.i >= vs.length) {
    later(() => setStage({ type: 'voteResult', votes: s.votes }), 0);
    return [];
  }
  const voter = vs[s.i];
  const progress = h('p', { class: 'progress' }, `Voter ${s.i + 1} of ${vs.length}`);

  if (!s.open) {
    return [
      header('Secret vote'),
      h('div', { class: 'center-stage' },
        progress,
        h('p', { class: 'big-label' }, 'Pass the phone to'),
        h('p', { class: 'big-name' }, voter.name),
        h('p', { class: 'hint' }, 'Vote alone. Nobody else should look at the screen.'),
        s.i === 0 ? h('button', { class: 'link', onClick: () => setStage({ type: 'direct' }) }, 'Decided out loud instead? Enter the result') : null),
      footer(button(`I am ${voter.name}`, () => setStage({ ...s, open: true }), 'primary')),
    ];
  }

  let chosen = null;
  const record = (target) => setStage({ type: 'vote', i: s.i + 1, votes: { ...s.votes, [voter.id]: target }, open: false });
  const ok = button('Cast my vote', () => record(chosen), 'primary');
  ok.disabled = true;
  const options = R.living(g).filter((p) => p.id !== voter.id);
  return [
    header(voter.name, { menu: false, sub: 'Secret vote' }),
    h('div', { class: 'content' },
      h('p', { class: 'prompt' }, 'Who do you vote to eliminate?'),
      g.mayorId === voter.id ? h('p', { class: 'hint' }, 'You are the Mayor: your vote counts twice.') : null,
      playerPicker({ options, count: 1, onChange: (c) => { chosen = c[0] ?? null; ok.disabled = chosen == null; } })),
    footer(button('No vote', () => record(null)), ok),
  ];
}

function direct() {
  let chosen = null;
  const confirm = button('Eliminate', () => finishVote(chosen), 'danger');
  confirm.disabled = true;
  return [header('Vote result'), h('div', { class: 'content' },
    h('p', { class: 'prompt' }, 'Who did the village vote out?'),
    playerPicker({ options: R.living(g), count: 1, onChange: (c) => { chosen = c[0] ?? null; confirm.disabled = chosen == null; } })),
  footer(button('Back to secret vote', () => setStage({ type: 'vote', i: 0, votes: {}, open: false })), button('Nobody', () => finishVote(null)), confirm)];
}

function voteResult(s) {
  const res = R.countVotes(g, s.votes);
  const rows = Object.entries(res.tally).sort((a, b) => b[1] - a[1]);
  const verdict = res.out != null
    ? `${name(res.out)} is voted out${res.tieBroken ? ' (the Mayor broke the tie)' : ''}.`
    : res.tie ? 'It is a tie. Nobody is eliminated.' : 'Nobody got a vote.';
  const cast = Object.values(s.votes).filter((x) => x != null).length;
  return [header('Vote result'), h('div', { class: 'content' },
    h('p', { class: 'hint' }, `${cast} of ${Object.keys(s.votes).length} voted. Votes are secret: only the totals are shown.`),
    h('ul', { class: 'tally' }, ...rows.map(([id, n]) => h('li', {}, h('span', {}, name(Number(id))), h('strong', {}, n)))),
    h('p', { class: 'prompt' }, verdict)),
  footer(button('Vote again', () => setStage({ type: 'vote', i: 0, votes: {}, open: false })), button('Continue', () => finishVote(res.out), 'primary'))];
}

function finishVote(out) {
  R.eliminate(g, out);
  R.endDay(g);
  g.news.forEach((n) => narrator.say(newsText(n, g)));
  setStage({ type: 'news', title: `Day ${g.day}: the vote`, next: 'night' });
}

// ---------- game over ----------

function over() {
  const w = g.winner;
  const wt = WIN_TEXT[w.winner];
  clearGame();
  const prefs = loadPrefs();
  return [
    header('Game over', { menu: false }),
    h('div', { class: 'content' },
      h('div', { class: 'winner' }, h('div', { class: 'winner-icon' }, wt.icon), h('h2', {}, wt.title)),
      h('ul', { class: 'final-list' }, ...g.players.map((p) => {
        const role = ROLES[p.role];
        const orig = p.origRole ? ROLES[p.origRole] : null;
        return h('li', { class: `${p.alive ? '' : 'dead'} ${w.ids.includes(p.id) ? 'won' : ''} ${teamClass(role.team)}` },
          h('span', { class: 'role-row-icon' }, role.icon),
          h('span', { class: 'role-row-text' },
            h('span', {}, p.name, w.ids.includes(p.id) ? ' 🏆' : ''),
            h('small', {}, orig ? `${orig.name}, turned ${role.name}` : role.name, ' · ', p.alive ? 'alive' : 'dead',
              g.lovers.includes(p.id) ? ' · 💞 Lover' : '')));
      }))),
    footer(
      button('Home', () => nav.reset('home')),
      button('Play again', () => { updatePrefs({ names: prefs.names }); nav.reset('home'); nav.go('players'); nav.go('roles'); }, 'primary')),
  ];
}

export { TEAM_NAMES };
