// Pure game logic. No screen code here, so it can be tested with Node.
// The game is one plain object, so it can be saved to localStorage as JSON.

import { ROLES, WOLF_ROLES, buildDeck } from './roles.js';

// ---------- helpers ----------

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const player = (g, id) => g.players.find((p) => p.id === id);
export const living = (g) => g.players.filter((p) => p.alive);
export const livingWith = (g, role) => g.players.find((p) => p.alive && p.role === role);
// A role can be dealt more than once in random-pool games, so most rules work on every holder.
export const holders = (g, role) => g.players.filter((p) => p.alive && p.role === role);
// In random-pool games every role in the pool is called at night (as a fake turn if nobody
// has it), so the night order gives nothing away.
export const inDeck = (g, role) => (g.pool || g.deck).includes(role);

export const isWolf = (p) => WOLF_ROLES.includes(p.role);
export const looksLikeWolf = (p) => isWolf(p);
export const wolfSide = (p) => isWolf(p) || ROLES[p.role].team === 'wolves';
export const seenRole = (p) => p.role;
// What the Aura Seer sees: evil for the wolf team, unknown for roles that play alone, else good.
export const auraOf = (p) => (wolfSide(p) ? 'evil' : ROLES[p.role].team === 'solo' ? 'unknown' : 'good');
export const isSeer = (p) => p.role === 'seer' || (p.role === 'apprenticeseer' && p.promoted);

// Nearest living players to the left and right, in seating order.
export function neighbors(g, id) {
  const ring = g.players;
  const start = ring.findIndex((p) => p.id === id);
  const n = ring.length;
  const find = (dir) => {
    for (let k = 1; k < n; k++) {
      const p = ring[(((start + dir * k) % n) + n) % n];
      if (p.alive && p.id !== id) return p;
    }
    return null;
  };
  const left = find(-1);
  const right = find(1);
  return [left, right].filter(Boolean).filter((p, i, a) => a.findIndex((q) => q.id === p.id) === i);
}

// First living wolf clockwise from a seat. Used by the Knight.
function firstWolfClockwise(g, id) {
  const ring = g.players;
  const start = ring.findIndex((p) => p.id === id);
  for (let k = 1; k < ring.length; k++) {
    const p = ring[(start + k) % ring.length];
    if (p.alive && isWolf(p)) return p;
  }
  return null;
}

export function mixedLovers(g) {
  if (g.lovers.length !== 2) return false;
  const [a, b] = g.lovers.map((id) => player(g, id));
  return wolfSide(a) !== wolfSide(b);
}

// Which side a player is on right now.
export function teamOf(g, p) {
  if (mixedLovers(g) && g.lovers.includes(p.id)) return 'lovers';
  if (p.role === 'whitewolf') return 'whitewolf';
  if (isWolf(p)) return 'wolves';
  if (p.role === 'angel') return g.day >= 2 || (g.day === 1 && g.phase === 'night') ? 'village' : 'angel';
  const team = ROLES[p.role].team;
  if (team === 'solo') return p.role;
  return team;
}

function convertToWolf(g, p) {
  if (isWolf(p)) return;
  p.origRole = p.origRole || p.role;
  p.role = 'werewolf';
  g.newWolves.push(p.id);
}

// ---------- setup ----------

export function createGame({ names, roleCounts, deck: given, pool = null, settings = {}, rng = Math.random }) {
  const deck = shuffle(given || buildDeck(roleCounts, names.length), rng);
  const players = names.map((name, i) => ({
    id: i,
    name,
    role: deck[i],
    alive: true,
  }));
  return {
    version: 1,
    players,
    deck: [...deck],
    pool,
    settings: { electMayor: false, timerMinutes: 3, narration: true, nightStyle: 'pass', ...settings },
    phase: 'reveal',
    night: 0,
    day: 0,
    stage: { type: 'reveal', index: 0 },
    nightSteps: [],
    stepIndex: 0,
    actions: {},
    lovers: [],
    mayorId: null,
    silenced: [],
    lastProtect: null,
    alphaUsed: false,
    wolfDied: false,
    wolfCubRevenge: false,
    wolvesSick: false,
    sickTonight: false,
    knightTargets: [],
    cult: [],
    charmed: [],
    newWolves: [],
    pending: [],
    news: [],
    instantWin: null,
    winner: null,
    log: [],
  };
}

// ---------- night ----------

