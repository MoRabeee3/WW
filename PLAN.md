# Werewolf for iPhone: work plan

## Status

All 15 steps are done. The game is live at https://morabeee3.github.io/ww/ (GitHub Pages, served from the `claude/serene-ramanujan-m6f4q1` branch).

- 40 rule tests pass (`npm test`), including 600 random 18-player games that must all end with a winner.
- Browser games at iPhone size were played from setup to game over with every role, with no errors.
- Offline use and resuming a game after a reload were checked in the browser.
- iOS Safari has no vibration API, so the game uses a short chime instead.

### Added after launch

- Hunter: aims at a player every night instead of shooting after death. When the Hunter dies, for any reason, the player they are aiming at dies too.

- Rules matched to the classic one-phone Werewolf app the group used before (from public role descriptions; the app itself could not be checked). New roles: Aura Seer, Priest, Gunner, Mayor (reveals for a double vote), Drunk, Wise Man, Leper, Doppelganger, Lone Wolf, Junior Werewolf, Tough Guy, Harlot, Mad Scientist, Grumpy Grandma. Changed roles: the Lycan turns into a werewolf when the wolves attack it; the Doctor may repeat a target and protect themselves once per game; the Bodyguard survives the first hit; the Witch can't poison on night 1; the wolves can kill the Serial Killer; cult members die with the Cult Leader; the Little Girl peeks with a 20% chance to see a wolf and 5% to be caught. Day powers have their own screen.

