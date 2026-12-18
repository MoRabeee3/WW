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
// In random-pool games every role in the pool is called at night (as a fake turn if nobody
// has it), so the night order gives nothing away.
export const inDeck = (g, role) => (g.pool || g.deck).includes(role);

export const isWolf = (p) => WOLF_ROLES.includes(p.role);
export const looksLikeWolf = (p) => isWolf(p) || p.role === 'lycan';
export const wolfSide = (p) => isWolf(p) || ROLES[p.role].team === 'wolves';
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
    settings: { revealRoles: true, electMayor: false, timerMinutes: 3, narration: true, nightStyle: 'pass', ...settings },
    phase: 'reveal',
    night: 0,
    day: 0,
    stage: { type: 'reveal', index: 0 },
    nightSteps: [],
    stepIndex: 0,
    actions: {},
    lovers: [],
    wildModel: null,
    mayorId: null,
    silenced: null,
    lastProtect: null,
    witchHeal: true,
    witchPoison: true,
    alphaUsed: false,
    wolfDied: false,
    wolfCubRevenge: false,
    knightTarget: null,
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
  masons: { firstNight: true, inGame: (g) => inDeck(g, 'mason'), active: (g) => !!livingWith(g, 'mason') },
  minion: { firstNight: true, inGame: (g) => inDeck(g, 'minion'), active: (g) => !!livingWith(g, 'minion') },
  bodyguard: { inGame: (g) => inDeck(g, 'bodyguard'), active: (g) => !!livingWith(g, 'bodyguard') },
  doctor: { inGame: (g) => inDeck(g, 'doctor'), active: (g) => !!livingWith(g, 'doctor') },
  seer: {
    inGame: (g) => inDeck(g, 'seer') || inDeck(g, 'apprenticeseer'),
    active: (g) => living(g).some(isSeer),
  },
  fox: { inGame: (g) => inDeck(g, 'fox'), active: (g) => { const f = livingWith(g, 'fox'); return !!f && !f.foxLost; } },
  sorceress: { inGame: (g) => inDeck(g, 'sorceress'), active: (g) => !!livingWith(g, 'sorceress') },
  spellcaster: { inGame: (g) => inDeck(g, 'spellcaster'), active: (g) => !!livingWith(g, 'spellcaster') },
  newwolves: {
    inGame: (g) => inDeck(g, 'alphawolf') || inDeck(g, 'wildchild'),
    active: (g) => g.newWolves.some((id) => player(g, id).alive),
  },
  wolves: { inGame: () => true, active: (g) => living(g).some(isWolf) },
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
    active: (g) => !!livingWith(g, 'witch') && (g.witchHeal || g.witchPoison),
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
    return s.inGame(g);
  });
}

export function startNight(g) {
  g.phase = 'night';
  g.night += 1;
  g.actions = {};
  g.silenced = null;
  g.news = [];
  g.nightSteps = buildNightSteps(g);
  g.stepIndex = 0;
}

export function isStepActive(g, id) {
  return STEPS[id].active(g);
}

