# Werewolf for iPhone: work plan

A pass-and-play Werewolf game that runs on one iPhone. It is a web app saved to the home screen, so it opens full-screen and works offline.

## Decisions

| Topic | Choice |
|---|---|
| Platform | Web app (HTML, CSS, plain JavaScript). No framework, no build step. |
| Play style | One phone, passed around. The app is the narrator. |
| Players | 5 to 16 |
| Starting roles | Werewolf, Seer, Doctor, Villager |
| Later roles | Hunter, Witch (step 9) |
| Narration | Spoken with the browser's text-to-speech, can be muted |
| Offline | Service worker caches every file after the first visit |
| Saving | Game state stored in `localStorage`, so a closed tab or a phone call doesn't lose the game |
| Language | English first. The text lives in one file so Arabic can be added later. |

## Game rules the app enforces

1. **Setup.** Enter names. Pick how many of each role. The app suggests a default mix: 1 wolf per 4 players, 1 Seer, 1 Doctor, the rest Villagers.
2. **Role reveal.** Each player in turn takes the phone, taps and holds to see their role, then taps "Done" and passes it on. A cover screen sits between players so nobody sees the last role.
3. **Night.** The phone goes on the table, or one person holds it facing away. In order:
   - Werewolves wake and choose one victim. Wolves see who their teammates are.
   - The Seer wakes and picks one player. The app shows "Werewolf" or "Not a werewolf".
   - The Doctor wakes and picks one player to protect. The Doctor can't protect the same person two nights in a row.
   - Dead roles still get a fake turn with a short wait, so nobody can tell from the timing which roles are gone.
4. **Morning.** The app announces who died, or that nobody died if the Doctor saved the victim. A dead player's role is shown (this can be turned off in settings).
5. **Day.** Players talk out loud. A timer is optional. Then a vote: each living player is tapped once, or the group agrees on one name. A tie means nobody is eliminated.
6. **Win check** after every death:
   - Villagers win when every wolf is dead.
   - Wolves win when living wolves are equal to or more than the living non-wolves.
7. **Game over.** Show the winner and every player's role. Offer "Play again with the same players".

## File layout

```
index.html          one page, every screen is a <section>
css/style.css       dark theme, large touch targets, iPhone safe areas
js/state.js         game state, save and load
js/rules.js         pure game logic: roles, night resolution, voting, win check
js/screens.js       draws each screen and handles taps
js/narrator.js      text-to-speech queue and mute
js/text.js          every string the player sees
js/app.js           starts the app, moves between screens
sw.js               service worker for offline use
manifest.json       name, icons, full-screen mode
icons/              home screen icons (180px for iPhone, 512px)
tests/rules.test.js tests for rules.js, run with Node
```

`rules.js` has no screen code, so the game logic can be tested on its own.

## Steps

Each step ends with something you can open and check before we move on.

| # | Step | You can check |
|---|---|---|
| 1 | Project skeleton: files above, dark theme, a home screen with "New game", screen switching | Page opens in a browser and the button works |
| 2 | Player setup: add, remove and reorder names, remember the last group | Names stay after a reload |
| 3 | Role setup: role counts, suggested mix, checks that the numbers add up and at least one wolf exists | You can't start with bad numbers |
| 4 | Role reveal: shuffle and deal, hold-to-reveal, cover screen between players | Each player sees only their own role |
| 5 | Game rules in `rules.js` with tests | `node tests/rules.test.js` passes |
| 6 | Night phase: wolves, Seer, Doctor screens, fake turns for dead roles | A full night resolves correctly |
| 7 | Day phase: death announcement, optional timer, voting, win check, game over screen | A whole game plays from start to finish |
| 8 | Narrator: spoken prompts for every phase, mute button, pauses between lines | Narration plays on iPhone Safari |
| 9 | Extra roles: Hunter (takes someone with them on death), Witch (one save potion, one kill potion) | Both roles work in a test game |
| 10 | Offline and install: service worker, manifest, icons, iPhone full-screen meta tags | Works in airplane mode after Add to Home Screen |
| 11 | Polish: resume a saved game, settings (reveal roles on death, timer length), haptic-style feedback, sounds | Closing and reopening keeps the game |
| 12 | Deploy and test on your iPhone | You play a real game |

## Deployment

The repo is private. GitHub Pages on a private repo needs a paid GitHub plan. Options, to decide at step 12:

1. Make the repo public and use GitHub Pages. Free, and updates go live on every push.
2. Keep the repo private and use Netlify or Cloudflare Pages. Both have free plans and connect to GitHub.
3. Keep it private and drag the folder onto Netlify Drop each time you want to update.

## Testing

- `rules.js` is tested with Node, no extra packages.
- Each screen is checked in a headless browser at iPhone size, with screenshots after each step.
- The final check is a real game on your phone.

## Out of scope for now

- Several phones playing together over Wi-Fi. That needs a server or a native app.
- App Store release.
