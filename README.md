# Werewolf

A pass-and-play Werewolf game for one iPhone. It is a web app: open it in Safari, add it to the home screen, and it runs full screen and offline.

## Play

1. Add players in seating order, clockwise.
2. Pick roles. Tap a role to read what it does. Empty seats become Villagers.
3. Pass the phone around. Each player presses and holds to see their role.
4. Put the phone in the middle. The phone calls each role at night and speaks the lines out loud.
5. In the morning it announces who died. Talk, then vote on the phone.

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