// Wake order. Steps marked firstNight run on night 1 only.
// inGame: does this step happen at all in this game (based on the dealt roles)?
// active: can someone actually act now? If inGame but not active, the step is a fake
//         turn, so nobody can tell from the timing which roles are dead.
export const STEPS = {
  cupid: { firstNight: true, inGame: (g) => inDeck(g, 'cupid'), active: (g) => !!livingWith(g, 'cupid') },
  lovers: { firstNight: true, inGame: (g) => inDeck(g, 'cupid'), active: (g) => g.lovers.length === 2 },
  wildchild: { firstNight: true, inGame: (g) => inDeck(g, 'wildchild'), active: (g) => !!livingWith(g, 'wildchild') },
  doppelganger: { firstNight: true, inGame: (g) => inDeck(g, 'doppelganger'), active: (g) => !!livingWith(g, 'doppelganger') },
  masons: { firstNight: true, inGame: (g) => inDeck(g, 'mason'), active: (g) => !!livingWith(g, 'mason') },
  minion: { firstNight: true, inGame: (g) => inDeck(g, 'minion'), active: (g) => !!livingWith(g, 'minion') },
  copied: {
    notFirstNight: true,
    inGame: (g) => inDeck(g, 'doppelganger'),
    active: (g) => living(g).some((p) => p.copiedFrom && !p.toldCopied),
  },
  bodyguard: { inGame: (g) => inDeck(g, 'bodyguard'), active: (g) => !!livingWith(g, 'bodyguard') },
  toughguy: { inGame: (g) => inDeck(g, 'toughguy'), active: (g) => !!livingWith(g, 'toughguy') },
  doctor: { inGame: (g) => inDeck(g, 'doctor'), active: (g) => !!livingWith(g, 'doctor') },
  hunter: { inGame: (g) => inDeck(g, 'hunter'), active: (g) => !!livingWith(g, 'hunter') },
  harlot: { inGame: (g) => inDeck(g, 'harlot'), active: (g) => !!livingWith(g, 'harlot') },
  seer: {
    inGame: (g) => inDeck(g, 'seer') || inDeck(g, 'apprenticeseer'),
    active: (g) => living(g).some(isSeer),
  },
  auraseer: { inGame: (g) => inDeck(g, 'auraseer'), active: (g) => !!livingWith(g, 'auraseer') },
  fox: { inGame: (g) => inDeck(g, 'fox'), active: (g) => holders(g, 'fox').some((f) => !f.foxLost) },
  sorceress: { inGame: (g) => inDeck(g, 'sorceress'), active: (g) => !!livingWith(g, 'sorceress') },
  spellcaster: { inGame: (g) => inDeck(g, 'spellcaster'), active: (g) => !!livingWith(g, 'spellcaster') },
  grandma: { notFirstNight: true, inGame: (g) => inDeck(g, 'grandma'), active: (g) => !!livingWith(g, 'grandma') },
  newwolves: {
    inGame: (g) => ['alphawolf', 'wildchild', 'lycan', 'doppelganger'].some((r) => inDeck(g, r)),
    active: (g) => g.newWolves.some((id) => player(g, id).alive),
  },
  wolves: { inGame: () => true, active: (g) => living(g).some(isWolf) },
  littlegirl: { inGame: (g) => inDeck(g, 'littlegirl'), active: (g) => !!livingWith(g, 'littlegirl') },
  bigbadwolf: {
    inGame: (g) => inDeck(g, 'bigbadwolf'),
    active: (g) => !!livingWith(g, 'bigbadwolf') && !g.wolfDied,
  },
  whitewolf: {
    inGame: (g) => inDeck(g, 'whitewolf'),
    active: (g) => !!livingWith(g, 'whitewolf') && g.night % 2 === 0 && living(g).some((p) => isWolf(p) && p.role !== 'whitewolf'),
  },
  witch: {
    inGame: (g) => inDeck(g, 'witch'),
    active: (g) => holders(g, 'witch').some((w) => !w.healUsed || !w.poisonUsed),
  },
  serialkiller: { inGame: (g) => inDeck(g, 'serialkiller'), active: (g) => !!livingWith(g, 'serialkiller') },
  cultleader: { inGame: (g) => inDeck(g, 'cultleader'), active: (g) => !!livingWith(g, 'cultleader') },
  piper: { inGame: (g) => inDeck(g, 'piper'), active: (g) => !!livingWith(g, 'piper') },
};

export const NIGHT_ORDER = Object.keys(STEPS);

export function buildNightSteps(g) {
  return NIGHT_ORDER.filter((id) => {
    const s = STEPS[id];
    if (s.firstNight && g.night !== 1) return false;
    if (s.notFirstNight && g.night === 1) return false;
    return s.inGame(g);
  });
}

export function startNight(g) {
  g.phase = 'night';
  g.night += 1;
  g.actions = {};
  g.silenced = [];
  g.news = [];
  // A Leper eaten last night makes the wolves too sick to kill tonight.
  g.sickTonight = !!g.wolvesSick;
  g.wolvesSick = false;
  g.nightSteps = buildNightSteps(g);
  g.stepIndex = 0;
}

export function isStepActive(g, id) {
  return STEPS[id].active(g);
}

