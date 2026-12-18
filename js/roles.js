// Every role in the game. To add a role: add an entry here, then its rule in rules.js.
//
// team:   'village' | 'wolves' | 'solo'
// group:  which build group it belongs to (A core, B classic, C village+, D wolves+, E solo)
// weight: rough balance value. Positive helps the village, negative hurts it.
// max:    how many can be in one game. Villager is filled in automatically.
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
    name: 'Seer', icon: '🔮', team: 'village', group: 'A', weight: 7, max: 1,
    desc: 'Each night, pick one player. The phone tells you if they are a werewolf.',
  },
  doctor: {
    name: 'Doctor', icon: '🩺', team: 'village', group: 'A', weight: 5, max: 1,
    desc: 'Each night, pick one player to protect from being killed. You can protect yourself, but not the same player two nights in a row.',
  },

  // Group B: classic
  hunter: {
    name: 'Hunter', icon: '🏹', team: 'village', group: 'B', weight: 3, max: 1,
    desc: 'When you die, for any reason, you shoot one player and they die too.',
  },
  witch: {
    name: 'Witch', icon: '🧪', team: 'village', group: 'B', weight: 4, max: 1,
    desc: 'Each night, you see who the wolves attacked. You have one healing potion to save them and one poison potion to kill anyone. Each works once per game.',
  },
  cupid: {
    name: 'Cupid', icon: '💘', team: 'village', group: 'B', weight: -3, max: 1,
    desc: 'On the first night, pick two players to be Lovers. If one Lover dies, the other dies of a broken heart. A wolf and a non-wolf in love form their own team and win if they are the last two alive.',
  },
  bodyguard: {
    name: 'Bodyguard', icon: '🛡️', team: 'village', group: 'B', weight: 3, max: 1,
    desc: 'Each night, guard one other player. If they are attacked, you die in their place.',
  },
  mason: {
    name: 'Mason', icon: '🧱', team: 'village', group: 'B', weight: 2, max: 3, counts: [0, 2, 3],
    desc: 'On the first night, the Masons see each other. You know your fellow Masons are on the village team.',
  },
  lycan: {
    name: 'Lycan', icon: '🌕', team: 'village', group: 'B', weight: -1, max: 1,
    desc: 'You are a Villager, but you have wolf blood. The Seer sees you as a werewolf.',
  },
  littlegirl: {
    name: 'Little Girl', icon: '👧', team: 'village', group: 'B', weight: 2, max: 1,
    desc: 'While the wolves are awake, you may peek. If they catch you, they can tell everyone. The phone does nothing for you; it is all at the table.',
  },
  villageidiot: {
    name: 'Village Idiot', icon: '🤪', team: 'village', group: 'B', weight: 2, max: 1,
    desc: 'If the village votes you out, you are revealed and stay alive, but you can no longer vote.',
  },
  elder: {
    name: 'Elder', icon: '👴', team: 'village', group: 'B', weight: 3, max: 1,
    desc: 'You are tough. You survive the first wolf attack against you.',
  },
  minion: {
    name: 'Minion', icon: '😈', team: 'wolves', group: 'B', weight: -6, max: 1,
    desc: 'You know who the wolves are, but they do not know you. You win if the wolves win. The Seer sees you as not a werewolf.',
  },
  tanner: {
    name: 'Tanner', icon: '🧥', team: 'solo', group: 'B', weight: -2, max: 1,
    desc: 'You hate your life. You win, alone, if the village votes you out.',
  },

  // Group C: advanced village
  fox: {
    name: 'Fox', icon: '🦊', team: 'village', group: 'C', weight: 3, max: 1,
    desc: 'Each night, pick a player. You learn if that player or one of their two neighbors is a werewolf. The first time the answer is no, you lose your power.',
  },
  knight: {
    name: 'Knight', icon: '⚔️', team: 'village', group: 'C', weight: 2, max: 1,
    desc: 'If the wolves kill you, your rusty sword infects the first wolf to your left (clockwise). That wolf dies the next night.',
  },
  beartamer: {
    name: 'Bear Tamer', icon: '🐻', team: 'village', group: 'C', weight: 3, max: 1,
    desc: 'Each morning, if a werewolf sits right next to you, the bear growls and everyone hears it.',
  },
  prince: {
    name: 'Prince', icon: '🤴', team: 'village', group: 'C', weight: 3, max: 1,
    desc: 'The first time the village votes you out, you are revealed and stay alive.',
  },
  apprenticeseer: {
    name: 'Apprentice Seer', icon: '📖', team: 'village', group: 'C', weight: 4, max: 1,
    desc: 'When the Seer dies, you become the new Seer.',
  },
  spellcaster: {
    name: 'Spellcaster', icon: '🪄', team: 'village', group: 'C', weight: 1, max: 1,
    desc: 'Each night, silence one other player. They cannot talk or vote the next day.',
  },

  // Group D: advanced wolves
  wolfcub: {
    name: 'Wolf Cub', icon: '🐶', team: 'wolves', group: 'D', weight: -8, max: 1,
    desc: 'You are a werewolf. If you die, the wolves are so angry they kill two players the next night.',
  },
  bigbadwolf: {
    name: 'Big Bad Wolf', icon: '👹', team: 'wolves', group: 'D', weight: -9, max: 1,
    desc: 'You are a werewolf. Each night, you also kill a second victim on your own, as long as no wolf has died yet.',
  },
  alphawolf: {
    name: 'Alpha Wolf', icon: '🩸', team: 'wolves', group: 'D', weight: -9, max: 1,
    desc: 'You are a werewolf. Once per game, you can turn the wolves\' victim into a werewolf instead of killing them.',
  },
  sorceress: {
    name: 'Sorceress', icon: '🧙‍♀️', team: 'wolves', group: 'D', weight: -3, max: 1,
    desc: 'You are on the wolf team, but you are not a wolf. Each night, pick a player to learn if they are the Seer. The Seer sees you as not a werewolf.',
  },
  whitewolf: {
    name: 'White Werewolf', icon: '🤍', team: 'solo', group: 'D', weight: -5, max: 1,
    desc: 'You hunt with the wolves, but you play alone. Every second night, you may also kill one wolf. You win only as the last player alive.',
  },

  // Group E: solo
  serialkiller: {
    name: 'Serial Killer', icon: '🔪', team: 'solo', group: 'E', weight: -8, max: 1,
    desc: 'Each night, kill one player. The wolves cannot kill you. You win when only you and at most one other player are left.',
  },
  cultleader: {
    name: 'Cult Leader', icon: '🕯️', team: 'solo', group: 'E', weight: -2, max: 1,
    desc: 'Each night, secretly recruit one player into your cult. They are not told. You win when every living player is in your cult.',
  },
  piper: {
    name: 'Piper', icon: '🎶', team: 'solo', group: 'E', weight: -4, max: 1,
    desc: 'Each night, charm two players. They are not told. You win when every other living player is charmed.',
  },
  wildchild: {
    name: 'Wild Child', icon: '🌿', team: 'village', group: 'E', weight: -1, max: 1,
    desc: 'On the first night, pick a role model. You are a Villager while they live. If your role model dies, you become a werewolf.',
  },
  angel: {
    name: 'Angel', icon: '😇', team: 'solo', group: 'E', weight: 1, max: 1,
    desc: 'You win, alone, if you die on the first night or are voted out on the first day. After that, you become a plain Villager.',
  },
};

