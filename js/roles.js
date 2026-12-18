// Every role in the game. To add a role: add an entry here, then its rule in rules.js.
//
// team:   'village' | 'wolves' | 'solo'
// group:  which build group it belongs to (A core, B classic, C village+, D wolves+, E solo)
// weight: rough balance value. Positive helps the village, negative hurts it.
// max:    how many can be in one game. Villager is filled in automatically. Most roles can be
//         dealt more than once; a few only make sense once (ONLY_ONE).
// counts: allowed counts when not 0..max (Masons come in groups of 2 or 3)

export const ROLES = {
  // Group A: core
  villager: {
    name: 'Villager', icon: '🧑‍🌾', team: 'village', group: 'A', weight: 1, max: 0,
    desc: 'No special power. Find the werewolves by talking, then vote them out.',
  },
  werewolf: {
    name: 'Werewolf', icon: '🐺', team: 'wolves', group: 'A', weight: -6, max: 6,
    desc: 'Each night, the wolves choose one player to kill. Win when wolves equal or outnumber everyone else.',
  },
  seer: {
    name: 'Seer', icon: '🔮', team: 'village', group: 'A', weight: 7, max: 4,
    desc: 'Each night, pick one player. The phone shows you their role.',
  },
  doctor: {
    name: 'Doctor', icon: '🩺', team: 'village', group: 'A', weight: 5, max: 4,
    desc: 'Each night, pick one player to protect from being killed. You can protect yourself only once per game.',
  },

  // Group B: classic
  hunter: {
    name: 'Hunter', icon: '🏹', team: 'village', group: 'B', weight: 3, max: 4,
    desc: 'Each night, aim at one player. When you die, for any reason, the player you are aiming at dies with you. You can change your aim every night.',
  },
  witch: {
    name: 'Witch', icon: '🧪', team: 'village', group: 'B', weight: 4, max: 4,
    desc: 'Each night, you see who the wolves attacked. You have one healing potion to save them and one poison potion to kill anyone. Each works once per game. The poison can\'t be used on the first night.',
  },
  cupid: {
    name: 'Cupid', icon: '💘', team: 'village', group: 'B', weight: -3, max: 1,
    desc: 'On the first night, pick two players to be Lovers. If one Lover dies, the other dies of a broken heart. A wolf and a non-wolf in love form their own team and win if they are the last two alive.',
  },
  bodyguard: {
    name: 'Bodyguard', icon: '🛡️', team: 'village', group: 'B', weight: 3, max: 4,
    desc: 'Each night, guard one other player. If they are attacked, you take the hit instead. You are strong: you survive the first hit, but the second one kills you.',
  },
  mason: {
    name: 'Mason', icon: '🧱', team: 'village', group: 'B', weight: 2, max: 4, counts: [0, 2, 3, 4],
    desc: 'On the first night, the Masons see each other. You know your fellow Masons are on the village team.',
  },
  lycan: {
    name: 'Lycan', icon: '🌕', team: 'village', group: 'B', weight: -1, max: 4,
    desc: 'You are a Villager with wolf blood. If the werewolves attack you, you don\'t die: you become a werewolf and join the pack.',
  },
  littlegirl: {
    name: 'Little Girl', icon: '👧', team: 'village', group: 'B', weight: 2, max: 4,
    desc: 'Each night, you may peek at the werewolves. You have a 20% chance to see one of them and a 5% chance they catch you and kill you. Otherwise it is too dark to see.',
  },
  villageidiot: {
    name: 'Village Idiot', icon: '🤪', team: 'village', group: 'B', weight: 2, max: 4,
    desc: 'If the village votes you out, you are revealed and stay alive, but you can no longer vote.',
  },
  elder: {
    name: 'Elder', icon: '👴', team: 'village', group: 'B', weight: 3, max: 4,
    desc: 'You are tough. You survive the first wolf attack against you.',
  },
  minion: {
    name: 'Minion', icon: '😈', team: 'wolves', group: 'B', weight: -6, max: 4,
    desc: 'You know who the wolves are, but they do not know you. You win if the wolves win.',
  },
  tanner: {
    name: 'Tanner', icon: '🧥', team: 'solo', group: 'B', weight: -2, max: 4,
    desc: 'You hate your life. You win, alone, if the village votes you out.',
  },

  mayorrole: {
    name: 'Mayor', icon: '🎖️', team: 'village', group: 'B', weight: 2, max: 4,
    desc: 'Once per game, during the day, you can reveal that you are the Mayor. From then on your vote counts twice.',
  },
  drunk: {
    name: 'Drunk', icon: '🍺', team: 'village', group: 'B', weight: 0, max: 4,
    desc: 'You are a Villager who can\'t talk during the day. You can still vote.',
  },
  leper: {
    name: 'Leper', icon: '🤢', team: 'village', group: 'B', weight: 2, max: 4,
    desc: 'If the werewolves kill you, they get sick and can\'t kill anyone the next night.',
  },
  madscientist: {
    name: 'Mad Scientist', icon: '🧑‍🔬', team: 'village', group: 'B', weight: 1, max: 4,
    desc: 'No power at night. When you die, your toxin kills the living players on either side of you.',
  },

  // Group C: advanced village
  auraseer: {
    name: 'Aura Seer', icon: '✨', team: 'village', group: 'C', weight: 5, max: 4,
    desc: 'Each night, pick one player and see their aura: good (village team), evil (wolf team) or unknown (plays alone).',
  },
  priest: {
    name: 'Priest', icon: '✝️', team: 'village', group: 'C', weight: 3, max: 4,
    desc: 'Once per game, during the day (not on day 1), throw holy water at a player. A werewolf dies and you are revealed as the Priest. If they are not a werewolf, you die instead.',
  },
  gunner: {
    name: 'Gunner', icon: '🔫', team: 'village', group: 'C', weight: 3, max: 4,
    desc: 'You have two bullets. During the day (not on day 1) you can shoot one player, at most once per day. Everyone learns you are the Gunner when you shoot.',
  },
  toughguy: {
    name: 'Tough Guy', icon: '💪', team: 'village', group: 'C', weight: 3, max: 4,
    desc: 'Each night, guard one player (you can pick yourself). If you or that player is attacked, nobody dies, and you and the attacker learn each other\'s roles. Your wounds kill you at the end of the next day.',
  },
  harlot: {
    name: 'Harlot', icon: '💋', team: 'village', group: 'C', weight: 1, max: 4,
    desc: 'Each night, spend the night at another player\'s house. If you are attacked at home, you are out and survive. If you visit a werewolf or the Serial Killer, or your host is killed, you die.',
  },
  wiseman: {
    name: 'Wise Man', icon: '🧿', team: 'village', group: 'C', weight: 2, max: 4,
    desc: 'You wear an amulet. The werewolves can\'t kill you. Other attacks still can.',
  },
  grandma: {
    name: 'Grumpy Grandma', icon: '👵', team: 'village', group: 'C', weight: 1, max: 4,
    desc: 'From the second night, each night pick one other player. They can\'t talk or vote the next day.',
  },
  fox: {
    name: 'Fox', icon: '🦊', team: 'village', group: 'C', weight: 3, max: 4,
    desc: 'Each night, pick a player. You learn if that player or one of their two neighbors is a werewolf. The first time the answer is no, you lose your power.',
  },
  knight: {
    name: 'Knight', icon: '⚔️', team: 'village', group: 'C', weight: 2, max: 4,
    desc: 'If the wolves kill you, your rusty sword infects the first wolf to your left (clockwise). That wolf dies the next night.',
  },
  beartamer: {
    name: 'Bear Tamer', icon: '🐻', team: 'village', group: 'C', weight: 3, max: 4,
    desc: 'Each morning, if a werewolf sits right next to you, the bear growls and everyone hears it.',
  },
  prince: {
    name: 'Prince', icon: '🤴', team: 'village', group: 'C', weight: 3, max: 4,
    desc: 'The first time the village votes you out, you are revealed and stay alive.',
  },
  apprenticeseer: {
    name: 'Apprentice Seer', icon: '📖', team: 'village', group: 'C', weight: 4, max: 4,
    desc: 'When the Seer dies, you become the new Seer.',
  },
  spellcaster: {
    name: 'Spellcaster', icon: '🪄', team: 'village', group: 'C', weight: 1, max: 4,
    desc: 'Each night, silence one other player. They cannot talk or vote the next day.',
  },

  // Group D: advanced wolves
  wolfcub: {
    name: 'Wolf Cub', icon: '🐶', team: 'wolves', group: 'D', weight: -8, max: 4,
    desc: 'You are a werewolf. If you die, the wolves are so angry they kill two players the next night.',
  },
  bigbadwolf: {
    name: 'Big Bad Wolf', icon: '👹', team: 'wolves', group: 'D', weight: -9, max: 4,
    desc: 'You are a werewolf. Each night, you also kill a second victim on your own, as long as no wolf has died yet.',
  },
  alphawolf: {
    name: 'Alpha Wolf', icon: '🩸', team: 'wolves', group: 'D', weight: -9, max: 4,
    desc: 'You are a werewolf. Once per game, you can turn the wolves\' victim into a werewolf instead of killing them.',
  },
  sorceress: {
    name: 'Sorceress', icon: '🧙‍♀️', team: 'wolves', group: 'D', weight: -3, max: 4,
    desc: 'You are on the wolf team, but you are not a wolf. Each night, pick a player to learn if they are the Seer.',
  },
  juniorwolf: {
    name: 'Junior Werewolf', icon: '🐕', team: 'wolves', group: 'D', weight: -7, max: 4,
    desc: 'You are a werewolf. When you die, you choose one player who is not a wolf to die with you.',
  },
  lonewolf: {
    name: 'Lone Wolf', icon: '🌑', team: 'wolves', group: 'D', weight: -5, max: 4,
    desc: 'You are a werewolf and hunt with the pack, but you only win if you are the last werewolf alive when the wolves win.',
  },
  whitewolf: {
    name: 'White Werewolf', icon: '🤍', team: 'solo', group: 'D', weight: -5, max: 1,
    desc: 'You hunt with the wolves, but you play alone. Every second night, you may also kill one wolf. You win only as the last player alive.',
  },

  // Group E: solo
  serialkiller: {
    name: 'Serial Killer', icon: '🔪', team: 'solo', group: 'E', weight: -8, max: 1,
    desc: 'Each night, kill one player. You win when only you and at most one other player are left.',
  },
  cultleader: {
    name: 'Cult Leader', icon: '🕯️', team: 'solo', group: 'E', weight: -2, max: 1,
    desc: 'Each night, secretly recruit one player into your cult. They are not told. You win when every living player is in your cult. If you die, every cult member dies with you.',
  },
  piper: {
    name: 'Piper', icon: '🎶', team: 'solo', group: 'E', weight: -4, max: 1,
    desc: 'Each night, charm two players. They are not told. You win when every other living player is charmed.',
  },
  wildchild: {
    name: 'Wild Child', icon: '🌿', team: 'village', group: 'E', weight: -1, max: 4,
    desc: 'On the first night, pick a role model. You are a Villager while they live. If your role model dies, you become a werewolf.',
  },
  doppelganger: {
    name: 'Doppelganger', icon: '🎭', team: 'village', group: 'E', weight: 1, max: 4,
    desc: 'On the first night, pick a player. If they die, you take their role and their side.',
  },
  angel: {
    name: 'Angel', icon: '😇', team: 'solo', group: 'E', weight: 1, max: 4,
    desc: 'You win, alone, if you die on the first night or are voted out on the first day. After that, you become a plain Villager.',
  },
};

