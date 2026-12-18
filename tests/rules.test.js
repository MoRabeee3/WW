import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rules.js';
import { validateSetup, buildDeck, suggestedRoles, ROLES } from '../js/roles.js';

// Build a game with roles in seat order: make(['werewolf', 'seer', ...])
function make(roles, settings = {}) {
  const names = roles.map((r, i) => `P${i}`);
  const g = R.createGame({ names, roleCounts: { werewolf: 1 }, settings });
  g.players.forEach((p, i) => { p.role = roles[i]; });
  g.deck = [...roles];
  return g;
}
const id = (g, role, n = 0) => g.players.filter((p) => p.role === role)[n].id;
const alive = (g, i) => R.player(g, i).alive;

// Run one night. acts: { stepId: payload }
function night(g, acts = {}) {
  R.startNight(g);
  const results = {};
  for (const step of g.nightSteps) {
    if (!R.isStepActive(g, step)) continue;
    if (!(step in acts) && R.stepTargets(g, step)) continue;
    results[step] = R.applyStep(g, step, acts[step] || {});
  }
  R.resolveNight(g);
  return results;
}
const t = (...ids) => ({ targets: ids });

// ---------- setup ----------

test('deck fills with villagers', () => {
  assert.deepEqual(buildDeck({ werewolf: 2, seer: 1 }, 6).sort(), ['seer', 'villager', 'villager', 'villager', 'werewolf', 'werewolf']);
});

test('setup validation', () => {
  assert.equal(validateSetup({ werewolf: 1 }, 5).length, 0);
  assert.ok(validateSetup({ seer: 1 }, 5).length > 0, 'needs a wolf');
  assert.ok(validateSetup({ werewolf: 1 }, 4).length > 0, 'needs 5 players');
  assert.ok(validateSetup({ werewolf: 6 }, 5).length > 0, 'too many roles');
  assert.ok(validateSetup({ werewolf: 1, mason: 1 }, 6).length > 0, 'masons come in 2 or 3');
});

test('suggested mix is valid for 5 to 20 players', () => {
  for (let n = 5; n <= 20; n++) assert.equal(validateSetup(suggestedRoles(n), n).length, 0, `n=${n}`);
});

test('createGame deals every card once', () => {
  const g = R.createGame({ names: ['a', 'b', 'c', 'd', 'e', 'f'], roleCounts: { werewolf: 2, seer: 1 } });
  assert.deepEqual(g.players.map((p) => p.role).sort(), ['seer', 'villager', 'villager', 'villager', 'werewolf', 'werewolf']);
});

test('every role has a name, icon and description', () => {
  for (const [k, r] of Object.entries(ROLES)) assert.ok(r.name && r.icon && r.desc, k);
});

// ---------- core ----------

test('wolves kill their victim', () => {
  const g = make(['werewolf', 'seer', 'doctor', 'villager', 'villager']);
  night(g, { wolves: t(3) });
  assert.equal(alive(g, 3), false);
  assert.equal(g.day, 1);
});

test('doctor saves the victim, can repeat a target, and self-protects only once', () => {
  const g = make(['werewolf', 'seer', 'doctor', 'villager', 'villager']);
  night(g, { wolves: t(3), doctor: t(3) });
  assert.equal(alive(g, 3), true);
  assert.ok(g.news.some((n) => n.type === 'quiet'));
  R.startNight(g);
  assert.ok(R.stepTargets(g, 'doctor').options.some((p) => p.id === 3), 'same player again is fine');
  R.applyStep(g, 'doctor', t(2));
  R.resolveNight(g);
  R.startNight(g);
  assert.ok(!R.stepTargets(g, 'doctor').options.some((p) => p.id === 2), 'no second self-protect');
});

test('seer sees the exact role, a Lycan included', () => {
  const g = make(['werewolf', 'seer', 'lycan', 'minion', 'villager']);
  R.startNight(g);
  assert.equal(R.applyStep(g, 'seer', t(0)).role, 'werewolf');
  assert.equal(R.applyStep(g, 'seer', t(2)).role, 'lycan');
  assert.equal(R.applyStep(g, 'seer', t(3)).role, 'minion');
  assert.equal(R.applyStep(g, 'seer', t(4)).role, 'villager');
});

test('a Lycan attacked by the wolves becomes a werewolf', () => {
  const g = make(['werewolf', 'lycan', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1) });
  assert.equal(alive(g, 1), true);
  assert.equal(R.player(g, 1).role, 'werewolf');
  assert.equal(R.player(g, 1).origRole, 'lycan');
  assert.ok(R.playerSteps(g, R.player(g, 1)).includes('turned'));
});

test('tanner only gets a skip; witch can skip and keep both potions', () => {
  const g = make(['werewolf', 'tanner', 'witch', 'villager', 'villager', 'villager']);
  R.startNight(g);
  assert.deepEqual(R.playerSteps(g, R.player(g, 1)), ['idle']);
  assert.deepEqual(R.playerSteps(g, R.player(g, 3)), ['suspect']);
  R.applyStep(g, 'witch', { heal: null, poison: null }, R.player(g, 2));
  R.applyWolfVote(g, 0, [3]);
  R.resolveNight(g);
  assert.equal(alive(g, 3), false);
  const w = R.player(g, 2);
  assert.ok(!w.healUsed && !w.poisonUsed);
});

test('village wins when wolves are gone', () => {
  const g = make(['werewolf', 'seer', 'villager', 'villager', 'villager']);
  g.phase = 'day'; g.day = 1;
  R.eliminate(g, 0);
  assert.equal(R.checkWin(g).winner, 'village');
});

