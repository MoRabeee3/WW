// Every string the player sees, apart from role names and descriptions (those live in roles.js).
// To add a language later, copy these objects and switch on a setting.

import { ROLES } from './roles.js';

export const TEXT = {
  appTitle: 'Werewolf',
  appSubtitle: 'One phone. One village. Trust no one.',
  newGame: 'New game',
  resumeGame: 'Resume game',
  rolesInfo: 'Roles and rules',
  settings: 'Settings',
  playersTitle: 'Players',
  rolesTitle: 'Roles',
};

export const t = (key) => TEXT[key] ?? key;

// Night steps: what the narrator says and what the screen shows.
export const STEP_TEXT = {
  cupid: { title: 'Cupid', me: 'I am Cupid', icon: ROLES.cupid.icon, wake: 'Cupid, wake up. Choose two players to fall in love.', sleep: 'Cupid, close your eyes.', prompt: 'Pick two players to be the Lovers.' },
  lovers: { title: 'Lovers', me: 'We are the Lovers', icon: '💞', wake: 'Lovers, wake up. Look at the phone to see who you love.', sleep: 'Lovers, close your eyes.', prompt: 'These two are in love. If one dies, so does the other.' },
  wildchild: { title: 'Wild Child', me: 'I am the Wild Child', icon: ROLES.wildchild.icon, wake: 'Wild Child, wake up. Choose your role model.', sleep: 'Wild Child, close your eyes.', prompt: 'Pick your role model. If they die, you become a werewolf.' },
  doppelganger: { title: 'Doppelganger', me: 'I am the Doppelganger', icon: ROLES.doppelganger.icon, wake: 'Doppelganger, wake up. Choose the player you will copy.', sleep: 'Doppelganger, close your eyes.', prompt: 'Pick a player. If they die, you take their role and their side.' },
  copied: { title: 'Doppelganger', me: 'I am the Doppelganger', icon: ROLES.doppelganger.icon, wake: 'Doppelganger, wake up. See if you have a new role.', sleep: 'Doppelganger, close your eyes.', prompt: 'The player you copied has died. You now have their role:' },
  toughguy: { title: 'Tough Guy', me: 'I am the Tough Guy', icon: ROLES.toughguy.icon, wake: 'Tough Guy, wake up. Choose someone to guard.', sleep: 'Tough Guy, close your eyes.', prompt: 'Pick a player to guard. You can pick yourself.' },
  hunter: { title: 'Hunter', me: 'I am the Hunter', icon: ROLES.hunter.icon, wake: 'Hunter, wake up. Choose who you aim at.', sleep: 'Hunter, close your eyes.', prompt: 'Pick who you aim at. If you die, they die with you.' },
  harlot: { title: 'Harlot', me: 'I am the Harlot', icon: ROLES.harlot.icon, wake: 'Harlot, wake up. Choose whose house you spend the night in.', sleep: 'Harlot, close your eyes.', prompt: 'Pick a player to visit tonight.' },
  auraseer: { title: 'Aura Seer', me: 'I am the Aura Seer', icon: ROLES.auraseer.icon, wake: 'Aura Seer, wake up. Choose a player to check.', sleep: 'Aura Seer, close your eyes.', prompt: 'Pick a player to see their aura.' },
  grandma: { title: 'Grumpy Grandma', me: 'I am the Grumpy Grandma', icon: ROLES.grandma.icon, wake: 'Grumpy Grandma, wake up. Choose someone to silence.', sleep: 'Grumpy Grandma, close your eyes.', prompt: 'Pick a player. They cannot talk or vote tomorrow.' },
  littlegirl: { title: 'Little Girl', me: 'I am the Little Girl', icon: ROLES.littlegirl.icon, wake: 'Little Girl, wake up. Will you peek at the wolves?', sleep: 'Little Girl, close your eyes.', prompt: 'Peek at the werewolves? 20% chance you see one of them, 5% chance they catch you and you die.' },
  masons: { title: 'Masons', me: 'We are the Masons', icon: ROLES.mason.icon, wake: 'Masons, wake up and see each other.', sleep: 'Masons, close your eyes.', prompt: 'These are the Masons. You can trust each other.' },
  minion: { title: 'Minion', me: 'I am the Minion', icon: ROLES.minion.icon, wake: 'Minion, wake up. See who the werewolves are.', sleep: 'Minion, close your eyes.', prompt: 'These are the werewolves. They do not know who you are.' },
  bodyguard: { title: 'Bodyguard', me: 'I am the Bodyguard', icon: ROLES.bodyguard.icon, wake: 'Bodyguard, wake up. Choose someone to guard.', sleep: 'Bodyguard, close your eyes.', prompt: 'Pick someone to guard. If they are attacked, you die instead.' },
  doctor: { title: 'Doctor', me: 'I am the Doctor', icon: ROLES.doctor.icon, wake: 'Doctor, wake up. Choose someone to protect.', sleep: 'Doctor, close your eyes.', prompt: 'Pick someone to protect tonight.' },
  seer: { title: 'Seer', me: 'I am the Seer', icon: ROLES.seer.icon, wake: 'Seer, wake up. Choose a player to check.', sleep: 'Seer, close your eyes.', prompt: 'Pick a player to see their role.' },
  fox: { title: 'Fox', me: 'I am the Fox', icon: ROLES.fox.icon, wake: 'Fox, wake up. Choose a player to sniff.', sleep: 'Fox, close your eyes.', prompt: 'Pick a player. You learn if they or a neighbor is a werewolf.' },
  sorceress: { title: 'Sorceress', me: 'I am the Sorceress', icon: ROLES.sorceress.icon, wake: 'Sorceress, wake up. Search for the Seer.', sleep: 'Sorceress, close your eyes.', prompt: 'Pick a player to learn if they are the Seer.' },
  spellcaster: { title: 'Spellcaster', me: 'I am the Spellcaster', icon: ROLES.spellcaster.icon, wake: 'Spellcaster, wake up. Choose someone to silence.', sleep: 'Spellcaster, close your eyes.', prompt: 'Pick a player. They cannot talk or vote tomorrow.' },
  newwolves: { title: 'New wolves', me: 'We are the werewolves', icon: '🐾', wake: 'Werewolves, wake up. Your pack has grown.', sleep: 'Werewolves, close your eyes.', prompt: 'These players are now werewolves. One wolf, tap each of them on the shoulder now. From tomorrow night, they wake with you.' },
  wolves: { title: 'Werewolves', me: 'We are the werewolves', icon: ROLES.werewolf.icon, wake: 'Werewolves, wake up. Choose your victim.', sleep: 'Werewolves, close your eyes.', prompt: 'Agree on a victim.' },
  bigbadwolf: { title: 'Big Bad Wolf', me: 'I am the Big Bad Wolf', icon: ROLES.bigbadwolf.icon, wake: 'Big Bad Wolf, wake up. Choose a second victim.', sleep: 'Big Bad Wolf, close your eyes.', prompt: 'Pick a second victim.' },
  whitewolf: { title: 'White Werewolf', me: 'I am the White Werewolf', icon: ROLES.whitewolf.icon, wake: 'White Werewolf, wake up. You may kill one wolf.', sleep: 'White Werewolf, close your eyes.', prompt: 'Pick a wolf to kill, or skip.' },
  witch: { title: 'Witch', me: 'I am the Witch', icon: ROLES.witch.icon, wake: 'Witch, wake up. Here is tonight\'s victim. Will you use a potion?', sleep: 'Witch, close your eyes.', prompt: '' },
  serialkiller: { title: 'Serial Killer', me: 'I am the Serial Killer', icon: ROLES.serialkiller.icon, wake: 'Serial Killer, wake up. Choose your victim.', sleep: 'Serial Killer, close your eyes.', prompt: 'Pick a player to kill.' },
  cultleader: { title: 'Cult Leader', me: 'I am the Cult Leader', icon: ROLES.cultleader.icon, wake: 'Cult Leader, wake up. Choose someone to join your cult.', sleep: 'Cult Leader, close your eyes.', prompt: 'Pick a player to join your cult. They will not be told.' },
  piper: { title: 'Piper', me: 'I am the Piper', icon: ROLES.piper.icon, wake: 'Piper, wake up. Choose two players to charm.', sleep: 'Piper, close your eyes.', prompt: 'Pick two players to charm. They will not be told.' },
};