// Roles that are actual wolves: they wake with the pack and count as wolves.
export const WOLF_ROLES = ['werewolf', 'wolfcub', 'bigbadwolf', 'alphawolf', 'juniorwolf', 'lonewolf', 'whitewolf'];

// A game needs at least one of these.
export const PACK_ROLES = ['werewolf', 'wolfcub', 'bigbadwolf', 'alphawolf', 'juniorwolf', 'lonewolf'];

export const GROUPS = [
  { id: 'A', name: 'Core' },
  { id: 'B', name: 'Classic' },
  { id: 'C', name: 'Advanced village' },
  { id: 'D', name: 'Advanced wolves' },
  { id: 'E', name: 'Solo and special' },
];

export const TEAM_NAMES = { village: 'Village', wolves: 'Wolves', solo: 'Alone' };

export function roleIds() {
  return Object.keys(ROLES);
}

// Allowed counts for a role in the setup screen.
export function allowedCounts(id) {
  const r = ROLES[id];
  if (r.counts) return r.counts;
  return Array.from({ length: r.max + 1 }, (_, i) => i);
}

// Default mix for a player count: 1 wolf per 4 players, plus Seer and Doctor.
export function suggestedRoles(playerCount) {
  const counts = {};
  counts.werewolf = Math.max(1, Math.floor(playerCount / 4));
  counts.seer = 1;
  if (playerCount >= 5) counts.doctor = 1;
  if (playerCount >= 8) counts.hunter = 1;
  if (playerCount >= 10) counts.witch = 1;
  if (playerCount >= 12) counts.minion = 1;
  return counts;
}