test('wolves win at parity', () => {
  const g = make(['werewolf', 'werewolf', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(2) });
  assert.equal(R.checkWin(g).winner, 'wolves');
});

test('no winner mid-game', () => {
  const g = make(['werewolf', 'seer', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(2) });
  assert.equal(R.checkWin(g), null);
});

test('vote: majority, tie and mayor', () => {
  const g = make(['werewolf', 'seer', 'villager', 'villager', 'villager']);
  assert.equal(R.countVotes(g, { 1: 0, 2: 0, 3: 4 }).out, 0);
  assert.equal(R.countVotes(g, { 1: 0, 2: 4 }).out, null);
  g.mayorId = 2;
  assert.equal(R.countVotes(g, { 1: 0, 2: 4 }).out, 4, 'mayor counts twice');
  assert.equal(R.countVotes(g, { 1: 0, 3: 0, 2: 4 }).out, 4, 'mayor breaks a tie');
});

test('first night order skips missing roles and fakes dead ones', () => {
  const g = make(['werewolf', 'seer', 'doctor', 'villager', 'villager']);
  R.startNight(g);
  assert.deepEqual(g.nightSteps, ['doctor', 'seer', 'wolves']);
  R.player(g, 1).alive = false;
  assert.equal(R.isStepActive(g, 'seer'), false);
});

// ---------- group B ----------

test('hunter aims at night and takes the target down on death', () => {
  const g = make(['werewolf', 'hunter', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(2), hunter: t(3) });
  assert.equal(R.player(g, 1).aim, 3);
  night(g, { wolves: t(1), hunter: t(0) });
  assert.equal(alive(g, 1), false);
  assert.equal(alive(g, 0), false, 'the new aim dies with the Hunter');
  assert.equal(alive(g, 3), true, 'the old aim is safe');
  assert.ok(!g.pending.some((x) => x.type === 'hunter'), 'no shot after death');
  assert.equal(R.checkWin(g).winner, 'village');
});

test('hunter voted out takes the aim with him; no aim, nobody dies', () => {
  const g = make(['werewolf', 'hunter', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(2), hunter: t(4) });
  R.eliminate(g, 1);
  assert.equal(alive(g, 4), false);
  const h2 = make(['werewolf', 'hunter', 'villager', 'villager', 'villager', 'villager']);
  R.eliminate(h2, 1);
  assert.equal(R.living(h2).length, 5);
});

test('witch heals and poisons once each', () => {
  const g = make(['werewolf', 'witch', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(2), witch: { heal: 2, poison: 3 } });
  assert.equal(alive(g, 2), true);
  assert.equal(alive(g, 3), false);
  R.startNight(g);
  assert.equal(R.isStepActive(g, 'witch'), false);
});

test('cupid lovers die together and mixed lovers win', () => {
  const g = make(['werewolf', 'cupid', 'villager', 'villager', 'villager', 'villager']);
  night(g, { cupid: t(0, 2), wolves: t(3) });
  assert.deepEqual(g.lovers, [0, 2]);
  assert.equal(R.teamOf(g, R.player(g, 0)), 'lovers');
  g.phase = 'day';
  R.eliminate(g, 2);
  assert.equal(alive(g, 0), false, 'wolf died of grief');

  const h = make(['werewolf', 'cupid', 'villager', 'villager', 'villager']);
  night(h, { cupid: t(0, 2), wolves: t(1) });
  R.killPlayers(h, [{ id: 3, cause: 'vote' }, { id: 4, cause: 'vote' }]);
  assert.equal(R.checkWin(h).winner, 'lovers');
});

test('bodyguard takes the hit, survives the first and dies on the second', () => {
  const g = make(['werewolf', 'bodyguard', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(2), bodyguard: t(2) });
  assert.equal(alive(g, 2), true);
  assert.equal(alive(g, 1), true, 'first hit survived');
  night(g, { wolves: t(3), bodyguard: t(3) });
  assert.equal(alive(g, 3), true);
  assert.equal(alive(g, 1), false, 'second hit kills');
});

test('a bodyguard attacked directly survives once', () => {
  const g = make(['werewolf', 'bodyguard', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1), bodyguard: t(2) });
  assert.equal(alive(g, 1), true);
  night(g, { wolves: t(1), bodyguard: t(2) });
  assert.equal(alive(g, 1), false);
});

test('masons and minion see their info on night 1', () => {
  const g = make(['werewolf', 'mason', 'mason', 'minion', 'villager', 'villager']);
  R.startNight(g);
  assert.deepEqual(g.nightSteps, ['masons', 'minion', 'wolves']);
  assert.deepEqual(R.stepInfo(g, 'masons').players.map((p) => p.id), [1, 2]);
  assert.deepEqual(R.stepInfo(g, 'minion').players.map((p) => p.id), [0]);
});

test('village idiot survives the vote and loses the vote', () => {
  const g = make(['werewolf', 'villageidiot', 'villager', 'villager', 'villager']);
  R.eliminate(g, 1);
  assert.equal(alive(g, 1), true);
  assert.equal(R.canVote(g, R.player(g, 1)), false);
  R.eliminate(g, 1);
  assert.equal(alive(g, 1), false, 'second time they die');
});

test('elder survives the first wolf attack only', () => {
  const g = make(['werewolf', 'elder', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1) });
  assert.equal(alive(g, 1), true);
  night(g, { wolves: t(1) });
  assert.equal(alive(g, 1), false);
});