export const SAY = {
  nightFalls: (n) => `Night ${n}. Everyone, close your eyes.`,
  morning: 'Everyone, wake up.',
  vote: 'Time to vote.',
};

const NIGHT_CAUSES = ['wolves', 'bigbadwolf', 'whitewolf', 'serialkiller', 'poison', 'knight', 'bodyguard', 'harlot'];

// One morning or vote event as a sentence.
const name = (g, id) => g.players.find((x) => x.id === id).name;

export function newsText(n, g) {
  const p = n.id != null ? g.players.find((x) => x.id === n.id) : null;
  // Roles of dead players stay secret until the game is over.
  const was = '';
  switch (n.type) {
    case 'quiet': return 'Nobody died last night.';
    case 'growl': return 'The bear growls. A werewolf sits next to the Bear Tamer.';
    case 'silenced': return `${p.name} is silenced today and cannot talk or vote.`;
    case 'noElimination': return 'Nobody is eliminated today.';
    case 'idiot': return `${p.name} is the Village Idiot. They stay alive but can no longer vote.`;
    case 'prince': return `${p.name} is the Prince and cannot be eliminated this way. They stay alive.`;
    case 'newMayor': return `${p.name} is the new Mayor.`;
    case 'mayorReveal': return `${p.name} reveals they are the Mayor. Their vote now counts twice.`;
    case 'holyHit': return `${p.name} is the Priest and threw holy water at ${name(g, n.target)}, who was a werewolf.`;
    case 'holyMiss': return `${p.name} threw holy water at ${name(g, n.target)}, who is not a werewolf. The holy water turned on ${p.name}.`;
    case 'gunshot': return `${p.name} is the Gunner and fired at ${name(g, n.target)}.`;
    case 'death':
      if (n.cause === 'grief') return `${p.name} died of a broken heart.${was}`;
      if (n.cause === 'hunter' || n.cause === 'gunner') return `${p.name} was shot.${was}`;
      if (n.cause === 'vote') return `The village voted out ${p.name}.${was}`;
      if (NIGHT_CAUSES.includes(n.cause)) return `${p.name} was found dead.${was}`;
      return `${p.name} died.${was}`;
    default: return '';
  }
}

