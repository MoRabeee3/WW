// Plays every role in every number of copies, and every pair of roles, in both night styles,
// and checks the game state after each step. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rules.js';
import { ROLES, PACK_ROLES, WOLF_ROLES, randomDeck, copyCap, allowedCounts } from '../js/roles.js';
import { WIN_TEXT, newsText } from '../js/text.js';

const ALL = Object.keys(ROLES);
const SPECIAL = ALL.filter((id) => id !== 'villager');

function rngFrom(seed) {
  let s = seed % 2147483647 || 1;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function randomTargets(tg, rng) {
  const opts = [...(tg?.options || [])];
  const out = [];
  for (let k = 0; k < (tg?.count || 0) && opts.length; k++) out.push(opts.splice(Math.floor(rng() * opts.length), 1)[0].id);
  return out;
}

// Things that must always be true.
function checkState(g, where) {
  const ids = new Set(g.players.map((p) => p.id));
  const msg = (m) => `${where}: ${m} | roles ${g.players.map((p) => `${p.role}${p.alive ? '' : '†'}`).join(' ')}`;
  for (const n of g.news) {
    if (n.type === 'death') assert.equal(R.player(g, n.id).alive, false, msg('announced dead but alive'));
    assert.ok(newsText(n, g).length > 0, msg(`empty news ${n.type}`));
    if (n.type === 'death') assert.ok(!Object.values(ROLES).some((r) => newsText(n, g).includes(` ${r.name}.`)), msg('news names a role'));
  }
  if (g.lovers.length === 2) {
    const [a, b] = g.lovers.map((i) => R.player(g, i));
    assert.equal(a.alive, b.alive, msg('one lover alive, one dead'));
  }
  for (const id of g.silenced || []) assert.ok(ids.has(id), msg('silenced unknown player'));
  for (const p of g.players) {
    if (p.origRole) assert.ok(WOLF_ROLES.includes(p.role), msg('turned player is not a wolf'));
    if (p.alive && p.role === 'doppelganger') assert.ok(p.copy == null || R.player(g, p.copy).alive, msg('doppelganger kept role after copy died'));
    assert.ok(ROLES[p.role], msg(`unknown role ${p.role}`));
  }
  if (g.winner) {
    assert.ok(WIN_TEXT[g.winner.winner], msg(`unknown winner ${g.winner.winner}`));
    for (const id of g.winner.ids) assert.ok(ids.has(id), msg('winner id unknown'));
    if (g.winner.winner !== 'draw' && g.winner.winner !== 'village' && g.winner.winner !== 'wolves') {
      assert.ok(g.winner.ids.length > 0, msg('solo winner with no ids'));
    }
  }
}

function resolveAllPending(g, rng) {
  let guard = 0;
  while (g.pending.length && guard++ < 100) {
    const item = g.pending[0];
    const opts = R.pendingTargets(g, item);
    const target = opts.length && rng() < 0.8 ? opts[Math.floor(rng() * opts.length)].id : null;
    R.resolvePending(g, target);
  }
  assert.equal(g.pending.length, 0, 'pending never cleared');
  if (g.mayorId != null) assert.ok(R.player(g, g.mayorId).alive, 'dead mayor still in office');
}

function passNight(g, rng) {
  R.startNight(g);
  const order = R.turnOrder(g);
  for (const id of order) {
    const p = R.player(g, id);
    assert.ok(p.alive, 'dead player got a turn');
    for (const step of R.playerSteps(g, p)) {
      if (step === 'wolfvote') {
        const tg = R.stepTargets(g, 'wolves');
        R.applyWolfVote(g, p.id, randomTargets(tg, rng), rng() < 0.4, rng);
      } else if (step === 'witch') {
        const info = R.witchTurnInfo(g, p);
        const heal = info.canHeal && rng() < 0.4 ? (info.decided ? info.victims[0]?.id ?? null : 'pack') : null;
        const poison = info.canPoison && rng() < 0.3 && info.poisonOptions.length ? info.poisonOptions[Math.floor(rng() * info.poisonOptions.length)].id : null;
        R.applyStep(g, 'witch', { heal, poison }, p);
      } else if (step === 'turned') {
        R.markTurned(g, p);
      } else if (step === 'notes') {
        assert.ok(R.turnInfo(g, p, 'notes').notes.length);
        R.readNotes(g, p);
      } else if (step === 'copied') {
        assert.notEqual(p.role, 'doppelganger');
        R.markCopied(g, p);
      } else if (step === 'littlegirl') {
        R.applyStep(g, 'littlegirl', { peek: rng() < 0.6, roll: rng(), pick: rng() }, p);
      } else if (['lovers', 'masons', 'minion', 'suspect', 'idle'].includes(step)) {
        R.turnInfo(g, p, step);
      } else {
        const tg = R.stepTargets(g, step, p);
        assert.ok(tg, `no targets for ${step}`);
        for (const o of tg.options) assert.ok(o.alive, `dead option for ${step}`);
        const res = R.applyStep(g, step, { targets: randomTargets(tg, rng) }, p);
        if (step === 'seer' && res) assert.ok(ROLES[res.role], 'seer saw an unknown role');
      }
    }
  }
  R.finalizeWolves(g, rng);
  R.resolveNight(g);
}

function calledNight(g, rng) {
  R.startNight(g);
  for (const step of g.nightSteps) {
    if (!R.isStepActive(g, step)) continue;
    const holders = step === 'wolves' ? R.living(g).filter(R.isWolf) : R.holders(g, step);
    holders.forEach((p) => R.readNotes(g, p));
    if (['lovers', 'masons', 'minion', 'newwolves', 'copied'].includes(step)) {
      R.stepInfo(g, step);
      R.applyStep(g, step, {});
    } else if (step === 'littlegirl') {
      R.applyStep(g, 'littlegirl', { peek: rng() < 0.6, roll: rng(), pick: rng() });
    } else if (step === 'witch') {
      const info = R.stepInfo(g, 'witch');
      const heal = info.canHeal && rng() < 0.4 ? info.victims[0]?.id ?? null : null;
      const poison = info.canPoison && rng() < 0.3 && info.poisonOptions.length ? info.poisonOptions[0].id : null;
      R.applyStep(g, 'witch', { heal, poison });
    } else {
      const tg = R.stepTargets(g, step);
      assert.ok(tg, `no targets for ${step}`);
      R.applyStep(g, step, { targets: randomTargets(tg, rng), convert: rng() < 0.4 });
    }
  }
  R.resolveNight(g);
}

function playGame(deck, style, seed) {
  const rng = rngFrom(seed);
  const names = deck.map((_, i) => `P${i}`);
  const g = R.createGame({ names, deck, rng, settings: { nightStyle: style, electMayor: rng() < 0.5 } });
  if (g.settings.electMayor) R.electMayor(g, Math.floor(rng() * names.length));
  const where = `${style} seed ${seed}`;
  for (let round = 0; round < 80; round++) {
    if (style === 'pass') passNight(g, rng); else calledNight(g, rng);
    checkState(g, `${where} night ${g.night}`);
    resolveAllPending(g, rng);
    checkState(g, `${where} morning ${g.day}`);
    if (R.finishIfWon(g)) break;
    // Day powers, used at random.
    for (const p of R.living(g)) {
      for (const pw of R.dayPowers(g, p)) {
        if (!pw.ready || rng() < 0.5 || !p.alive) continue;
        const opts = R.dayPowerTargets(g, p);
        const used = R.useDayPower(g, p, pw.id, opts.length ? opts[Math.floor(rng() * opts.length)].id : null);
        assert.ok(used || (pw.id !== 'mayor' && !opts.length), 'ready power failed');
        checkState(g, `${where} power ${pw.id} day ${g.day}`);
        resolveAllPending(g, rng);
      }
    }
    if (R.finishIfWon(g)) break;
    const votes = {};
    for (const v of R.voters(g)) {
      assert.ok(v.alive && !(g.silenced || []).includes(v.id) && !v.idiotRevealed, 'bad voter');
      const opts = R.living(g).filter((p) => p.id !== v.id);
      votes[v.id] = opts.length && rng() < 0.9 ? opts[Math.floor(rng() * opts.length)].id : null;
    }
    R.eliminate(g, R.countVotes(g, votes).out);
    R.endDay(g);
    for (const p of R.living(g)) assert.ok(p.toughWound == null || p.toughWound > g.day, 'wounded Tough Guy outlived the day');
    checkState(g, `${where} vote ${g.day}`);
    resolveAllPending(g, rng);
    if (R.finishIfWon(g)) break;
  }
  assert.ok(g.winner, `${where}: game did not end. Left: ${R.living(g).map((p) => p.role).join(', ')}`);
  checkState(g, `${where} end`);
  return g;
}

// A deck with `copies` of role plus wolves and villagers so the game can run.
function deckWith(entries, size) {
  const deck = [];
  for (const [id, c] of entries) for (let i = 0; i < c; i++) deck.push(id);
  if (!deck.some((id) => PACK_ROLES.includes(id))) deck.push('werewolf');
  if (deck.length < 6 && deck.filter((id) => PACK_ROLES.includes(id)).length < 2) deck.push('werewolf');
  while (deck.length < size) deck.push('villager');
  if (deck.every((id) => WOLF_ROLES.includes(id))) deck.push('villager');
  return deck;
}

test('every role, 1 to 4 copies, both night styles', () => {
  let games = 0;
  for (const id of SPECIAL) {
    const max = id === 'werewolf' ? 4 : Math.min(4, ROLES[id].max);
    for (let c = 1; c <= max; c++) {
      if (ROLES[id].counts && !ROLES[id].counts.includes(c)) continue;
      for (const style of ['pass', 'called']) {
        for (let seed = 1; seed <= 12; seed++) {
          const extra = id === 'apprenticeseer' || id === 'sorceress' ? [['seer', 1]] : [];
          const deck = deckWith([[id, c], ...extra, ...(id === 'whitewolf' ? [['werewolf', 2]] : [])], 8 + (seed % 6));
          playGame(deck, style, seed * 131 + c * 7 + id.length);
          games++;
        }
      }
    }
  }
  assert.ok(games > 1500, `played ${games}`);
});

test('every pair of roles, 2 copies each where allowed, both night styles', () => {
  let games = 0;
  for (const a of SPECIAL) {
    for (const b of SPECIAL) {
      if (a > b) continue;
      const ca = ROLES[a].max >= 2 ? 2 : 1;
      const cb = ROLES[b].max >= 2 ? 2 : 1;
      const entries = a === b ? [[a, Math.min(4, ca + cb)]] : [[a, ca], [b, cb]];
      for (const style of ['pass', 'called']) {
        playGame(deckWith(entries, 12), style, a.length * 977 + b.length * 31 + (style === 'pass' ? 1 : 2) + games);
        games++;
      }
    }
  }
  assert.ok(games > 900, `played ${games}`);
});

test('random pool deals from every kind of pool play to the end', () => {
  const rng = rngFrom(2024);
  const pools = [ALL, ['werewolf', 'seer'], ['werewolf', 'villager'], ['wolfcub', 'bigbadwolf', 'alphawolf'],
    ['werewolf', 'witch', 'hunter', 'bodyguard', 'doctor', 'seer'], ['werewolf', 'tanner', 'angel', 'piper', 'cultleader', 'serialkiller', 'whitewolf']];
  for (let i = 0; i < 40; i++) pools.push(ALL.filter(() => rng() < 0.3).concat(PACK_ROLES[Math.floor(rng() * PACK_ROLES.length)]));
  let games = 0;
  for (const pool of pools) {
    for (let n = 5; n <= 20; n += 3) {
      const deck = randomDeck(pool, n, rng);
      for (const style of ['pass', 'called']) { playGame(deck, style, games * 17 + n); games++; }
    }
  }
  assert.ok(games > 500);
});

test('deal rules hold for repeated roles', () => {
  const rng = rngFrom(77);
  const seen = {};
  for (let i = 0; i < 3000; i++) {
    const n = 5 + Math.floor(rng() * 16);
    const deck = randomDeck(ALL, n, rng);
    const count = (id) => deck.filter((x) => x === id).length;
    for (const id of new Set(deck)) {
      if (id === 'villager' || id === 'werewolf') continue;
      assert.ok(count(id) <= copyCap(id, n), `${id} x${count(id)} at ${n} players`);
      seen[`${id}x${count(id)}`] = true;
    }
    assert.ok(count('cupid') <= 1 && count('serialkiller') + count('whitewolf') <= 1);
    const pack = deck.filter((x) => PACK_ROLES.includes(x)).length;
    assert.ok(pack >= 1 && pack < Math.max(2, n / 3));
    if (count('mason')) assert.ok(count('mason') >= 2 && n >= 7);
    if (!deck.includes('seer')) for (const id of ['apprenticeseer', 'sorceress']) assert.equal(count(id), 0);
  }
  // Repeats really happen.
  for (const k of ['seerx2', 'doctorx2', 'witchx2', 'hunterx2', 'bodyguardx2', 'wolfcubx2']) assert.ok(seen[k], `never saw ${k}`);
});

test('exact roles allow repeats too, except the one-only roles', () => {
  assert.deepEqual(allowedCounts('seer'), [0, 1, 2, 3, 4]);
  assert.deepEqual(allowedCounts('cupid'), [0, 1]);
  assert.deepEqual(allowedCounts('mason'), [0, 2, 3, 4]);
});