// Who the acting player may pick, and how many. actor is the player acting on their own
// turn (pass-the-phone nights). Without it, everyone holding the role acts as one group.
export function stepTargets(g, id, actor = null) {
  const alive = living(g);
  const notSelf = (role) => (p) => (actor ? p.id !== actor.id : p.role !== role);
  switch (id) {
    case 'cupid':
      return { count: 2, options: alive };
    case 'wildchild':
      return { count: 1, options: alive.filter(notSelf('wildchild')) };
    case 'bodyguard':
      return { count: 1, options: alive.filter(notSelf('bodyguard')) };
    case 'doctor':
      // A Doctor can protect themselves only once per game.
      return { count: 1, options: alive.filter((p) => (actor ? p.id !== actor.id || !actor.selfUsed : !(p.role === 'doctor' && p.selfUsed))) };
    case 'toughguy':
      return { count: 1, options: alive };
    case 'hunter':
      return { count: 1, options: alive.filter(notSelf('hunter')) };
    case 'harlot':
      return { count: 1, options: alive.filter(notSelf('harlot')) };
    case 'auraseer':
      return { count: 1, options: alive.filter(notSelf('auraseer')) };
    case 'grandma':
      return { count: 1, options: alive.filter(notSelf('grandma')) };
    case 'doppelganger':
      return { count: 1, options: alive.filter(notSelf('doppelganger')) };
    case 'seer':
      return { count: 1, options: alive.filter((p) => !isSeer(p)) };
    case 'fox':
      return { count: 1, options: alive.filter(notSelf('fox')) };
    case 'sorceress':
      return { count: 1, options: alive.filter(notSelf('sorceress')) };
    case 'spellcaster':
      return { count: 1, options: alive.filter(notSelf('spellcaster')) };
    case 'wolves': {
      if (g.sickTonight) return { count: 0, options: [], sick: true };
      const options = alive.filter((p) => !isWolf(p));
      return { count: Math.min(g.wolfCubRevenge ? 2 : 1, options.length), options };
    }
    case 'bigbadwolf':
      if (g.sickTonight) return { count: 0, options: [], sick: true };
      return { count: 1, options: alive.filter((p) => !isWolf(p) && !(g.actions.wolves || []).includes(p.id)) };
    case 'whitewolf':
      return { count: 1, optional: true, options: alive.filter((p) => isWolf(p) && p.role !== 'whitewolf') };
    case 'serialkiller':
      return { count: 1, options: alive.filter(notSelf('serialkiller')) };
    case 'cultleader':
      return { count: 1, options: alive.filter((p) => p.role !== 'cultleader' && !g.cult.includes(p.id)) };
    case 'piper': {
      const options = alive.filter((p) => p.role !== 'piper' && !g.charmed.includes(p.id));
      return { count: Math.min(2, options.length), options };
    }
    default:
      return null;
  }
}

// Information shown to the acting player before they pick (or instead of picking).
export function stepInfo(g, id, actor = null) {
  switch (id) {
    case 'lovers':
      return { players: g.lovers.map((i) => player(g, i)) };
    case 'masons':
      return { players: g.players.filter((p) => p.role === 'mason' && p.alive) };
    case 'minion':
      return { players: living(g).filter(isWolf) };
    case 'newwolves':
      return { players: g.newWolves.map((i) => player(g, i)).filter((p) => p.alive) };
    case 'copied':
      return { players: living(g).filter((p) => p.copiedFrom && !p.toldCopied) };
    case 'wolves':
      return {
        players: living(g).filter(isWolf),
        canConvert: !!livingWith(g, 'alphawolf') && !g.alphaUsed,
        revenge: g.wolfCubRevenge,
        sick: g.sickTonight,
      };
    case 'witch': {
      const victims = [...(g.actions.wolves || []), ...(g.actions.bigbad || [])];
      const witches = actor ? [actor] : holders(g, 'witch');
      return {
        victims: [...new Set(victims)].map((i) => player(g, i)),
        canHeal: witches.some((w) => !w.healUsed),
        canPoison: g.night > 1 && witches.some((w) => !w.poisonUsed),
        firstNight: g.night === 1,
        poisonOptions: living(g).filter((p) => (actor ? p.id !== actor.id : p.role !== 'witch')),
      };
    }
    default:
      return {};
  }
}