// Fill the remaining seats with Villagers.
export function buildDeck(roleCounts, playerCount) {
  const deck = [];
  for (const [id, n] of Object.entries(roleCounts)) {
    if (id === 'villager') continue;
    for (let i = 0; i < n; i++) deck.push(id);
  }
  while (deck.length < playerCount) deck.push('villager');
  return deck;
}

export function balance(roleCounts, playerCount) {
  return buildDeck(roleCounts, playerCount).reduce((sum, id) => sum + ROLES[id].weight, 0);
}

// Returns a list of problems. Empty means the setup can start.
export function validateSetup(roleCounts, playerCount) {
  const problems = [];
  const special = Object.entries(roleCounts)
    .filter(([id]) => id !== 'villager')
    .reduce((s, [, n]) => s + n, 0);
  if (playerCount < 5) problems.push('You need at least 5 players.');
  if (playerCount > 20) problems.push('The game supports up to 20 players.');
  if (special > playerCount) problems.push(`You picked ${special} roles for ${playerCount} players.`);
  if (!PACK_ROLES.some((id) => roleCounts[id] > 0)) problems.push('Add at least one werewolf.');
  for (const [id, n] of Object.entries(roleCounts)) {
    if (ROLES[id] && id !== 'villager' && !allowedCounts(id).includes(n)) {
      problems.push(`${ROLES[id].name} can't be ${n}.`);
    }
  }
  return problems;
}