test('mayor hands over the title on death', () => {
  const g = make(['werewolf', 'villager', 'villager', 'villager', 'villager', 'villager']);
  R.electMayor(g, 2);
  night(g, { wolves: t(2) });
  assert.deepEqual(g.pending, [{ type: 'farewell', id: 2 }, { type: 'mayor', id: 2 }]);
  R.resolvePending(g, null);
  R.resolvePending(g, 3);
  assert.equal(g.mayorId, 3);
});

test('tanner wins when voted out', () => {
  const g = make(['werewolf', 'tanner', 'villager', 'villager', 'villager']);
  g.phase = 'day'; g.day = 2;
  R.eliminate(g, 1);
  assert.equal(R.checkWin(g).winner, 'tanner');
});

test('minion wins with the wolves', () => {
  const g = make(['werewolf', 'minion', 'villager', 'villager', 'villager']);
  R.killPlayers(g, [{ id: 2, cause: 'vote' }, { id: 3, cause: 'vote' }]);
  assert.equal(R.checkWin(g), null, 'minion counts as a non-wolf');
  R.killPlayers(g, [{ id: 4, cause: 'vote' }]);
  const w = R.checkWin(g);
  assert.equal(w.winner, 'wolves');
  assert.ok(w.ids.includes(1));
});

// ---------- group C ----------

test('fox finds wolves among neighbors and loses power on a miss', () => {
  const g = make(['villager', 'werewolf', 'villager', 'fox', 'villager', 'villager', 'villager']);
  R.startNight(g);
  assert.equal(R.applyStep(g, 'fox', t(2)).wolf, true);
  assert.equal(R.applyStep(g, 'fox', t(5)).wolf, false);
  assert.equal(R.isStepActive(g, 'fox'), false);
});

test('knight kills the first wolf clockwise the next night', () => {
  const g = make(['villager', 'knight', 'villager', 'werewolf', 'werewolf', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1) });
  assert.deepEqual(g.knightTargets, [3]);
  night(g, { wolves: t(0) });
  assert.equal(alive(g, 3), false);
  assert.equal(alive(g, 4), true);
});

test('bear growls next to a wolf', () => {
  const g = make(['villager', 'beartamer', 'werewolf', 'villager', 'villager']);
  night(g, { wolves: t(3) });
  assert.ok(g.news.some((n) => n.type === 'growl'));
  const h = make(['villager', 'beartamer', 'villager', 'werewolf', 'villager']);
  night(h, { wolves: t(4) });
  assert.ok(!h.news.some((n) => n.type === 'growl'));
});

test('prince survives the first vote', () => {
  const g = make(['werewolf', 'prince', 'villager', 'villager', 'villager']);
  R.eliminate(g, 1);
  assert.equal(alive(g, 1), true);
  R.eliminate(g, 1);
  assert.equal(alive(g, 1), false);
});

test('apprentice seer takes over', () => {
  const g = make(['werewolf', 'seer', 'apprenticeseer', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1) });
  R.startNight(g);
  assert.equal(R.isStepActive(g, 'seer'), true);
  assert.equal(R.applyStep(g, 'seer', t(0)).wolf, true);
});

test('spellcaster silences a player for the day', () => {
  const g = make(['werewolf', 'spellcaster', 'villager', 'villager', 'villager', 'villager']);
  night(g, { spellcaster: t(2), wolves: t(3) });
  assert.deepEqual(g.silenced, [2]);
  assert.equal(R.canVote(g, R.player(g, 2)), false);
  R.startNight(g);
  assert.deepEqual(g.silenced, []);
});

// ---------- group D ----------

test('wolf cub death gives two kills next night', () => {
  const g = make(['werewolf', 'wolfcub', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(2) });
  g.phase = 'day';
  R.eliminate(g, 1);
  assert.equal(g.wolfCubRevenge, true);
  R.startNight(g);
  assert.equal(R.stepTargets(g, 'wolves').count, 2);
  R.applyStep(g, 'wolves', t(3, 4));
  R.resolveNight(g);
  assert.equal(alive(g, 3), false);
  assert.equal(alive(g, 4), false);
  assert.equal(g.wolfCubRevenge, false);
});

test('big bad wolf kills twice until a wolf dies', () => {
  const g = make(['werewolf', 'bigbadwolf', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(2), bigbadwolf: t(3) });
  assert.equal(alive(g, 2), false);
  assert.equal(alive(g, 3), false);
  g.phase = 'day';
  R.eliminate(g, 0);
  R.startNight(g);
  assert.equal(R.isStepActive(g, 'bigbadwolf'), false);
});

test('alpha wolf converts once', () => {
  const g = make(['alphawolf', 'seer', 'villager', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: { targets: [2], convert: true } });
  assert.equal(alive(g, 2), true);
  assert.equal(R.player(g, 2).role, 'werewolf');
  assert.equal(R.player(g, 2).origRole, 'villager');
  assert.equal(g.alphaUsed, true);
  R.startNight(g);
  assert.equal(R.isStepActive(g, 'newwolves'), true);
  assert.equal(R.stepInfo(g, 'wolves').canConvert, false);
});

test('sorceress finds the seer', () => {
  const g = make(['werewolf', 'sorceress', 'seer', 'villager', 'villager']);
  R.startNight(g);
  assert.equal(R.applyStep(g, 'sorceress', t(2)).seer, true);
  assert.equal(R.applyStep(g, 'sorceress', t(3)).seer, false);
});

test('white werewolf kills a wolf on even nights and wins alone', () => {
  const g = make(['werewolf', 'whitewolf', 'villager', 'villager', 'villager', 'villager', 'villager']);
  R.startNight(g);
  assert.equal(R.isStepActive(g, 'whitewolf'), false, 'odd night');
  R.applyStep(g, 'wolves', t(2));
  R.resolveNight(g);
  night(g, { wolves: t(3), whitewolf: t(0) });
  assert.equal(alive(g, 0), false);
  assert.equal(R.checkWin(g), null);
  R.killPlayers(g, [4, 5, 6].map((i) => ({ id: i, cause: 'vote' })));
  assert.equal(R.checkWin(g).winner, 'whitewolf');
});

