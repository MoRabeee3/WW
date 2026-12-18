// Every string the player sees. Add another language as a second object later.
export const TEXT = {
  appTitle: 'Werewolf',
  appSubtitle: 'One phone. One village. Trust no one.',
  newGame: 'New game',
  rolesInfo: 'Roles',
  playersTitle: 'Players',
  comingSoon: 'Coming in the next step.',
};

export function t(key) {
  return TEXT[key] ?? key;
}