// Record what a role did. Returns a result to show the player, if any.
// actor: the player acting on their own turn. Without it, the role's holders act as a group.
export function applyStep(g, id, payload = {}, actor = null) {
  const t = payload.targets || [];
  const a = g.actions;
  const push = (key, v) => { if (v != null) a[key] = [...(a[key] || []), v]; };
  const actors = (role) => (actor ? [actor] : holders(g, role));
  switch (id) {
    case 'cupid':
      if (g.lovers.length < 2 && t.length === 2) g.lovers = t.slice(0, 2);
      return null;
    case 'wildchild':
      for (const w of actors('wildchild')) if (w.model == null) w.model = t[0];
      return null;
    case 'newwolves':
      g.newWolves = [];
      return null;
    case 'copied':
      for (const p of living(g)) if (p.copiedFrom) markCopied(g, p);
      return null;
    case 'doppelganger':
      for (const d of actors('doppelganger')) if (d.copy == null && t[0] != null) d.copy = t[0];
      return null;
    case 'toughguy': {
      const by = actor || holders(g, 'toughguy')[0];
      if (by && t[0] != null) push('tough', { by: by.id, target: t[0] });
      return null;
    }
    case 'harlot': {
      const by = actor || holders(g, 'harlot')[0];
      if (by && t[0] != null) push('visits', { by: by.id, target: t[0] });
      return null;
    }
    case 'hunter':
      // The aim holds until the Hunter changes it on a later night.
      if (t[0] != null) for (const hu of actors('hunter')) hu.aim = t[0];
      return null;
    case 'auraseer': {
      const p = player(g, t[0]);
      return { aura: auraOf(p) };
    }
    case 'grandma':
      push('silences', t[0]);
      return null;
    case 'littlegirl': {
      // Peeking: 5% caught and killed, 20% sees one werewolf, otherwise too dark.
      const girl = actor || holders(g, 'littlegirl')[0];
      if (!girl || !payload.peek) return null;
      const roll = payload.roll ?? Math.random();
      if (roll < 0.05) { push('caught', girl.id); return { caught: true }; }
      const wolves = living(g).filter(isWolf);
      if (roll < 0.25 && wolves.length) {
        const w = wolves[Math.floor((payload.pick ?? Math.random()) * wolves.length) % wolves.length];
        return { saw: w.id };
      }
      return { dark: true };
    }
    case 'bodyguard': {
      const by = actor || holders(g, 'bodyguard')[0];
      if (by && t[0] != null) push('guards', { by: by.id, target: t[0] });
      return null;
    }
    case 'doctor': {
      push('protects', t[0]);
      const self = actor ? (actor.id === t[0] ? actor : null) : holders(g, 'doctor').find((d) => d.id === t[0]);
      if (self) self.selfUsed = true;
      return null;
    }
    case 'seer': {
      // The Seer learns the exact role.
      const p = player(g, t[0]);
      const role = seenRole(p);
      g.log.push({ night: g.night, type: 'seer', target: p.id, role });
      return { role, wolf: looksLikeWolf(p) };
    }
    case 'fox': {
      const p = player(g, t[0]);
      const group = [p, ...neighbors(g, p.id)];
      const found = group.some(isWolf);
      if (!found) for (const f of actors('fox')) f.foxLost = true;
      return { wolf: found, checked: group.map((x) => x.id) };
    }
    case 'sorceress':
      return { seer: isSeer(player(g, t[0])) };
    case 'spellcaster':
      push('silences', t[0]);
      return null;
    case 'wolves':
      a.wolves = g.sickTonight ? [] : t.slice(0, g.wolfCubRevenge ? 2 : 1);
      a.convert = !!payload.convert && !!livingWith(g, 'alphawolf') && !g.alphaUsed;
      return null;
    case 'bigbadwolf':
      if (!g.sickTonight) push('bigbad', t[0]);
      return null;
    case 'whitewolf':
      push('white', t[0]);
      return null;
    case 'witch': {
      const witches = actors('witch');
      const healer = witches.find((w) => !w.healUsed);
      const poisoner = witches.find((w) => !w.poisonUsed);
      if (payload.heal != null && healer) { push('heals', payload.heal); healer.healUsed = true; }
      if (payload.poison != null && poisoner) { push('poisons', payload.poison); poisoner.poisonUsed = true; }
      return null;
    }
    case 'serialkiller':
      push('killers', t[0]);
      return null;
    case 'cultleader':
      if (t[0] != null && !g.cult.includes(t[0])) g.cult.push(t[0]);
      return null;
    case 'piper':
      for (const x of t) if (!g.charmed.includes(x)) g.charmed.push(x);
      return null;
    default:
      return null;
  }
}

const PACK_ATTACKS = ['wolves', 'bigbadwolf'];

// ---------- pass-the-phone nights ----------
// Each living player takes the phone in turn and does their own actions.

export function turnOrder(g) {
  return living(g).map((p) => p.id);
}

// What this player does on their turn, in order. 'suspect' is a dummy pick for players
// with nothing to do, so every turn takes about the same time.
export function playerSteps(g, p) {
  const steps = [];
  const first = g.night === 1;
  if (p.notes?.length) steps.push('notes');
  if (p.copiedFrom && !p.toldCopied) steps.push('copied');
  if (p.origRole && !p.toldTurned) steps.push('turned');
  if (g.lovers.includes(p.id)) steps.push('lovers');
  if (p.role === 'mason') steps.push('masons');
  if (p.role === 'minion') steps.push('minion');
  if (first && p.role === 'cupid' && g.lovers.length < 2) steps.push('cupid');
  if (first && p.role === 'wildchild' && p.model == null) steps.push('wildchild');
  if (first && p.role === 'doppelganger' && p.copy == null) steps.push('doppelganger');
  if (p.role === 'bodyguard') steps.push('bodyguard');
  if (p.role === 'toughguy') steps.push('toughguy');
  if (p.role === 'doctor') steps.push('doctor');
  if (p.role === 'hunter') steps.push('hunter');
  if (p.role === 'harlot') steps.push('harlot');
  if (isSeer(p)) steps.push('seer');
  if (p.role === 'auraseer') steps.push('auraseer');
  if (p.role === 'fox' && !p.foxLost) steps.push('fox');
  if (p.role === 'sorceress') steps.push('sorceress');
  if (p.role === 'spellcaster') steps.push('spellcaster');
  if (p.role === 'grandma' && !first) steps.push('grandma');
  if (isWolf(p)) steps.push('wolfvote');
  if (p.role === 'littlegirl') steps.push('littlegirl');
  if (p.role === 'bigbadwolf' && !g.wolfDied) steps.push('bigbadwolf');
  if (p.role === 'whitewolf' && STEPS.whitewolf.active(g)) steps.push('whitewolf');
  if (p.role === 'witch' && (!p.healUsed || !p.poisonUsed)) steps.push('witch');
  if (p.role === 'serialkiller') steps.push('serialkiller');
  if (p.role === 'cultleader') steps.push('cultleader');
  if (p.role === 'piper') steps.push('piper');
  const acts = steps.filter((x) => !INFO_STEPS.includes(x));
  if (!acts.length) steps.push(p.role === 'tanner' ? 'idle' : 'suspect');
  return steps;
}