// ---------- group E ----------

test('wolves can kill the serial killer; the killer wins at the end', () => {
  const g = make(['werewolf', 'serialkiller', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1), serialkiller: t(2) });
  assert.equal(alive(g, 1), false);
  const h = make(['werewolf', 'serialkiller', 'villager', 'villager', 'villager']);
  night(h, { wolves: t(2), serialkiller: t(0) });
  assert.equal(alive(h, 0), false);
  assert.equal(R.checkWin(h), null);
  R.killPlayers(h, [{ id: 3, cause: 'vote' }]);
  assert.equal(R.checkWin(h).winner, 'serialkiller');
});

test('cult leader wins when everyone alive is in the cult', () => {
  const g = make(['werewolf', 'cultleader', 'villager', 'villager', 'villager']);
  night(g, { cultleader: t(0), wolves: t(2) });
  night(g, { cultleader: t(3), wolves: t(4) });
  assert.equal(R.checkWin(g).winner, 'cultleader');
});

test('piper wins when everyone else is charmed', () => {
  const g = make(['werewolf', 'piper', 'villager', 'villager', 'villager', 'villager']);
  night(g, { piper: t(0, 2), wolves: t(3) });
  assert.equal(R.checkWin(g), null);
  night(g, { piper: t(4, 5), wolves: t(2) });
  assert.equal(R.checkWin(g).winner, 'piper');
});

test('wild child turns wolf when the role model dies', () => {
  const g = make(['werewolf', 'wildchild', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wildchild: t(2), wolves: t(2) });
  assert.equal(R.player(g, 1).role, 'werewolf');
  assert.equal(R.teamOf(g, R.player(g, 1)), 'wolves');
});

test('angel wins only on night 1 or day 1', () => {
  const g = make(['werewolf', 'angel', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1) });
  assert.equal(R.checkWin(g).winner, 'angel');

  const h = make(['werewolf', 'angel', 'villager', 'villager', 'villager', 'villager']);
  night(h, { wolves: t(2) });
  R.eliminate(h, 3);
  night(h, { wolves: t(4) });
  R.eliminate(h, 1);
  assert.notEqual(R.checkWin(h)?.winner, 'angel');
  assert.equal(R.teamOf(h, R.player(h, 1)), 'village');
});

test('a full random game always ends', () => {
  const roleSets = [
    { werewolf: 2, seer: 1, doctor: 1, hunter: 1, witch: 1, cupid: 1 },
    { werewolf: 1, wolfcub: 1, bigbadwolf: 1, fox: 1, knight: 1, beartamer: 1, prince: 1, apprenticeseer: 1, spellcaster: 1, sorceress: 1 },
    { werewolf: 1, alphawolf: 1, whitewolf: 1, serialkiller: 1, cultleader: 1, piper: 1, wildchild: 1, angel: 1, tanner: 1, elder: 1, villageidiot: 1, mason: 2, minion: 1, lycan: 1, bodyguard: 1 },
  ];
  let seed = 7;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (list) => list[Math.floor(rng() * list.length)];

  for (const roleCounts of roleSets) {
    for (let run = 0; run < 200; run++) {
      const names = Array.from({ length: 18 }, (_, i) => `P${i}`);
      const g = R.createGame({ names, roleCounts, rng });
      let guard = 0;
      while (!R.finishIfWon(g) && guard++ < 60) {
        R.startNight(g);
        for (const step of g.nightSteps) {
          if (!R.isStepActive(g, step)) continue;
          const tg = R.stepTargets(g, step);
          let payload = {};
          if (tg && tg.options.length) {
            const opts = [...tg.options];
            const targets = [];
            for (let k = 0; k < tg.count && opts.length; k++) targets.push(opts.splice(Math.floor(rng() * opts.length), 1)[0].id);
            payload = { targets, convert: rng() < 0.3 };
          }
          if (step === 'witch') {
            const info = R.stepInfo(g, step);
            payload = { heal: info.victims[0]?.id ?? null, poison: rng() < 0.3 ? pick(info.poisonOptions).id : null };
          }
          R.applyStep(g, step, payload);
        }
        R.resolveNight(g);
        while (g.pending.length) R.resolvePending(g, pick(R.living(g))?.id ?? null);
        if (R.finishIfWon(g)) break;
        const votes = {};
        for (const v of R.voters(g)) votes[v.id] = pick(R.living(g)).id;
        R.eliminate(g, R.countVotes(g, votes).out);
        while (g.pending.length) R.resolvePending(g, pick(R.living(g))?.id ?? null);
      }
      assert.ok(g.winner, `game did not end: ${JSON.stringify(R.living(g).map((p) => p.role))}`);
    }
  }
});

// ---------- random pool ----------

import { randomDeck, validatePool, PACK_ROLES, wolfRange, copyCap, ONLY_ONE } from '../js/roles.js';