export const WIN_TEXT = {
  village: { title: 'The village wins', icon: '🏡' },
  wolves: { title: 'The werewolves win', icon: '🐺' },
  lovers: { title: 'The Lovers win', icon: '💞' },
  cultleader: { title: 'The Cult Leader wins', icon: '🕯️' },
  piper: { title: 'The Piper wins', icon: '🎶' },
  whitewolf: { title: 'The White Werewolf wins', icon: '🤍' },
  serialkiller: { title: 'The Serial Killer wins', icon: '🔪' },
  tanner: { title: 'The Tanner wins', icon: '🧥' },
  angel: { title: 'The Angel wins', icon: '😇' },
  draw: { title: 'Nobody wins', icon: '🪦' },
};

export const RULES_SUMMARY = [
  'Everyone gets a secret role. Werewolves hide among the villagers.',
  'At night, everyone closes their eyes. The phone calls each role in turn. When your role is called, open your eyes, take the phone, make your choice, put it back and close your eyes.',
  'In the morning, the phone tells everyone who died.',
  'During the day, talk, accuse and defend. Then vote to eliminate one player. A tie means nobody goes.',
  'If someone taps you on the shoulder at night, you have been turned into a werewolf. From the next night, wake with the wolves.',
  'Dead players stay quiet for the rest of the game.',
  'The village wins when every werewolf is dead. The wolves win when they equal or outnumber everyone else. Some roles have their own way to win.',
];