// ---------- random pool ----------
// The host picks which roles may appear, in any number. The phone then deals a sensible,
// fair mix from the pool and tells nobody. Rules of the deal (DEAL_RULES says the same in
// plain words for the setup screen):
//  - Wolves: about one per four players, give or take one, and always fewer than a third.
//  - Roles repeat, up to a cap by table size (copyCap). ONLY_ONE roles appear once at most.
//  - Masons come in groups of 2 to 4, from 7 players up.
//  - Roles that need another role only come with it: Apprentice Seer and Sorceress need a
//    Seer; the White Werewolf needs at least two other wolves.
//  - Limits: one lone killer (Serial Killer or White Werewolf), one wolf helper (Minion or
//    Sorceress, two from 12 players), and a few solo roles in total.
//  - Cupid from 6 players up.
//  - If the pool is too small to fill every seat, the rest are Villagers.
//  - Out of many random deals, one with a fair balance score is picked.

export const DEAL_RULES = [
  'Wolves: about one per four players, never a third or more. Wolf types can repeat (two Wolf Cubs can happen). If the pooled wolf types run out, there are fewer wolves.',
  'Every other seat draws a random role from the pool, so roles can repeat: two Seers or three Hunters can happen. Up to 2 copies of a role under 8 players, 3 under 14, 4 from 14.',
  'Only one each of Cupid, White Werewolf, Serial Killer, Cult Leader and Piper: a second copy would have nothing to do or would share the first one\'s win.',
  'Masons come in groups of 2 to 4, from 7 players up. Cupid from 6 players up.',
  'Apprentice Seer and Sorceress only appear with a Seer. The White Werewolf needs two other wolves.',
  'At most one lone killer (Serial Killer or White Werewolf), a limited number of wolf helpers (Minion, Sorceress) and solo roles.',
  'If the pool has only Villagers left to give, or no Villager is pooled and seats remain, the rest are Villagers.',
  'Out of many random deals, the phone picks a fair one.',
];

export const ONLY_ONE = ['cupid', 'whitewolf', 'serialkiller', 'cultleader', 'piper'];

export function validatePool(pool, playerCount) {
  pool = pool.filter((id) => ROLES[id]);
  const problems = [];
  if (playerCount < 5) problems.push('You need at least 5 players.');
  if (!PACK_ROLES.some((id) => pool.includes(id))) problems.push('Put at least one werewolf role in the pool.');
  return problems;
}