test('random deck: right size and stays in the pool', () => {
  let seed = 3;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pools = [
    Object.keys(ROLES),
    ['werewolf', 'seer', 'doctor', 'villager'],
    ['wolfcub', 'witch', 'hunter', 'cupid', 'tanner'],
  ];
  for (const pool of pools) {
    for (let n = 5; n <= 20; n++) {
      for (let i = 0; i < 20; i++) {
        const deck = randomDeck(pool, n, rng);
        assert.equal(deck.length, n);
        assert.ok(deck.some((id) => PACK_ROLES.includes(id)), 'has a wolf');
        assert.ok(deck.every((id) => pool.includes(id) || id === 'villager'), 'inside pool');
        assert.ok(deck.some((id) => !PACK_ROLES.includes(id) && id !== 'whitewolf'), 'has a non-wolf');
      }
    }
  }
  assert.ok(validatePool(['seer'], 6).length > 0);
  assert.equal(validatePool(['werewolf'], 6).length, 0);
});

test('pool games call every pooled role at night, even if not dealt', () => {
  const g = make(['werewolf', 'villager', 'villager', 'villager', 'villager']);
  g.pool = ['werewolf', 'seer', 'witch'];
  R.startNight(g);
  assert.deepEqual(g.nightSteps, ['seer', 'wolves', 'witch']);
  assert.equal(R.isStepActive(g, 'seer'), false);
});

// ---------- pass-the-phone nights ----------

test('player steps: actions, info and a dummy pick for the powerless', () => {
  const g = make(['werewolf', 'seer', 'mason', 'mason', 'villager', 'cupid', 'bigbadwolf']);
  R.startNight(g);
  assert.deepEqual(R.playerSteps(g, R.player(g, 0)), ['wolfvote']);
  assert.deepEqual(R.playerSteps(g, R.player(g, 1)), ['seer']);
  assert.deepEqual(R.playerSteps(g, R.player(g, 2)), ['masons', 'suspect']);
  assert.deepEqual(R.playerSteps(g, R.player(g, 4)), ['suspect']);
  assert.deepEqual(R.playerSteps(g, R.player(g, 5)), ['cupid']);
  assert.deepEqual(R.playerSteps(g, R.player(g, 6)), ['wolfvote', 'bigbadwolf']);
  assert.deepEqual(R.turnInfo(g, R.player(g, 2), 'masons').players.map((p) => p.id), [3]);
});

test('wolf votes: majority wins, settled when the last wolf votes', () => {
  const g = make(['werewolf', 'werewolf', 'werewolf', 'villager', 'villager', 'villager', 'villager', 'villager']);
  R.startNight(g);
  R.applyWolfVote(g, 0, [3]);
  R.applyWolfVote(g, 1, [4]);
  assert.equal(R.wolvesDecided(g), false);
  R.applyWolfVote(g, 2, [4]);
  assert.equal(R.wolvesDecided(g), true);
  assert.deepEqual(g.actions.wolves, [4]);
  R.resolveNight(g);
  assert.equal(alive(g, 4), false);
});

test('witch can save the victim blindly before the wolves decide', () => {
  const g = make(['villager', 'witch', 'werewolf', 'villager', 'villager', 'villager']);
  R.startNight(g);
  assert.equal(R.witchTurnInfo(g).decided, false);
  R.applyStep(g, 'witch', { heal: 'pack' });
  R.applyWolfVote(g, 2, [3]);
  R.resolveNight(g);
  assert.equal(alive(g, 3), true);
  assert.equal(R.player(g, 1).healUsed, true);
});