// Who the acting player may pick, and how many.
export function stepTargets(g, id) {
  const alive = living(g);
  const actor = (role) => livingWith(g, role);
  switch (id) {
    case 'cupid':
      return { count: 2, options: alive };
    case 'wildchild':
      return { count: 1, options: alive.filter((p) => p.role !== 'wildchild') };
    case 'bodyguard':
      return { count: 1, options: alive.filter((p) => p.id !== actor('bodyguard').id) };
    case 'doctor':
      return { count: 1, options: alive.filter((p) => p.id !== g.lastProtect) };
    case 'seer':
      return { count: 1, options: alive.filter((p) => !isSeer(p)) };
    case 'fox':
      return { count: 1, options: alive.filter((p) => p.role !== 'fox') };
    case 'sorceress':
      return { count: 1, options: alive.filter((p) => p.role !== 'sorceress') };
    case 'spellcaster':
      return { count: 1, options: alive.filter((p) => p.role !== 'spellcaster') };
    case 'wolves': {
      const options = alive.filter((p) => !isWolf(p));
      return { count: Math.min(g.wolfCubRevenge ? 2 : 1, options.length), options };
    }
    case 'bigbadwolf':
      return { count: 1, options: alive.filter((p) => !isWolf(p) && !(g.actions.wolves || []).includes(p.id)) };
    case 'whitewolf':
      return { count: 1, optional: true, options: alive.filter((p) => isWolf(p) && p.role !== 'whitewolf') };
    case 'serialkiller':
      return { count: 1, options: alive.filter((p) => p.role !== 'serialkiller') };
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
export function stepInfo(g, id) {
  switch (id) {
    case 'lovers':
      return { players: g.lovers.map((i) => player(g, i)) };
    case 'masons':
      return { players: g.players.filter((p) => p.role === 'mason' && p.alive) };
    case 'minion':
      return { players: living(g).filter(isWolf) };
    case 'newwolves':
      return { players: g.newWolves.map((i) => player(g, i)).filter((p) => p.alive) };
    case 'wolves':
      return {
        players: living(g).filter(isWolf),
        canConvert: !!livingWith(g, 'alphawolf') && !g.alphaUsed,
        revenge: g.wolfCubRevenge,
      };
    case 'witch': {
      const victims = [...(g.actions.wolves || []), g.actions.bigbadwolf].filter((x) => x != null);
      return {
        victims: victims.map((i) => player(g, i)),
        canHeal: g.witchHeal,
        canPoison: g.witchPoison,
        poisonOptions: living(g).filter((p) => p.role !== 'witch'),
      };
    }
    default:
      return {};
  }
}

// Record what a role did. Returns a result to show the player, if any.
export function applyStep(g, id, payload = {}) {
  const t = payload.targets || [];
  const a = g.actions;
  switch (id) {
    case 'cupid':
      g.lovers = t.slice(0, 2);
      return null;
    case 'wildchild':
      g.wildModel = t[0];
      return null;
    case 'newwolves':
      g.newWolves = [];
      return null;
    case 'bodyguard':
      a.guard = t[0];
      return null;
    case 'doctor':
      a.protect = t[0];
      g.lastProtect = t[0];
      return null;
    case 'seer': {
      const p = player(g, t[0]);
      g.log.push({ night: g.night, type: 'seer', target: p.id, wolf: looksLikeWolf(p) });
      return { wolf: looksLikeWolf(p) };
    }
    case 'fox': {
      const p = player(g, t[0]);
      const group = [p, ...neighbors(g, p.id)];
      const found = group.some(isWolf);
      if (!found) livingWith(g, 'fox').foxLost = true;
      return { wolf: found, checked: group.map((x) => x.id) };
    }
    case 'sorceress':
      return { seer: isSeer(player(g, t[0])) };
    case 'spellcaster':
      a.silence = t[0];
      return null;
    case 'wolves':
      a.wolves = t.slice(0, g.wolfCubRevenge ? 2 : 1);
      a.convert = !!payload.convert && !!livingWith(g, 'alphawolf') && !g.alphaUsed;
      return null;
    case 'bigbadwolf':
      a.bigbadwolf = t[0];
      return null;
    case 'whitewolf':
      a.whitewolf = t[0] ?? null;
      return null;
    case 'witch':
      if (payload.heal != null && g.witchHeal) { a.heal = payload.heal; g.witchHeal = false; }
      if (payload.poison != null && g.witchPoison) { a.poison = payload.poison; g.witchPoison = false; }
      return null;
    case 'serialkiller':
      a.serialkiller = t[0];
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
  if (p.origRole && !p.toldTurned) steps.push('turned');
  if (g.lovers.includes(p.id)) steps.push('lovers');
  if (p.role === 'mason') steps.push('masons');
  if (p.role === 'minion') steps.push('minion');
  if (first && p.role === 'cupid') steps.push('cupid');
  if (first && p.role === 'wildchild') steps.push('wildchild');
  if (p.role === 'bodyguard') steps.push('bodyguard');
  if (p.role === 'doctor') steps.push('doctor');
  if (isSeer(p)) steps.push('seer');
  if (p.role === 'fox' && !p.foxLost) steps.push('fox');
  if (p.role === 'sorceress') steps.push('sorceress');
  if (p.role === 'spellcaster') steps.push('spellcaster');
  if (isWolf(p)) steps.push('wolfvote');
  if (p.role === 'bigbadwolf' && !g.wolfDied) steps.push('bigbadwolf');
  if (p.role === 'whitewolf' && STEPS.whitewolf.active(g)) steps.push('whitewolf');
  if (p.role === 'witch' && (g.witchHeal || g.witchPoison)) steps.push('witch');
  if (p.role === 'serialkiller') steps.push('serialkiller');
  if (p.role === 'cultleader') steps.push('cultleader');
  if (p.role === 'piper') steps.push('piper');
  const acts = steps.filter((x) => !['turned', 'lovers', 'masons', 'minion'].includes(x));
  if (!acts.length) steps.push('suspect');
  return steps;
}

// Info a player sees on their own turn.
export function turnInfo(g, p, id) {
  switch (id) {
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
      };
    }
    default:
      return {};
  }
}

export function markTurned(g, p) {
  p.toldTurned = true;
  g.newWolves = g.newWolves.filter((x) => x !== p.id);
}

// One wolf's vote. When the last living wolf has voted, the victim is settled.
export function applyWolfVote(g, voterId, targets, convert = false, rng = Math.random) {
  const a = g.actions;
  a.wolfVotes = { ...(a.wolfVotes || {}), [voterId]: targets };
  if (player(g, voterId).role === 'alphawolf') a.alphaConvert = !!convert;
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
export function witchTurnInfo(g) {
  const decided = !!g.actions.wolvesFinal;
  const base = stepInfo(g, 'witch');
  return { ...base, decided, victims: decided ? base.victims : [] };
}

export function resolveNight(g) {
  const a = g.actions;
  const deaths = [];
  const dies = (id, cause) => { if (!deaths.some((d) => d.id === id)) deaths.push({ id, cause }); };

  // The Wolf Cub's revenge only lasts one night.
  g.wolfCubRevenge = false;

  const attacks = [];
  for (const t of a.wolves || []) attacks.push({ target: t, source: 'wolves', convert: a.convert && (a.wolves || []).length === 1 });
  if (a.bigbadwolf != null) attacks.push({ target: a.bigbadwolf, source: 'bigbadwolf' });
  if (a.whitewolf != null) attacks.push({ target: a.whitewolf, source: 'whitewolf' });
  if (a.serialkiller != null) attacks.push({ target: a.serialkiller, source: 'serialkiller' });

  const bodyguard = livingWith(g, 'bodyguard');
  if (a.heal === 'pack') a.heal = (a.wolves || [])[0] ?? null;

  for (const atk of attacks) {
    const p = player(g, atk.target);
    if (!p || !p.alive) continue;
    if (PACK_ATTACKS.includes(atk.source) && p.role === 'serialkiller') continue;
    if (a.protect === p.id) continue;
    if (a.heal === p.id && PACK_ATTACKS.includes(atk.source)) continue;
    if (bodyguard && a.guard === p.id) { dies(bodyguard.id, 'bodyguard'); continue; }
    if (PACK_ATTACKS.includes(atk.source) && p.role === 'elder' && !p.elderHit) { p.elderHit = true; continue; }
    if (atk.convert) {
      convertToWolf(g, p);
      g.alphaUsed = true;
      continue;
    }
    dies(p.id, atk.source);
  }

  if (a.poison != null) dies(a.poison, 'poison');

  if (g.knightTarget != null) {
    const w = player(g, g.knightTarget);
    if (w.alive) dies(w.id, 'knight');
    g.knightTarget = null;
  }

  g.news = [];
  killPlayers(g, deaths);
  if (!g.news.length) g.news.push({ type: 'quiet' });

  // Things everyone hears in the morning.
  const tamer = livingWith(g, 'beartamer');
  if (tamer && neighbors(g, tamer.id).some(isWolf)) g.news.push({ type: 'growl' });
  if (a.silence != null && player(g, a.silence).alive && livingWith(g, 'spellcaster')) {
    g.silenced = a.silence;
    g.news.push({ type: 'silenced', id: a.silence });
  }

  g.phase = 'day';
  g.day += 1;
  g.actions = {};
  return g.news;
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
    if (p.role === 'knight' && PACK_ATTACKS.includes(d.cause)) {
      const w = firstWolfClockwise(g, p.id);
      if (w) g.knightTarget = w.id;
    }
    if (p.role === 'hunter') g.pending.push({ type: 'hunter', id: p.id });
    if (g.mayorId === p.id) g.pending.push({ type: 'mayor', id: p.id });
    if (isSeer(p)) {
      const appr = living(g).find((x) => x.role === 'apprenticeseer' && !x.promoted);
      if (appr) appr.promoted = true;
    }
    if (g.lovers.includes(p.id)) {
      const other = g.lovers.find((x) => x !== p.id);
      if (player(g, other).alive) queue.push({ id: other, cause: 'grief' });
    }
    if (g.wildModel === p.id) {
      const wc = living(g).find((x) => x.role === 'wildchild');
      if (wc) convertToWolf(g, wc);
    }
  }
  return killed;
}

// Hunter shots and Mayor hand-over.
export function resolvePending(g, targetId) {
  const item = g.pending.shift();
  if (!item) return;
  if (item.type === 'hunter' && targetId != null) {
    killPlayers(g, [{ id: targetId, cause: 'hunter' }]);
  }
  if (item.type === 'mayor') {
    g.mayorId = targetId ?? null;
    if (targetId != null) g.news.push({ type: 'newMayor', id: targetId });
  }
}

export function pendingTargets(g, item) {
  return living(g).filter((p) => p.id !== item.id);
}

// ---------- day ----------

export function canVote(g, p) {
  return p.alive && g.silenced !== p.id && !p.idiotRevealed;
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
    const weight = Number(voter) === g.mayorId ? 2 : 1;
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

// ---------- winning ----------

export function checkWin(g) {
  if (g.instantWin) return g.instantWin;
  const alive = living(g);
  const ids = (team) => g.players.filter((p) => teamOf(g, p) === team).map((p) => p.id);

  if (!alive.length) return { winner: 'draw', ids: [] };

  if (mixedLovers(g) && alive.length === 2 && g.lovers.every((id) => player(g, id).alive)) {
    return { winner: 'lovers', ids: [...g.lovers] };
  }

  const leader = livingWith(g, 'cultleader');
  if (leader && alive.every((p) => p.id === leader.id || g.cult.includes(p.id))) {
    return { winner: 'cultleader', ids: [leader.id] };
  }

  const piper = livingWith(g, 'piper');
  if (piper && alive.every((p) => p.id === piper.id || g.charmed.includes(p.id))) {
    return { winner: 'piper', ids: [piper.id] };
  }

  if (alive.length === 1 && alive[0].role === 'whitewolf') {
    return { winner: 'whitewolf', ids: [alive[0].id] };
  }

  const killer = livingWith(g, 'serialkiller');
  if (killer && alive.length <= 2) return { winner: 'serialkiller', ids: [killer.id] };

  const pack = alive.filter((p) => isWolf(p) && p.role !== 'whitewolf');
  const white = alive.some((p) => p.role === 'whitewolf');

  if (!pack.length && !white && !killer) return { winner: 'village', ids: ids('village') };

  if (pack.length && !white && !killer && pack.length >= alive.length - pack.length) {
    return { winner: 'wolves', ids: ids('wolves') };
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
