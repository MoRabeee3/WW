# Werewolf

A pass-and-play Werewolf game for one iPhone. It is a web app: open it in Safari, add it to the home screen, and it runs full screen and offline.

## Play

1. Add players in seating order, clockwise.
2. Pick roles, in one of two ways:
   - **Exact roles:** choose each role and how many. Empty seats become Villagers.
   - **Random from a pool:** choose which roles may appear. Each player gets a random role from the pool, so a role can come up several times or not at all, whatever the number of players. Nobody is told which roles are in the game or how many of each.
3. At night, pass the phone around. Each player sees their role and does their action on the spot: wolves vote, the Seer checks someone, and so on. Players with no power pick a suspect, so every turn looks the same. On night 1 this is also when everyone first sees their role.
4. In the morning the phone announces who died. Talk, then vote on the phone.

If you prefer the classic way, turn off "Pass the phone at night" on the roles screen. Everyone then closes their eyes and the phone calls each role out loud.

There are 31 roles, plus an optional elected Mayor. The full list and rules are in [PLAN.md](PLAN.md) and on the "Roles and rules" screen.

## Install on iPhone

1. Open https://morabeee3.github.io/ww/ in Safari.
2. Tap Share, then Add to Home Screen.
3. Open it once while online. After that it works without internet.

## Run locally

```
npm run serve      # serves on http://localhost:8000
npm test           # rule tests, needs Node 18+
```

No build step and no packages. Every file is plain HTML, CSS and JavaScript.

## Add a role

1. Add an entry to `js/roles.js`.
2. If it acts at night, add a step to `STEPS` in `js/rules.js`, plus its targets in `stepTargets` and its effect in `applyStep` or `resolveNight`.
3. Add its narration lines to `STEP_TEXT` in `js/text.js`.
4. Add a test in `tests/rules.test.js`.
5. Bump `VERSION` in `sw.js`.