test('a turned player is told once', () => {
  const g = make(['alphawolf', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
  R.startNight(g);
  R.applyWolfVote(g, 0, [1], true);
  R.resolveNight(g);
  R.startNight(g);
  const p = R.player(g, 1);
  assert.deepEqual(R.playerSteps(g, p), ['turned', 'wolfvote']);
  R.markTurned(g, p);
  assert.deepEqual(R.playerSteps(g, p), ['wolfvote']);
});

test('wolf cub revenge in pass mode takes the top two', () => {
  const g = make(['werewolf', 'werewolf', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
  g.wolfCubRevenge = true;
  R.startNight(g);
  R.applyWolfVote(g, 0, [2, 3]);
  R.applyWolfVote(g, 1, [3, 4]);
  assert.equal(g.actions.wolves.length, 2);
  assert.ok(g.actions.wolves.includes(3));
});

test('random deck follows the deal rules', () => {
  let seed = 11;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pools = [Object.keys(ROLES), ['werewolf', 'seer'], ['alphawolf', 'wolfcub', 'apprenticeseer', 'sorceress'], ['werewolf', 'whitewolf', 'serialkiller', 'tanner', 'angel', 'piper', 'cultleader']];
  for (const pool of pools) {
    for (let n = 5; n <= 20; n++) {
      for (let i = 0; i < 15; i++) {
        const deck = randomDeck(pool, n, rng);
        const count = (id) => deck.filter((x) => x === id).length;
        const pack = deck.filter((x) => PACK_ROLES.includes(x)).length;
        const [lo, hi] = wolfRange(n);
        assert.equal(deck.length, n);
        assert.ok(pack >= 1 && pack <= hi, `wolves ${pack} for ${n}`);
        assert.ok(pack < n / 3 || n < 6, `wolves under a third: ${pack}/${n}`);
        for (const id of new Set(deck)) {
          if (!['werewolf', 'villager'].includes(id)) assert.ok(count(id) <= copyCap(id, n), `${id} x${count(id)} at ${n}`);
        }
        for (const id of ONLY_ONE) assert.ok(count(id) <= 1, `${id} once`);
        assert.ok([0, 2, 3, 4].includes(count('mason')));
        if (count('mason')) assert.ok(n >= 7);
        if (!deck.includes('seer')) for (const id of ['apprenticeseer', 'sorceress']) assert.equal(count(id), 0, `${id} needs a seer`);
        if (deck.includes('whitewolf')) assert.ok(pack >= 2);
        assert.ok(count('serialkiller') + count('whitewolf') <= 1, 'one lone killer');
        assert.ok(deck.every((id) => pool.includes(id) || id === 'villager'));
        assert.ok(lo >= 1);
      }
    }
  }
});

test('a small pool fills the rest with villagers; a big pool fits any table', () => {
  const small = randomDeck(['werewolf', 'seer'], 12);
  const seers = small.filter((x) => x === 'seer').length;
  assert.ok(seers >= 1 && seers <= 3, `seers ${seers}`);
  assert.equal(small.length, 12);
  const big = randomDeck(Object.keys(ROLES), 5);
  assert.equal(big.length, 5);
});

// ---------- repeated roles ----------

test('two doctors protect two players, each with their own self-protect', () => {
  const g = make(['werewolf', 'werewolf', 'doctor', 'doctor', 'villager', 'villager', 'villager', 'villager']);
  R.startNight(g);
  R.applyStep(g, 'doctor', t(2), R.player(g, 2));
  R.applyStep(g, 'doctor', t(5), R.player(g, 3));
  R.applyWolfVote(g, 0, [5]);
  R.applyWolfVote(g, 1, [5]);
  R.resolveNight(g);
  assert.equal(alive(g, 5), true);
  R.startNight(g);
  const opts = (d) => R.stepTargets(g, 'doctor', R.player(g, d)).options.map((p) => p.id);
  assert.ok(!opts(2).includes(2) && opts(2).includes(3));
  assert.ok(opts(3).includes(3) && opts(3).includes(5));
});

test('two witches each have their own potions', () => {
  const g = make(['werewolf', 'witch', 'witch', 'villager', 'villager', 'villager', 'villager']);
  R.startNight(g);
  R.applyStep(g, 'witch', { poison: 3 }, R.player(g, 1));
  R.applyStep(g, 'witch', { poison: 4 }, R.player(g, 2));
  R.applyWolfVote(g, 0, [5]);
  R.resolveNight(g);
  assert.equal(alive(g, 3), false);
  assert.equal(alive(g, 4), false);
  assert.equal(alive(g, 5), false);
  R.startNight(g);
  assert.deepEqual(R.playerSteps(g, R.player(g, 1)), ['witch'], 'heal left');
  assert.equal(R.witchTurnInfo(g, R.player(g, 1)).canPoison, false);
});

test('two spellcasters silence two players', () => {
  const g = make(['werewolf', 'spellcaster', 'spellcaster', 'villager', 'villager', 'villager', 'villager']);
  R.startNight(g);
  R.applyStep(g, 'spellcaster', t(3), R.player(g, 1));
  R.applyStep(g, 'spellcaster', t(4), R.player(g, 2));
  R.applyWolfVote(g, 0, [5]);
  R.resolveNight(g);
  assert.deepEqual(g.silenced.sort(), [3, 4]);
  assert.equal(R.voters(g).length, 4);
});

test('second cupid gets no arrows once lovers exist', () => {
  const g = make(['werewolf', 'cupid', 'cupid', 'villager', 'villager', 'villager']);
  R.startNight(g);
  R.applyStep(g, 'cupid', t(3, 4), R.player(g, 1));
  assert.deepEqual(R.playerSteps(g, R.player(g, 2)), ['suspect']);
});

test('two serial killers win together at the end', () => {
  const g = make(['werewolf', 'serialkiller', 'serialkiller', 'villager', 'villager']);
  R.killPlayers(g, [0, 3, 4].map((id) => ({ id, cause: 'vote' })));
  assert.equal(R.checkWin(g).winner, 'serialkiller');
  assert.deepEqual(R.checkWin(g).ids, [1, 2]);
});

test('random pool games in pass mode always end', () => {
  let seed = 99;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pickR = (list) => list[Math.floor(rng() * list.length)];
  const pool = Object.keys(ROLES);
  for (let run = 0; run < 400; run++) {
    const n = 5 + Math.floor(rng() * 14);
    const names = Array.from({ length: n }, (_, i) => `P${i}`);
    const g = R.createGame({ names, deck: randomDeck(pool, n, rng), pool, rng });
    let guard = 0;
    while (!R.finishIfWon(g) && guard++ < 80) {
      R.startNight(g);
      for (const id of R.turnOrder(g)) {
        const p = R.player(g, id);
        for (const step of R.playerSteps(g, p)) {
          if (step === 'wolfvote') {
            const tg = R.stepTargets(g, 'wolves');
            const opts = [...tg.options];
            const targets = [];
            for (let k = 0; k < tg.count && opts.length; k++) targets.push(opts.splice(Math.floor(rng() * opts.length), 1)[0].id);
            R.applyWolfVote(g, p.id, targets, rng() < 0.3, rng);
          } else if (step === 'witch') {
            const info = R.witchTurnInfo(g, p);
            R.applyStep(g, 'witch', { heal: info.canHeal && rng() < 0.5 ? 'pack' : null, poison: info.canPoison && rng() < 0.3 ? pickR(info.poisonOptions)?.id ?? null : null }, p);
          } else if (step === 'turned') R.markTurned(g, p);
          else if (!['lovers', 'masons', 'minion', 'suspect'].includes(step)) {
            const tg = R.stepTargets(g, step, p);
            const opts = [...(tg?.options || [])];
            const targets = [];
            for (let k = 0; k < (tg?.count || 0) && opts.length; k++) targets.push(opts.splice(Math.floor(rng() * opts.length), 1)[0].id);
            if (targets.length || !tg) R.applyStep(g, step, { targets }, p);
          }
        }
      }
      R.finalizeWolves(g, rng);
      R.resolveNight(g);
      while (g.pending.length) R.resolvePending(g, pickR(R.living(g))?.id ?? null);
      if (R.finishIfWon(g)) break;
      const votes = {};
      for (const v of R.voters(g)) votes[v.id] = pickR(R.living(g)).id;
      R.eliminate(g, R.countVotes(g, votes).out);
      while (g.pending.length) R.resolvePending(g, pickR(R.living(g))?.id ?? null);
    }
    assert.ok(g.winner, `pool game did not end: ${JSON.stringify(R.living(g).map((p) => p.role))}`);
  }
});

test('every death gets a private last turn, the Hunter included', () => {
  const g = make(['werewolf', 'hunter', 'villager', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(2) });
  assert.deepEqual(g.pending, [{ type: 'farewell', id: 2 }]);
  R.resolvePending(g, 4);
  assert.equal(alive(g, 4), true, 'a farewell does not shoot');
  R.eliminate(g, 1);
  assert.deepEqual(g.pending, [{ type: 'farewell', id: 1 }]);
});

test('death news never names the role', async () => {
  const { newsText } = await import('../js/text.js');
  const g = make(['werewolf', 'seer', 'hunter', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1), hunter: t(3) });
  const line = newsText(g.news[0], g);
  assert.ok(!/Seer/.test(line), line);
  R.resolvePending(g, null);
  R.eliminate(g, 2);
  assert.equal(newsText(g.news.at(-1), g), 'P3 was shot.');
});

// ---------- roles added to match the classic one-phone game ----------

test('aura seer: good, evil or unknown', () => {
  const g = make(['werewolf', 'auraseer', 'minion', 'tanner', 'lycan', 'villager']);
  R.startNight(g);
  const aura = (i) => R.applyStep(g, 'auraseer', t(i), R.player(g, 1)).aura;
  assert.equal(aura(0), 'evil');
  assert.equal(aura(2), 'evil');
  assert.equal(aura(3), 'unknown');
  assert.equal(aura(4), 'good');
  assert.equal(aura(5), 'good');
});

test('priest: holy water kills a wolf, or the priest on a miss; not on day 1', () => {
  const g = make(['werewolf', 'werewolf', 'priest', 'villager', 'villager', 'villager', 'villager', 'priest']);
  night(g, { wolves: t(3) });
  assert.equal(g.day, 1);
  assert.equal(R.dayPowers(g, R.player(g, 2))[0].ready, false);
  assert.equal(R.useDayPower(g, R.player(g, 2), 'priest', 0), false);
  g.day = 2;
  assert.equal(R.useDayPower(g, R.player(g, 2), 'priest', 0), true);
  assert.equal(alive(g, 0), false);
  assert.ok(R.player(g, 2).priestRevealed);
  assert.equal(R.dayPowers(g, R.player(g, 2)).length, 0, 'once per game');
  R.useDayPower(g, R.player(g, 7), 'priest', 4);
  assert.equal(alive(g, 7), false);
  assert.equal(alive(g, 4), true);
  assert.ok(g.news.some((n) => n.type === 'holyMiss'));
});

test('gunner: two bullets, one per day, from day 2', () => {
  const g = make(['werewolf', 'gunner', 'villager', 'villager', 'villager', 'villager', 'villager']);
  const gun = R.player(g, 1);
  g.day = 1;
  assert.equal(R.useDayPower(g, gun, 'gunner', 2), false);
  g.day = 2;
  assert.equal(R.useDayPower(g, gun, 'gunner', 2), true);
  assert.equal(alive(g, 2), false);
  assert.equal(R.useDayPower(g, gun, 'gunner', 3), false, 'one shot per day');
  g.day = 3;
  assert.equal(R.useDayPower(g, gun, 'gunner', 3), true);
  assert.equal(R.dayPowers(g, gun).length, 0, 'out of bullets');
  assert.ok(gun.gunnerRevealed);
});

test('mayor role: reveal once, then the vote counts twice', () => {
  const g = make(['werewolf', 'mayorrole', 'villager', 'villager', 'villager']);
  g.day = 1;
  assert.equal(R.countVotes(g, { 1: 2, 3: 4 }).out, null);
  R.useDayPower(g, R.player(g, 1), 'mayor');
  assert.equal(R.countVotes(g, { 1: 2, 3: 4 }).out, 2);
  assert.equal(R.dayPowers(g, R.player(g, 1)).length, 0);
});

test('wise man: wolves cannot kill him, others can', () => {
  const g = make(['werewolf', 'wiseman', 'serialkiller', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1), serialkiller: t(3) });
  assert.equal(alive(g, 1), true);
  night(g, { wolves: t(4), serialkiller: t(1) });
  assert.equal(alive(g, 1), false);
});

test('leper: wolves who eat the leper cannot kill the next night', () => {
  const g = make(['werewolf', 'leper', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1) });
  assert.equal(alive(g, 1), false);
  R.startNight(g);
  assert.equal(R.stepTargets(g, 'wolves').count, 0);
  R.applyStep(g, 'wolves', t(2));
  R.resolveNight(g);
  assert.equal(alive(g, 2), true);
  night(g, { wolves: t(2) });
  assert.equal(alive(g, 2), false, 'sickness lasts one night');
});

test('mad scientist: kills both living neighbors on death', () => {
  const g = make(['villager', 'madscientist', 'villager', 'werewolf', 'villager', 'villager']);
  R.killPlayers(g, [{ id: 1, cause: 'vote' }]);
  assert.equal(alive(g, 0), false);
  assert.equal(alive(g, 2), false);
  assert.equal(alive(g, 3), true);
});

test('doppelganger: takes the role and side of the copied player', () => {
  const g = make(['werewolf', 'doppelganger', 'seer', 'villager', 'villager', 'villager']);
  R.startNight(g);
  R.applyStep(g, 'doppelganger', t(0), R.player(g, 1));
  R.resolveNight(g);
  R.killPlayers(g, [{ id: 0, cause: 'vote' }]);
  const d = R.player(g, 1);
  assert.equal(d.role, 'werewolf');
  assert.equal(R.checkWin(g), null, 'the game goes on with the new wolf');
  assert.ok(R.playerSteps(g, d).includes('copied'));
  R.markCopied(g, d);
  assert.ok(!R.playerSteps(g, d).includes('turned'));
});

test('lone wolf: shares the wolf win only as the last wolf alive', () => {
  const g = make(['werewolf', 'lonewolf', 'villager', 'villager']);
  R.killPlayers(g, [{ id: 2, cause: 'vote' }]);
  let w = R.checkWin(g);
  assert.equal(w.winner, 'wolves');
  assert.ok(!w.ids.includes(1));
  const h = make(['werewolf', 'lonewolf', 'villager', 'villager']);
  R.killPlayers(h, [{ id: 0, cause: 'vote' }, { id: 2, cause: 'vote' }]);
  w = R.checkWin(h);
  assert.equal(w.winner, 'wolves');
  assert.ok(w.ids.includes(1), 'last wolf alive: the Lone Wolf wins too');
});

test('junior werewolf: picks a non-wolf to die with them', () => {
  const g = make(['juniorwolf', 'werewolf', 'villager', 'villager', 'villager', 'villager']);
  R.killPlayers(g, [{ id: 0, cause: 'vote' }]);
  const item = g.pending.find((x) => x.type === 'junior');
  assert.ok(item);
  assert.ok(!R.pendingTargets(g, item).some((p) => p.id === 1), 'not a wolf');
  while (g.pending[0] !== item) R.resolvePending(g, null);
  R.resolvePending(g, 3);
  assert.equal(alive(g, 3), false);
});

test('tough guy: blocks the attack, both learn roles, dies at the end of the next day', () => {
  const g = make(['werewolf', 'toughguy', 'villager', 'villager', 'villager', 'villager']);
  R.startNight(g);
  R.applyStep(g, 'toughguy', t(2), R.player(g, 1));
  R.applyWolfVote(g, 0, [2]);
  R.resolveNight(g);
  assert.equal(alive(g, 2), true);
  assert.equal(alive(g, 1), true);
  assert.deepEqual(R.player(g, 1).notes, [{ kind: 'toughSaw', id: 0, role: 'werewolf' }]);
  assert.deepEqual(R.player(g, 0).notes, [{ kind: 'toughMet', id: 1 }]);
  assert.ok(g.pending.some((x) => x.type === 'note' && x.id === 1));
  R.eliminate(g, null);
  R.endDay(g);
  assert.equal(alive(g, 1), false);
});

test('harlot: safe away from home, dies visiting a wolf or a victim', () => {
  const g = make(['werewolf', 'harlot', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(1), harlot: t(2) });
  assert.equal(alive(g, 1), true, 'not home');
  night(g, { wolves: t(3), harlot: t(3) });
  assert.equal(alive(g, 1), false, 'host killed');
  const h = make(['werewolf', 'harlot', 'villager', 'villager', 'villager', 'villager']);
  night(h, { wolves: t(2), harlot: t(0) });
  assert.equal(alive(h, 1), false, 'visited a wolf');
});

test('grumpy grandma: silences from night 2', () => {
  const g = make(['werewolf', 'grandma', 'villager', 'villager', 'villager', 'villager']);
  R.startNight(g);
  assert.ok(!g.nightSteps.includes('grandma'));
  assert.ok(!R.playerSteps(g, R.player(g, 1)).includes('grandma'));
  R.resolveNight(g);
  night(g, { wolves: t(5), grandma: t(2) });
  assert.ok(g.silenced.includes(2));
  assert.equal(R.canVote(g, R.player(g, 2)), false);
});

test('little girl: 5% caught, 20% sees a wolf, else nothing', () => {
  const g = make(['werewolf', 'littlegirl', 'villager', 'villager', 'villager', 'villager']);
  R.startNight(g);
  const girl = R.player(g, 1);
  assert.deepEqual(R.applyStep(g, 'littlegirl', { peek: true, roll: 0.5 }, girl), { dark: true });
  assert.deepEqual(R.applyStep(g, 'littlegirl', { peek: true, roll: 0.1, pick: 0 }, girl), { saw: 0 });
  assert.equal(R.applyStep(g, 'littlegirl', { peek: false }, girl), null);
  R.applyStep(g, 'littlegirl', { peek: true, roll: 0.01 }, girl);
  R.applyWolfVote(g, 0, [3]);
  R.resolveNight(g);
  assert.equal(alive(g, 1), false);
});

test('witch cannot poison on the first night', () => {
  const g = make(['werewolf', 'witch', 'villager', 'villager', 'villager']);
  R.startNight(g);
  assert.equal(R.stepInfo(g, 'witch').canPoison, false);
  R.resolveNight(g);
  R.startNight(g);
  assert.equal(R.stepInfo(g, 'witch').canPoison, true);
});

test('cult leader: cult members die with the leader', () => {
  const g = make(['werewolf', 'cultleader', 'villager', 'villager', 'villager', 'villager']);
  night(g, { wolves: t(5), cultleader: t(2) });
  R.killPlayers(g, [{ id: 1, cause: 'vote' }]);
  assert.equal(alive(g, 2), false);
  assert.equal(alive(g, 3), true);
});