- Random role pool: the host picks which roles may appear, in any number. The phone deals a sensible, secret mix (rules in `DEAL_RULES` in `js/roles.js`): about one wolf per four players and under a third; every pooled role can repeat (up to 2 copies under 8 players, 3 under 14, 4 from 14), except Cupid, White Werewolf, Serial Killer, Cult Leader and Piper, which appear at most once; Masons in groups of 2 to 4 from 7 players; Apprentice Seer, Lycan and Sorceress only with a Seer; White Werewolf only with two other wolves; one lone killer; limits on wolf helpers and solo roles; Villagers fill any seats the pool can't; the fairest of many random deals is used. Every role works when dealt more than once: each holder acts on their own turn (two Doctors protect two players, each Witch has her own potions); in called-roles mode the holders wake together and act as one. In called-roles mode every pooled role is called at night, so the night order gives nothing away.
- Pass-the-phone nights (now the default): each living player takes the phone in turn and acts right away. Wolves vote one by one and see earlier votes; most votes wins, ties are random. The Witch sees the victim if the wolves have all voted already; otherwise she can choose to save "tonight's victim, whoever it is". Players with no power pick a suspect so every turn looks alike.
- Exact roles: every role except the five one-only roles can be set to 0 to 4 copies.
- `tests/combinations.test.js` plays every role at 1 to 4 copies and every pair of roles at 2 copies each, in both night styles, plus random deals from many pools. It checks the state after every night, death and vote (lovers live or die together, no dead player gets a turn, news never names a role, every game ends with a valid winner).
- The back button and the iPhone swipe-back gesture work on every screen.
- Dead players' roles stay secret until the game is over (the setting to reveal them was removed). Every dead player takes the phone once in private: a Hunter shoots from there, everyone else just sees "You are out of the game", so a Hunter's death looks like any other. The shot is announced as "X was shot."
- Secrecy: at night only the wolves share information (they see their pack and earlier wolves' votes). Every other choice stays on its owner's screen. The day vote is a secret ballot: the phone goes round with a cover screen between voters, and the result shows only totals and the outcome.

A pass-and-play Werewolf game that runs on one iPhone. It is a web app saved to the home screen, so it opens full-screen and works offline.

## Decisions

| Topic | Choice |
|---|---|
| Platform | Web app (HTML, CSS, plain JavaScript). No framework, no build step. |
| Play style | One phone, passed around. The app is the narrator. |
| Players | 5 to 20 |
| Seating | Names are entered in seating order, clockwise. Some roles use who sits next to whom. |
| Narration | Spoken with the browser's text-to-speech, can be muted |
| Offline | Service worker caches every file after the first visit |
| Saving | Game state stored in `localStorage`, so a closed tab or a phone call doesn't lose the game |
| Language | English first. The text lives in one file so Arabic can be added later. |
| Roles | 31 role cards in 5 groups, plus an optional elected Mayor (below). Each role is one entry in `js/roles.js`, so adding a role later means adding one entry and its rule. |

## Roles

### Group A: core (steps 5 to 7)

| Role | Team | What it does |
|---|---|---|
| Villager | Village | No power. Finds the wolves by talking and voting. |
| Werewolf | Wolves | Wolves wake together each night and choose one victim. |
| Seer | Village | Each night, checks one player and learns "Werewolf" or "Not a werewolf". |
| Doctor | Village | Each night, protects one player from being killed. Can't pick the same player two nights in a row. |

### Group B: classic roles (step 9)

| Role | Team | What it does |
|---|---|---|
| Hunter | Village | When the Hunter dies, they shoot one player, who dies too. |
| Witch | Village | Sees the wolves' victim each night. Has one healing potion and one poison potion for the whole game. |
| Cupid | Village | Night 1: links two players as Lovers. If one Lover dies, the other dies of grief. A wolf and a non-wolf Lover form their own team and win if they are the last two alive. |
| Bodyguard | Village | Each night, guards one player. If the wolves attack that player, the Bodyguard dies instead. |
| Mason | Village | Masons see each other on night 1, so they know who to trust. Comes in pairs. |
| Lycan | Village | A Villager who looks like a Werewolf to the Seer. |
| Little Girl | Village | Table role: may peek while the wolves are awake. If the wolves catch her, they can tell the group. The app does nothing extra. |
| Village Idiot | Village | If voted out, they are revealed and stay alive, but lose their vote. |
| Elder | Village | Survives the first wolf attack. |
| Mayor | Village | Elected by vote on day 1. Their vote counts twice and breaks ties. When the Mayor dies, they hand the title to another player. |
| Minion | Wolves | Knows who the wolves are. The wolves don't know the Minion. Looks like "Not a werewolf" to the Seer. |
| Tanner | Alone | Wins if voted out. The game ends at once. |

### Group C: advanced village roles (step 10)

| Role | Team | What it does |
|---|---|---|
| Fox | Village | Each night, picks a player and learns whether that player or either neighbor is a wolf. Loses the power the first time the answer is "no". |
| Knight | Village | If wolves kill the Knight, the first wolf clockwise from the Knight dies the next night. |
| Bear Tamer | Village | Each morning, if a wolf sits next to the Bear Tamer, the app announces "The bear growls". |
| Prince | Village | The first time the Prince is voted out, they are revealed and survive. |
| Apprentice Seer | Village | Becomes the Seer when the Seer dies. |
| Spellcaster | Village | Each night, silences one player. That player can't talk or vote the next day. |

### Group D: advanced wolf roles (step 11)

| Role | Team | What it does |
|---|---|---|
| Wolf Cub | Wolves | If the Wolf Cub dies, the wolves kill two players the next night. |
| Big Bad Wolf | Wolves | Kills a second victim alone each night, as long as no wolf has died yet. |
| Alpha Wolf | Wolves | Once per game, turns the wolves' victim into a wolf instead of killing them. |
| Sorceress | Wolves | Each night, checks one player and learns whether they are the Seer. Looks like "Not a werewolf" to the Seer. |
| White Werewolf | Alone | Wakes with the wolves. Every second night, may kill one wolf. Wins only as the last player alive. |

### Group E: solo roles (step 12)

| Role | Team | What it does |
|---|---|---|
| Serial Killer | Alone | Kills one player each night. Wolves can't kill them. Wins when only they and at most one other player are left. |
| Cult Leader | Cult | Each night, recruits one player into the cult. Wins when every living player is in the cult. |
| Piper | Alone | Each night, charms two players. Wins when every other living player is charmed. |
| Wild Child | Village, may switch | Night 1: picks a role model. If the role model dies, the Wild Child becomes a wolf. |
| Angel | Alone | Wins if eliminated on the first night or the first day vote. Otherwise becomes a Villager. |

### Later, if wanted

Thief (swaps for an unused role card on night 1) and Doppelganger (copies another player's role on night 1). Any role you remember can be added the same way.

## Game rules the app enforces

### Setup and reveal

1. Enter names in seating order.
2. Pick roles. The app suggests a mix for the player count and shows a balance meter (each role has a weight: wolves negative, village positive). It blocks starting with no wolves, or with more roles than players.
3. Pass the phone around. Each player holds a button to see their role, then taps "Done". A cover screen sits between players.

### Night order

Roles wake in this order. Night 1 only: Cupid, Lovers (see each other), Wild Child, Masons, Minion.

Every night: Bodyguard, Doctor, Seer (or Apprentice Seer once promoted), Fox, Sorceress, Spellcaster, Werewolves (with Alpha Wolf's choice), Big Bad Wolf, White Werewolf, Witch, Serial Killer, Cult Leader, Piper.

A role with no living player still gets a fake turn with a short random wait, so nobody can tell from the timing which roles are gone.

### Resolving the night

1. Collect every attack: wolves, Big Bad Wolf, White Werewolf, Serial Killer, Witch poison, Knight's delayed kill.
2. Cancel attacks: Doctor protection, Bodyguard (who dies instead), Elder's first life, Witch healing. Witch poison can't be blocked.
3. Apply deaths, then chain deaths: Lovers die of grief, a dead Hunter shoots, a dead Wolf Cub sets two kills for next night, the Wild Child's role model dying turns them into a wolf.
4. Morning announcement: who died (and their role, if that setting is on), Bear Tamer growl, who is silenced.

### Day and voting

1. Optional discussion timer.
2. Day 1 only: elect a Mayor, if the Mayor role is in the game.
3. Vote: for each living player in seat order, tap who they vote for. One person can enter a show of hands. Mayor counts twice. A tie means nobody is eliminated, unless the Mayor breaks it.
4. Apply the result: Tanner, Village Idiot, Prince and Angel rules, then chain deaths as above.

### Win check

Run after every death, in this order. The first match ends the game.

1. Tanner was voted out: Tanner wins.
2. Angel died on night 1 or the first vote: Angel wins.
3. Nobody is alive: draw.
4. Only the two mixed-team Lovers are alive: Lovers win.
5. Every living player is in the cult: Cult wins.
6. Every living player except the Piper is charmed: Piper wins.
7. White Werewolf is the only one alive: White Werewolf wins.
8. Serial Killer is alive with at most one other player: Serial Killer wins.
9. No wolves, Serial Killer or White Werewolf alive: Village wins.
10. Living wolves are equal to or more than everyone else, and no Serial Killer is alive: Wolves win.

## File layout

```
index.html          the page shell
css/style.css       dark theme, large touch targets, iPhone safe areas
js/roles.js         every role: name, team, weight, description, setup checks
js/rules.js         pure game logic: night order, night resolution, voting, win check
js/state.js         save and load (game and preferences)
js/setup.js         home, players, roles, settings and role guide screens
js/game.js          reveal, night, morning, day, vote and game over screens
js/ui.js            small DOM helpers
js/narrator.js      text-to-speech queue, mute, chimes
js/text.js          narration lines and announcements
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
| 1 | Project skeleton: files above, dark theme, home screen with "New game", screen switching | Page opens and the button works |
| 2 | Player setup: add, remove and reorder names in seating order, remember the last group | Names stay after a reload |
| 3 | Role setup: role picker grouped by team, role info cards, suggested mix, balance meter, count checks | You can't start with bad numbers |
| 4 | Role reveal: shuffle and deal, hold-to-reveal, cover screen between players | Each player sees only their own role |
| 5 | Rules engine for group A, with tests | `node tests/rules.test.js` passes |
| 6 | Night phase for group A, fake turns for dead roles | A full night resolves correctly |
| 7 | Day phase: announcement, timer, voting, win check, game over screen | A whole game plays from start to finish |
| 8 | Narrator: spoken prompts for every phase, mute button | Narration plays on iPhone Safari |
| 9 | Group B roles | Each role works in a test game |
| 10 | Group C roles | Each role works in a test game |
| 11 | Group D roles | Each role works in a test game |
| 12 | Group E roles | Each role works in a test game |
| 13 | Offline and install: service worker, manifest, icons, iPhone full-screen tags | Works in airplane mode after Add to Home Screen |
| 14 | Polish: resume a saved game, settings, sounds, vibration where iOS allows | Closing and reopening keeps the game |
| 15 | Deploy and test on your iPhone | You play a real game |

## Deployment

The repo is private. GitHub Pages on a private repo needs a paid GitHub plan. Options, to decide at step 15:

1. Make the repo public and use GitHub Pages. Free, and updates go live on every push.
2. Keep the repo private and use Netlify or Cloudflare Pages. Both have free plans and connect to GitHub.
3. Keep it private and drag the folder onto Netlify Drop each time you want to update.

## Testing

- `rules.js` is tested with Node, no extra packages. Every role gets tests for its power and for how it affects the win check.
- Each screen is checked in a headless browser at iPhone size, with screenshots after each step.
- The final check is a real game on your phone.

## Out of scope for now

- Several phones playing together over Wi-Fi. That needs a server or a native app.
- App Store release.