export const INFO_STEPS = ['notes', 'copied', 'turned', 'lovers', 'masons', 'minion'];

// Info a player sees on their own turn.
export function turnInfo(g, p, id) {
  switch (id) {
    case 'notes':
      return { notes: [...(p.notes || [])] };
    case 'copied':
      return { from: p.copy != null ? player(g, p.copy) : null, role: p.role };
    case 'lovers': {
      const other = player(g, g.lovers.find((x) => x !== p.id));
      return { partner: other, mixed: mixedLovers(g) };
    }
    case 'masons':
      return { players: g.players.filter((x) => x.role === 'mason' && x.alive && x.id !== p.id) };
    case 'minion':
      return { players: living(g).filter(isWolf) };
    case 'wolfvote': {
      const votes = g.actions.wolfVotes || {};
      return {
        pack: living(g).filter(isWolf),
        votes: Object.entries(votes).map(([v, t]) => ({ voter: player(g, Number(v)), targets: t.map((x) => player(g, x)) })),
        canConvert: p.role === 'alphawolf' && !g.alphaUsed,
        revenge: g.wolfCubRevenge,
        sick: g.sickTonight,
      };
    }
    default:
      return {};
  }
}

export function readNotes(g, p) {
  p.notes = [];
}

export function markCopied(g, p) {
  p.toldCopied = true;
  p.toldTurned = true;
}

export function markTurned(g, p) {
  p.toldTurned = true;
  g.newWolves = g.newWolves.filter((x) => x !== p.id);
}

// One wolf's vote. When the last living wolf has voted, the victim is settled.
export function applyWolfVote(g, voterId, targets, convert = false, rng = Math.random) {
  const a = g.actions;
  a.wolfVotes = { ...(a.wolfVotes || {}), [voterId]: targets };
  if (player(g, voterId).role === 'alphawolf') a.alphaConvert = !!a.alphaConvert || !!convert;
  if (wolvesDecided(g)) finalizeWolves(g, rng);
}

export function wolvesDecided(g) {
  const votes = g.actions.wolfVotes || {};
  return living(g).filter(isWolf).every((w) => votes[w.id]);
}

// Most votes wins. A tie is settled at random.
export function finalizeWolves(g, rng = Math.random) {
  const a = g.actions;
  if (a.wolvesFinal) return;
  const tally = {};
  for (const ts of Object.values(a.wolfVotes || {})) for (const t of ts) tally[t] = (tally[t] || 0) + 1;
  const need = Math.min(g.wolfCubRevenge ? 2 : 1, Object.keys(tally).length);
  const ranked = shuffle(Object.keys(tally).map(Number), rng).sort((x, y) => tally[y] - tally[x]);
  a.wolves = ranked.slice(0, need);
  a.convert = !!a.alphaConvert && !!livingWith(g, 'alphawolf') && !g.alphaUsed;
  a.wolvesFinal = true;
}

// The Witch on her own turn. If the wolves have not finished voting, she can only choose to
// save "tonight's victim, whoever it is".
export function witchTurnInfo(g, actor = null) {
  const decided = !!g.actions.wolvesFinal;
  const base = stepInfo(g, 'witch', actor);
  return { ...base, decided, victims: decided ? base.victims : [] };
}