const randInt = (lo, hi, rng) => lo + Math.floor(rng() * (hi - lo + 1));
const NEEDS_SEER = ['apprenticeseer', 'sorceress'];
const LONE_KILLERS = ['serialkiller', 'whitewolf'];
const HELPERS = ['minion', 'sorceress'];

export function wolfRange(n) {
  const max = Math.max(1, Math.ceil(n / 3) - 1);
  const base = Math.max(1, Math.round(n / 4));
  return [Math.max(1, Math.min(base - 1, max)), Math.min(base + 1, max)];
}

export function copyCap(id, n) {
  if (ONLY_ONE.includes(id)) return 1;
  if (id === 'mason') return 4;
  return n < 8 ? 2 : n < 14 ? 3 : 4;
}

function candidateDeck(pool, n, rng) {
  const deck = [];
  const count = (id) => deck.filter((x) => x === id).length;
  const countOf = (list) => deck.filter((x) => list.includes(x)).length;

  // 1. Wolves. Plain Werewolves are drawn three times as often as each special wolf.
  const [lo, hi] = wolfRange(n);
  const packPool = pool.filter((id) => PACK_ROLES.includes(id));
  const packBag = packPool.flatMap((id) => (id === 'werewolf' ? [id, id, id] : [id]));
  for (let w = randInt(lo, hi, rng); w > 0; w--) {
    const options = packBag.filter((id) => count(id) < copyCap(id, n) || id === 'werewolf');
    if (!options.length) break; // pooled wolf types used up: fewer wolves, never a role outside the pool
    deck.push(pick(options, rng));
  }
  const packSize = deck.length;

  // 2. Every other special seat draws a random pooled role, so roles can repeat.
  const soloMax = n < 9 ? 1 : n < 14 ? 2 : 3;
  const helperMax = n < 12 ? 1 : 2;
  const others = pool.filter((id) => !PACK_ROLES.includes(id) && id !== 'villager');
  const seats = n - deck.length;
  const minSpecial = pool.includes('villager') ? Math.ceil(seats / 2) : seats;
  let room = randInt(Math.min(minSpecial, seats), seats, rng);

  const allowed = (id) => {
    const r = ROLES[id];
    if (count(id) >= copyCap(id, n)) return false;
    if (id === 'cupid' && n < 6) return false;
    if (id === 'whitewolf' && packSize < 2) return false;
    if (LONE_KILLERS.includes(id) && countOf(LONE_KILLERS)) return false;
    if (HELPERS.includes(id) && countOf(HELPERS) >= helperMax) return false;
    if (r.team === 'solo' && deck.filter((x) => ROLES[x].team === 'solo').length >= soloMax) return false;
    if (id === 'mason' && (n < 7 || (count('mason') === 0 && room < 2))) return false;
    return true;
  };

  // The Seer is likely to be in: several roles lean on it.
  if (others.includes('seer') && room > 0 && rng() < 0.8) { deck.push('seer'); room--; }

  while (room > 0) {
    const options = others.filter(allowed);
    if (!options.length) break;
    const id = pick(options, rng);
    if (id === 'mason' && count('mason') === 0) { deck.push('mason', 'mason'); room -= 2; continue; }
    deck.push(id);
    room--;
  }

  // 3. Roles that need a Seer leave if there is none.
  if (!deck.includes('seer')) for (let i = deck.length - 1; i >= 0; i--) if (NEEDS_SEER.includes(deck[i])) deck.splice(i, 1);

  while (deck.length < n) deck.push('villager');
  return deck;
}

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Deal many random candidates and keep a fair one.
export function randomDeck(pool, n, rng = Math.random) {
  pool = pool.filter((id) => ROLES[id]);
  const tries = [];
  for (let i = 0; i < 300; i++) {
    const deck = candidateDeck(pool, n, rng);
    const score = deck.reduce((sum, id) => sum + ROLES[id].weight, 0);
    tries.push({ deck, off: Math.abs(score - 2) });
  }
  for (const limit of [3, 5, 8, 12, Infinity]) {
    const ok = tries.filter((x) => x.off <= limit);
    if (ok.length) return ok[Math.floor(rng() * ok.length)].deck;
  }
  return tries[0].deck;
}
