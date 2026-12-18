// Saving and loading. Everything lives in localStorage on the phone.

const GAME_KEY = 'ww.game';
const PREFS_KEY = 'ww.prefs';

const DEFAULT_PREFS = {
  names: [],
  roleCounts: null,
  setupMode: 'fixed',
  pool: ['werewolf', 'villager', 'seer', 'doctor', 'hunter', 'witch'],
  settings: { revealRoles: true, electMayor: false, timerMinutes: 3, narration: true, nightStyle: 'pass' },
};

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function loadPrefs() {
  const p = read(PREFS_KEY) || {};
  return { ...DEFAULT_PREFS, ...p, settings: { ...DEFAULT_PREFS.settings, ...(p.settings || {}) } };
}

export function savePrefs(prefs) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function updatePrefs(change) {
  const p = { ...loadPrefs(), ...change };
  savePrefs(p);
  return p;
}

export function loadGame() {
  const g = read(GAME_KEY);
  if (!g || g.version !== 1 || g.phase === 'over') return null;
  // Games saved by older versions.
  if (!Array.isArray(g.silenced)) g.silenced = g.silenced == null ? [] : [g.silenced];
  if (!Array.isArray(g.knightTargets)) g.knightTargets = g.knightTarget != null ? [g.knightTarget] : [];
  return g;
}

export function saveGame(g) {
  localStorage.setItem(GAME_KEY, JSON.stringify(g));
}

export function clearGame() {
  localStorage.removeItem(GAME_KEY);
}