export function resolveNight(g) {
  const a = g.actions;
  const deaths = [];
  const dies = (id, cause) => { if (!deaths.some((d) => d.id === id)) deaths.push({ id, cause }); };

  // The Wolf Cub's revenge and the Leper's sickness only last one night.
  g.wolfCubRevenge = false;
  const sick = g.sickTonight;
  g.sickTonight = false;

  const attacks = [];
  if (!sick) {
    for (const t of a.wolves || []) attacks.push({ target: t, source: 'wolves', convert: a.convert && (a.wolves || []).length === 1 });
    for (const t of a.bigbad || []) attacks.push({ target: t, source: 'bigbadwolf' });
  }
  for (const t of a.white || []) attacks.push({ target: t, source: 'whitewolf' });
  for (const t of a.killers || []) attacks.push({ target: t, source: 'serialkiller' });

  const protects = a.protects || [];
  const heals = (a.heals || []).map((x) => (x === 'pack' ? (a.wolves || [])[0] : x)).filter((x) => x != null);
  const guards = (a.guards || []).filter((x) => player(g, x.by).alive);
  const usedGuards = new Set();
  const toughs = (a.tough || []).filter((x) => player(g, x.by).alive);
  const usedToughs = new Set();
  // A Harlot who spent the night elsewhere is not at home when attacked.
  const visits = (a.visits || []).filter((x) => player(g, x.by).alive);
  const away = new Set(visits.map((x) => x.by));
  // The Bodyguard survives the first hit; the second one kills.
  const hitBodyguard = (bg) => {
    bg.bgHits = (bg.bgHits || 0) + 1;
    if (bg.bgHits >= 2) dies(bg.id, 'bodyguard');
  };

  for (const atk of attacks) {
    const p = player(g, atk.target);
    if (!p || !p.alive || deaths.some((d) => d.id === p.id)) continue;
    const pack = PACK_ATTACKS.includes(atk.source);
    if (away.has(p.id)) continue;
    if (protects.includes(p.id)) continue;
    if (heals.includes(p.id) && pack) continue;
    const tough = toughs.find((x) => (x.target === p.id || x.by === p.id) && !usedToughs.has(x.by));
    if (tough) { usedToughs.add(tough.by); toughGuyHit(g, player(g, tough.by), atk); continue; }
    const guard = guards.find((x) => x.target === p.id && !usedGuards.has(x.by));
    if (guard) { usedGuards.add(guard.by); hitBodyguard(player(g, guard.by)); continue; }
    if (p.role === 'bodyguard' && !p.bgHits) { hitBodyguard(p); continue; }
    if (pack && p.role === 'wiseman') continue;
    if (pack && p.role === 'elder' && !p.elderHit) { p.elderHit = true; continue; }
    if (pack && p.role === 'lycan') { convertToWolf(g, p); continue; }
    if (atk.convert) {
      convertToWolf(g, p);
      g.alphaUsed = true;
      continue;
    }
    dies(p.id, atk.source);
  }

  // A Harlot dies if she visited a killer, or if her host was killed tonight.
  for (const v of visits) {
    const host = player(g, v.target);
    const hostKilled = deaths.some((d) => d.id === host.id && d.cause !== 'poison');
    if (isWolf(host) || host.role === 'serialkiller' || hostKilled) dies(v.by, 'harlot');
  }

  // A Little Girl caught peeking.
  for (const id of a.caught || []) dies(id, 'wolves');

  for (const t of a.poisons || []) dies(t, 'poison');

  for (const id of g.knightTargets) {
    const w = player(g, id);
    if (w.alive) dies(w.id, 'knight');
  }
  g.knightTargets = [];

  g.news = [];
  killPlayers(g, deaths);
  if (!g.news.length) g.news.push({ type: 'quiet' });

  // Things everyone hears in the morning.
  if (holders(g, 'beartamer').some((b) => neighbors(g, b.id).some(isWolf))) g.news.push({ type: 'growl' });
  g.silenced = [...new Set(a.silences || [])].filter((id) => player(g, id).alive);
  for (const id of g.silenced) g.news.push({ type: 'silenced', id });

  g.phase = 'day';
  g.day += 1;
  g.actions = {};
  return g.news;
}

// The Tough Guy (or the player he guards) is attacked: nobody dies tonight. The Tough Guy and
// the attacker learn each other's roles, and his wounds kill him at the end of the next day.
function attackerOf(g, atk) {
  if (atk.source === 'wolves') {
    const votes = g.actions.wolfVotes || {};
    const voter = Object.keys(votes).map(Number).find((v) => votes[v].includes(atk.target) && player(g, v).alive);
    return voter != null ? [player(g, voter)] : living(g).filter(isWolf).slice(0, 1);
  }
  return holders(g, atk.source).slice(0, 1);
}

function toughGuyHit(g, tg, atk) {
  if (tg.toughWound == null) tg.toughWound = g.day + 1;
  const attacker = attackerOf(g, atk)[0];
  if (!attacker) return;
  tg.notes = [...(tg.notes || []), { kind: 'toughSaw', id: attacker.id, role: attacker.role }];
  // The whole pack shares what one wolf learned; other attackers learn it alone.
  const learners = PACK_ATTACKS.includes(atk.source) ? living(g).filter(isWolf) : [attacker];
  for (const w of learners) w.notes = [...(w.notes || []), { kind: 'toughMet', id: tg.id }];
  if (!g.pending.some((x) => x.type === 'note' && x.id === tg.id)) g.pending.push({ type: 'note', id: tg.id });
}

// ---------- deaths ----------

function inAngelWindow(g) {
  return (g.phase === 'night' && g.night === 1) || (g.phase === 'day' && g.day === 1);
}