// Roles that are actual wolves: they wake with the pack and count as wolves.
export const WOLF_ROLES = ['werewolf', 'wolfcub', 'bigbadwolf', 'alphawolf', 'whitewolf'];

// A game needs at least one of these.
export const PACK_ROLES = ['werewolf', 'wolfcub', 'bigbadwolf', 'alphawolf'];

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
// The host picks which roles may appear. The app picks the actual roles and how many of each,
// aiming for a fair game. Nobody is told the result.

export function validatePool(pool, playerCount) {
  pool = pool.filter((id) => ROLES[id]);
  const problems = [];
  if (playerCount < 5) problems.push('You need at least 5 players.');
  if (!PACK_ROLES.some((id) => pool.includes(id))) problems.push('Put at least one werewolf role in the pool.');
  return problems;
}

function randInt(lo, hi, rng) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function pickOne(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

function candidateDeck(pool, n, rng) {
  const deck = [];
  // Wolves: about one in four players, give or take one.
  const base = Math.max(1, Math.round(n / 4));
  let wolves = Math.max(1, Math.min(randInt(base - 1, base + 1, rng), Math.floor((n - 1) / 2)));
  const specialWolves = ['wolfcub', 'bigbadwolf', 'alphawolf'].filter((id) => pool.includes(id));
  for (const id of specialWolves) {
    if (wolves > 0 && rng() < 0.5) { deck.push(id); wolves--; }
  }
  if (pool.includes('werewolf')) for (; wolves > 0; wolves--) deck.push('werewolf');
  else for (const id of specialWolves) if (wolves > 0 && !deck.includes(id)) { deck.push(id); wolves--; }

  // Everyone else: a random number of the pooled special roles.
  const others = pool.filter((id) => !PACK_ROLES.includes(id) && id !== 'villager');
  const room = n - deck.length;
  const villagersAllowed = pool.includes('villager');
  const minSpecial = villagersAllowed ? Math.ceil(room / 3) : room;
  let target = randInt(Math.min(minSpecial, others.length), Math.min(room, others.length + (pool.includes('mason') ? 2 : 0)), rng);
  const bag = [...others];
  let solos = 0;
  const maxSolos = n < 10 ? 1 : 2;
  while (target > 0 && bag.length) {
    const id = bag.splice(Math.floor(rng() * bag.length), 1)[0];
    if (ROLES[id].team === 'solo') { if (solos >= maxSolos) continue; solos++; }
    if (id === 'mason') {
      const k = target >= 3 && rng() < 0.3 ? 3 : 2;
      if (n < 7 || target < 2 || deck.length + k > n) continue;
      for (let i = 0; i < k; i++) deck.push('mason');
      target -= k;
    } else {
      deck.push(id);
      target--;
    }
  }
  while (deck.length < n) deck.push('villager');
  return deck;
}

// Try many random decks and keep a fair one. Fair means the balance score is close to zero.
export function randomDeck(pool, n, rng = Math.random) {
  pool = pool.filter((id) => ROLES[id]);
  const tries = [];
  for (let i = 0; i < 400; i++) {
    const deck = candidateDeck(pool, n, rng);
    const score = deck.reduce((s, id) => s + ROLES[id].weight, 0);
    tries.push({ deck, score: Math.abs(score - 2) });
  }
  for (const limit of [3, 5, 8, 12, Infinity]) {
    const ok = tries.filter((t) => t.score <= limit);
    if (ok.length) return pickOne(ok, rng).deck;
  }
  return tries[0].deck;
}