// Kill players and handle everything that follows a death.
export function killPlayers(g, list) {
  const queue = [...list];
  const killed = [];
  while (queue.length) {
    const d = queue.shift();
    const p = player(g, d.id);
    if (!p || !p.alive) continue;
    p.alive = false;
    p.cause = d.cause;
    killed.push(d);
    g.news.push({ type: 'death', id: p.id, cause: d.cause });
    g.log.push({ night: g.night, day: g.day, type: 'death', id: p.id, cause: d.cause });

    if (p.role === 'angel' && inAngelWindow(g) && !g.instantWin) {
      g.instantWin = { winner: 'angel', ids: [p.id] };
    }
    if (isWolf(p)) g.wolfDied = true;
    if (p.role === 'wolfcub') g.wolfCubRevenge = true;
    if (p.role === 'leper' && PACK_ATTACKS.includes(d.cause)) g.wolvesSick = true;
    if (p.role === 'madscientist') for (const n of neighbors(g, p.id)) queue.push({ id: n.id, cause: 'toxin' });
    if (p.role === 'cultleader' && !holders(g, 'cultleader').length) {
      for (const id of g.cult) if (player(g, id).alive) queue.push({ id, cause: 'cult' });
    }
    if (p.role === 'knight' && PACK_ATTACKS.includes(d.cause)) {
      const w = firstWolfClockwise(g, p.id);
      if (w && !g.knightTargets.includes(w.id)) g.knightTargets.push(w.id);
    }
    // Every dead player gets a private last turn, so the Hunter's shot looks like any other death.
    // The Hunter's aim dies with them.
    if (p.role === 'hunter' && p.aim != null && player(g, p.aim).alive) queue.push({ id: p.aim, cause: 'hunter' });
    const last = p.role === 'juniorwolf' ? 'junior' : 'farewell';
    g.pending = g.pending.filter((x) => !(x.type === 'note' && x.id === p.id));
    g.pending.push({ type: last, id: p.id });
    if (g.mayorId === p.id) g.pending.push({ type: 'mayor', id: p.id });
    if (isSeer(p)) {
      const appr = living(g).find((x) => x.role === 'apprenticeseer' && !x.promoted);
      if (appr) appr.promoted = true;
    }
    if (g.lovers.includes(p.id)) {
      const other = g.lovers.find((x) => x !== p.id);
      if (player(g, other).alive) queue.push({ id: other, cause: 'grief' });
    }
    for (const wc of holders(g, 'wildchild')) if (wc.model === p.id) convertToWolf(g, wc);
    // A Doppelganger takes the role and side of the player they picked.
    for (const dp of holders(g, 'doppelganger')) {
      if (dp.copy !== p.id) continue;
      // Copying another Doppelganger: follow their pick if it is still alive, else be a Villager.
      if (p.role === 'doppelganger') {
        const next = p.copy != null && p.copy !== dp.id ? player(g, p.copy) : null;
        if (next && next.alive) { dp.copy = next.id; continue; }
      }
      dp.role = p.role === 'doppelganger' ? 'villager' : p.role;
      dp.copiedFrom = 'doppelganger';
      dp.toldCopied = false;
      if (p.role === 'apprenticeseer') dp.promoted = !!p.promoted;
      if (isWolf(dp)) { dp.origRole = 'doppelganger'; dp.toldTurned = true; g.newWolves.push(dp.id); }
    }
  }
  return killed;
}

// Hunter shots and Mayor hand-over.
export function resolvePending(g, targetId) {
  const item = g.pending.shift();
  if (!item) return;
  if (item.type === 'junior' && targetId != null) {
    killPlayers(g, [{ id: targetId, cause: 'junior' }]);
  }
  if (item.type === 'note') readNotes(g, player(g, item.id));
  if (item.type === 'mayor') {
    g.mayorId = targetId ?? null;
    if (targetId != null) g.news.push({ type: 'newMayor', id: targetId });
  }
}

export function pendingTargets(g, item) {
  if (item.type === 'junior') return living(g).filter((p) => p.id !== item.id && !isWolf(p));
  if (item.type === 'note' || item.type === 'farewell') return [];
  return living(g).filter((p) => p.id !== item.id);
}

// ---------- day ----------

export function canVote(g, p) {
  return p.alive && !g.silenced.includes(p.id) && !p.idiotRevealed;
}

export function voters(g) {
  return living(g).filter((p) => canVote(g, p));
}

export function electMayor(g, id) {
  g.mayorId = id;
}

// votes: { voterId: targetId | null }. Returns the tally and who is out (or null on a tie).
export function countVotes(g, votes) {
  const tally = {};
  for (const [voter, target] of Object.entries(votes)) {
    if (target == null) continue;
    const v = player(g, Number(voter));
    const weight = Number(voter) === g.mayorId || (v && v.mayorRevealed) ? 2 : 1;
    tally[target] = (tally[target] || 0) + weight;
  }
  const entries = Object.entries(tally).map(([id, n]) => [Number(id), n]);
  if (!entries.length) return { tally, out: null };
  const top = Math.max(...entries.map(([, n]) => n));
  const tied = entries.filter(([, n]) => n === top).map(([id]) => id);
  if (tied.length === 1) return { tally, out: tied[0] };
  const mayorPick = g.mayorId != null ? votes[g.mayorId] : null;
  if (mayorPick != null && tied.includes(mayorPick)) return { tally, out: mayorPick, tieBroken: true };
  return { tally, out: null, tie: tied };
}

export function eliminate(g, id) {
  g.news = [];
  if (id == null) {
    g.news.push({ type: 'noElimination' });
    return;
  }
  const p = player(g, id);
  if (p.role === 'villageidiot' && !p.idiotRevealed) {
    p.idiotRevealed = true;
    g.news.push({ type: 'idiot', id });
    return;
  }
  if (p.role === 'prince' && !p.princeUsed) {
    p.princeUsed = true;
    g.news.push({ type: 'prince', id });
    return;
  }
  killPlayers(g, [{ id, cause: 'vote' }]);
  if (p.role === 'tanner' && !g.instantWin) g.instantWin = { winner: 'tanner', ids: [p.id] };
}

// Called once the day's vote is done: a wounded Tough Guy dies at the end of the day.
export function endDay(g) {
  const wounded = living(g).filter((p) => p.toughWound != null && p.toughWound <= g.day);
  killPlayers(g, wounded.map((p) => ({ id: p.id, cause: 'wounds' })));
}

// ---------- day powers ----------
// Priest, Gunner and Mayor act in the open during the day.

export const DAY_POWER_ROLES = ['priest', 'gunner', 'mayorrole'];

export function dayPowers(g, p) {
  const list = [];
  if (!p || !p.alive) return list;
  if (p.role === 'priest' && !p.priestUsed) list.push({ id: 'priest', ready: g.day > 1 });
  if (p.role === 'gunner' && (p.bullets ?? 2) > 0) {
    list.push({ id: 'gunner', ready: g.day > 1 && p.gunDay !== g.day, bullets: p.bullets ?? 2 });
  }
  if (p.role === 'mayorrole' && !p.mayorRevealed) list.push({ id: 'mayor', ready: true });
  return list;
}

export function dayPowerTargets(g, p) {
  return living(g).filter((x) => x.id !== p.id);
}

export function useDayPower(g, p, id, targetId = null) {
  g.news = [];
  const power = dayPowers(g, p).find((x) => x.id === id && x.ready);
  if (!power) return false;
  if (id === 'mayor') {
    p.mayorRevealed = true;
    g.news.push({ type: 'mayorReveal', id: p.id });
    return true;
  }
  const t = player(g, targetId);
  if (!t || !t.alive || t.id === p.id) return false;
  if (id === 'priest') {
    p.priestUsed = true;
    if (isWolf(t)) {
      p.priestRevealed = true;
      g.news.push({ type: 'holyHit', id: p.id, target: t.id });
      killPlayers(g, [{ id: t.id, cause: 'holywater' }]);
    } else {
      g.news.push({ type: 'holyMiss', id: p.id, target: t.id });
      killPlayers(g, [{ id: p.id, cause: 'holywater' }]);
    }
  }
  if (id === 'gunner') {
    p.bullets = (p.bullets ?? 2) - 1;
    p.gunDay = g.day;
    p.gunnerRevealed = true;
    g.news.push({ type: 'gunshot', id: p.id, target: t.id });
    killPlayers(g, [{ id: t.id, cause: 'gunner' }]);
  }
  return true;
}

// ---------- winning ----------

export function checkWin(g) {
  if (g.instantWin) return g.instantWin;
  const alive = living(g);
  const ids = (team) => g.players.filter((p) => teamOf(g, p) === team).map((p) => p.id);

  if (!alive.length) return { winner: 'draw', ids: [] };

  if (mixedLovers(g) && alive.length === 2 && g.lovers.every((id) => player(g, id).alive)) {
    return { winner: 'lovers', ids: [...g.lovers] };
  }

  const leaders = holders(g, 'cultleader');
  if (leaders.length && alive.every((p) => p.role === 'cultleader' || g.cult.includes(p.id))) {
    return { winner: 'cultleader', ids: leaders.map((p) => p.id) };
  }

  const pipers = holders(g, 'piper');
  if (pipers.length && alive.every((p) => p.role === 'piper' || g.charmed.includes(p.id))) {
    return { winner: 'piper', ids: pipers.map((p) => p.id) };
  }

  if (alive.length === 1 && alive[0].role === 'whitewolf') {
    return { winner: 'whitewolf', ids: [alive[0].id] };
  }

  const killers = holders(g, 'serialkiller');
  if (killers.length && alive.length - killers.length <= 1) {
    return { winner: 'serialkiller', ids: killers.map((p) => p.id) };
  }

  const pack = alive.filter((p) => isWolf(p) && p.role !== 'whitewolf');
  const white = alive.some((p) => p.role === 'whitewolf');

  if (!pack.length && !white && !killers.length) return { winner: 'village', ids: ids('village') };

  if (pack.length && !white && !killers.length && pack.length >= alive.length - pack.length) {
    // The Lone Wolf only shares the win as the last wolf alive.
    const lone = (id) => player(g, id).role === 'lonewolf';
    const lastWolf = pack.length === 1 && pack[0].role === 'lonewolf';
    return { winner: 'wolves', ids: ids('wolves').filter((id) => !lone(id) || (lastWolf && pack[0].id === id)) };
  }

  return null;
}

// Call after a vote or a morning, once pending items are done.
export function finishIfWon(g) {
  const w = checkWin(g);
  if (w) {
    g.winner = w;
    g.phase = 'over';
  }
  return w;
}
