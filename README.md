# Cricket Dice 🏏

A cricket board game where each ball is decided by a **weighted probability table** instead of a flat 1–6 die, so wickets fall at realistic rates. You captain both sides.

## Run it

Needs Node.js 18+ (no `npm install` needed: zero dependencies).

```bash
npm start
```

Open **http://localhost:3000**. The terminal also prints an address like `http://192.168.x.x:3000`: open that on your phone (same Wi-Fi) and it saves to the same file.

## Play anywhere: Vercel + MongoDB Atlas

The same code runs on Vercel. There, history is saved to MongoDB instead of `data/history.json`.

1. **MongoDB Atlas** (free M0 cluster, region Frankfurt): create a database user, allow `0.0.0.0/0` under *Network Access*, and copy the `mongodb+srv://…` connection string.
2. **Vercel**: *Add New → Project*, import this GitHub repo, framework preset **Other**, no build command. Under *Settings → Environment Variables* add:
   - `MONGODB_URI`: the Atlas connection string
   - optional `SAVE_PASSCODE`: only needed to move history saved before profiles existed into a profile
   - optional `MONGODB_DB` (default `cricket_dice`)
3. Redeploy and open the site.

### Profiles

The first screen asks **Who's playing?** Each profile has a name and a 4–8 digit PIN, and its own seasons, history and player stats. Devices remember the last profile; **Switch** in the top bar changes it. PINs are stored only as salted hashes. Up to 20 profiles.

Database collections: `profiles`, `meta`, `competitions`, `matches`, `stats`. Every document except profiles has a `profile` field, and its `_id` starts with the profile id (for example `zillur:cup-s1-m4`).

### Playing offline

Every save is first stored on the device (IndexedDB), then sent online. Without internet the game carries on: the home page shows *Offline · N matches saved on this device*, and the site still opens (a small service worker, `public/sw.js`, keeps the app's files). When the connection comes back the results upload by themselves (also every 30 seconds, or with **Sync now**). If another device saved in the meantime and nothing clashes, both are combined. If both devices played different matches (or the same fixture differently), the app asks which version to keep.

### Keep a copy on your computer

```bash
npm run pull -- https://your-site.vercel.app   # one profile's online history → data/history.json
npm run push -- https://your-site.vercel.app   # data/history.json → one profile online (replaces it; asks first)
```

Both ask which profile and its PIN. The site address is remembered after the first time. The History page also has a *Download history.json* button.

## Competitions

21 **city clubs**, one squad of 6 each, all play both competitions in one season. Dresden joined as the 21st club (players: Jordynne Grace, Austin Theorie, El Grande Americano, Johnny Gargano, Tatum Paxley, Ivy Nile).

| | Städteliga (league) | Städtepokal (tournament) |
|---|---|---|
| Teams | 21 city clubs in three divisions of 7 (1. Liga, 2. Liga, 3. Liga) | 21 city clubs |
| Players per team | 6 (same squad in both) | 6 |
| Overs | 5 (4 bowlers, max 2 each) | 6 (max 2 per bowler; batters retire not out after 12 balls) |
| Format | each division plays its own 7 clubs once (6 matches each, one club rests each round; 63 matches); the top of each table is the division champion (1. Liga = Städteliga champion), no semifinals or finals (most points, then net run rate); by the table, the bottom 2 of the 1. and 2. Liga go down and the top 2 of the 2. and 3. Liga go up. Seasons started before this change still had the top 4 → semifinals → final (72 matches) | 7 groups of 3 (21 matches) → the 7 group winners, 7 runners-up and the 2 best third-placed clubs, seeded 1–16 → Round of 16 (1 v 16, 2 v 15 …, no rematch from the same group) → quarterfinals → semifinals → final (36 matches) |

- **Changeover to 21 clubs:** the last season with divisions of 6 (18 clubs; 20 in the Städtepokal, in 5 groups of 4 and a second round) is finished as it is. In that season only the bottom club of the 1. Liga goes down and nobody goes down from the 2. Liga; the top 2 of the 2. and 3. Liga go up as usual. The 3. Liga is then filled up with the 2 former cup-only clubs and Dresden. Dresden goes into the draft like every club (keeps its 2 best, the rest are drafted).
- **One season:** the home page's *Next up* card alternates between the two competitions so they finish together. When both are finished, one draft sets the squads for the next season and both start together.
- **Club honours:** a club's card shows both competitions, its season history, its honours (Städteliga and division titles, Städtepokal wins, promotions, relegations and **Doubles**: division title + Städtepokal in the same season) and its last 5 seasons: Städteliga division and place, Städtepokal stage reached and final place.
- **Club card sections:** a club's card keeps its name, ranking and form at the top; everything else folds open and shut: Honours (open by default, with every season's Städteliga place and Städtepokal stage plus matches won and lost), Last 5 Städteliga matches, Last 5 Städtepokal matches, Top batters and Top bowlers (top 5 for the club), Club records and Current squad. Each header shows a short hint (titles, W/L form, the leader). Sections you open stay open for the next club card.
- **Club records:** played / won / lost overall and per competition, the longest winning run, and the club's highest and lowest total, highest chase, biggest wins and heaviest defeats (by runs and by balls left), highest score, best bowling, highest partnership and most sixes in an innings, each with a link to the scorecard.
- **Season by season:** with All seasons picked, a player card shows the runs and wickets of each season as bars (– = did not play that season).
- **Club ranking:** Elo-style points. Every club starts at 1000; after each Städteliga or Städtepokal match the winner takes points from the loser (K = 30, semifinal 36, final 40; × up to 1.5 for a big win: runs margin / 30 or balls left / 24; more points for beating a stronger club). From the season after the update on, every club goes back to 1000 when a club season starts; clubs on equal points keep the order they finished in last season, so the table opens exactly as the last one ended (earlier seasons carried their points over). Shown on the home page (top 5 / all 20), next to the club name in its card and in the hover / long-press quick look, with ▲/▼ for places moved since the start of the current round. The ranking list also shows the points each club won or lost in its latest match (Last).
- **Player stats by season:** the Player stats page and every player card have a season dropdown. **All seasons** (the default) shows career numbers; picking a season (a Städteliga and the Städtepokal played with it, or *Early days* for Städtepokal S1 and the old Länderliga) shows only that season, worked out from its scorecards. The competition chips, sorting and search work the same in both.
- **Award ceremony:** after the last match of a season (usually the Städtepokal final) a full-screen ceremony opens before the draft, revealing one award per click (with confetti for the big ones). For the 1. Liga, 2. Liga, 3. Liga and Städtepokal: champion, runner-up, player of the competition (Player of the Match points added up), best batter (most runs, strike rate breaks ties) and best bowler (most wickets, economy breaks ties). Then: promoted and relegated clubs, moments of the season (highest score, best bowling, fastest fifty or thirty, closest finish), Golden Bat and Golden Ball (all competitions together), Club of the Season (biggest climb in the club ranking over the season), the Double (division title + Städtepokal), the Team of the Season (2 batters, 2 all-rounders, 2 bowlers by season points; the best is captain) and finally the Player of the Season. Award winners get badges on their player card; History has a Hall of Fame with every season and a button to watch each ceremony again.
- **Over summary:** at the end of every over (on screen and on top of the bowler picker): runs, wickets, the balls of the over, the score and the bowler's figures.
- **Season story:** a news feed on the home page. Every round (one round of the Städteliga or the Städtepokal) adds its best 5 headlines: titles, finals and semifinals, records that fell, the best innings and bowling, the closest finish and the biggest win, unbeaten runs and losing streaks, collapses, players on a hot streak 🔥 (last 3 innings 15+ each and 70+ together; bowlers: a wicket in each of the last 3 and 6+ together) or out of touch ❄️, and big movers in the club ranking. The same story (e.g. a club's unbeaten run) only appears in its newest version. The newest 5 headlines are shown (normally all from the latest round), each with the round it came from. Tap a headline for the scorecard, player or club.
- **Records and trophy cabinet:** the History page lists all-time records (highest/lowest total, highest chase, biggest wins, highest score, highest partnership, fastest thirty and fifty, most sixes in an innings, best bowling, and career runs, wickets, sixes and Player of the Match awards) and a trophy cabinet of every club's titles. A pop-up announces any record that falls. The engine now notes the ball on which a batter reaches 30 and 50; older matches use the balls faced in the whole innings.
- **Achievement banners:** a banner with the name and numbers slides in for every thirty and fifty, hat-trick and 3+ wicket haul in a match you play, the Player of the Match when it ends, and the best performances (fifties, hat-tricks, 3+ wicket hauls; up to 3) after simulated matches. Tap it to open the player.
- **Team of the Round:** when every match of a round is finished (a Städteliga round across all three divisions, or a Städtepokal matchday, Round of 16, quarterfinal, semifinal or final), the 2 best batters, 2 best all-rounders and 2 best bowlers by Player of the Match points make the Team of the Round. It gets a pop-up when the round ends (close it with Close), a panel on the home page, its own tab in each competition, and a count on the player card.
- **Derbies:** neighbouring clubs (e.g. Hamburg v Bremen, the Nordderby; Leipzig v Dresden, the Sachsenderby) get a 🔥 derby tag on fixtures, the next-up card, the scoreboard and the scorecard. Next matches show the clubs' head-to-head record. Derbies are only labels: they don't change how the match is played.
- **Match reports:** every Städteliga and Städtepokal scorecard (and the result screen) has a short report: a headline and a few lines on the top scorers, best bowling, the key partnership and, in derbies, the head-to-head.
- **Partnerships:** the engine records every partnership (runs, balls and the two batters, the last one unbroken \*). They're listed under each innings and count for the "Highest partnership" record.
- **Batter v bowler:** the engine still records runs, balls and dismissals for each batter v bowler in every match (kept in the saved scorecards), but the player card no longer shows it.
- **Settings** (top menu, kept on each device): **Playing view** — the needle, two **dice** (their total gives the ball: 2 = out, 3 = three, 4 or 10 = two, 5 or 9 = one, 6–8 = dot, 11 = four, 12 = six) or the **field** from above (nine fielders, keeper and bowler; the field changes with the batter's shot; the nearest fielder chases, throws back, batters run; bowled, LBW, caught, stumped and run out are played out). In every view the engine rolls the result first from the same odds. **Sound** on/off (synthesised clicks and chimes). **Theme**: Pitch green, Floodlights, Test cap, Scoreboard, Royal, Ocean. **Language**: English, Deutsch, বাংলা — on-screen texts are swapped for their translation (js/i18n.js); names stay as they are, untranslated texts stay in English.
- **24 clubs from Season 5:** Wiesbaden, Jena and Braunschweig join when Season 4 is over (`expandTo24`, cupVersion 4). 24 clubs of 5 players. Städteliga: three divisions of 8, 2 up / 2 down (Season 4 is the changeover: nobody goes down, the 2. Liga winner and the top 2 of the 3. Liga go up, the new clubs start in the 3. Liga). Städtepokal (format v4): 6 groups of 4; the top 2 and the 4 best third-placed clubs reach the Round of 16. Season 5 was first started with 8 overs (`rules: 'v4'`) and restarted once with the v5 rules (that restart code is removed again: an old saved copy on another device had run it a second time): both 6 overs (`rules: 'v5'`). On 15 Dec 2026 the Städteliga became 4 Ligas of 6 (`ligaDivisions`: the first such season ranks the clubs by the 3 old divisions and cuts them into 6s; single round robin, 5 matches a club; `ligaMoves`: each lower Liga's winner goes up, each upper Liga's last club goes down, and a play-off (stage `PO`, `po` = the upper Liga) between the upper Liga's 5th (home) and the lower Liga's 2nd decides one more place; Liga S5 was set up again once by `regroupLiga5`, edition 3, the Städtepokal kept its matches). With 4 Ligas the club season is played in a fixed order (`playSlot`, `orderedPending`, `nextClubFixture`): every round goes 4. Liga, 3. Liga, Städtepokal (one matchday or knockout round), 2. Liga, 1. Liga. Colours: 1. Liga gold, 2. Liga silver, 3. Liga bronze, 4. Liga black, Städtepokal teal (`.lgp`, `.lg1`–`.lg4`, `.lgcup`). From the re-drafted club season 5: 7 overs and everyone bowls (`V5.pattern` [0, 4, 1, 3, 2, 1, 0] over `v5Ranked`: the two best bowlers of the three non-openers first, then the other three by bowling rating; so the openers bowl one over each); a main bowler's 2nd over costs 15; the other three bowl at −15 above a bowling rating of 50 (`bowlCut` in the engine); Städtepokal batters retire after 15 balls; innings about 76 (Pokal) and 64 (Liga), about 1.5 wickets. The Städtepokal is numbered from 0 since 15 Dec 2026 (`renumberCup`, flag `season0`): its first season is Season 0, so the Städteliga and Städtepokal of one club season share a number. Later that day club season 5 went back to the draft once more (`redoDraft5`, marker `db.clubs.redo5`): both competitions deleted, squads back to the end of Season 4, then a draft with no keepers in snake order by the club ranking (rank 1 first); the new competitions are edition 4. From club season 6 every club keeps 1 and the normal draft (weakest squad first, snake) is back. Earlier that day club season 5 had been started once more with lower scoring (`restartSeason5`, only from the online version; the new competitions carry `edition: 2` and `restartedAt`, and a device copy never brings back an older edition). The two openers don't bowl; the other three bowl in a fixed order by bowling rating (`bowlOrder`): the third over 1, the best overs 2, 4 and 6, the second best 3 and 5 — the bowler is never chosen. A bowler's 2nd over costs 35 bowling points, the 3rd is fresh again (`tiredOnce`). Scoring is tuned per competition (`scoring` × fours and sixes, ÷ dots; `wicketFactor`): a Städtepokal innings averages about 65, a Städteliga innings about 55 (the totals of Seasons 3–5), both with about 1.3 wickets an innings. Städtepokal batters retire not out after 14 balls. Player of the match uses the same rule as in all earlier seasons (fixed par: strike rate 125, economy 8; a wicket is 22 points). The draft keeps 2 per club, the new clubs pick until they have 5; the 6 players left over are reserves (no club) until a later draft picks them. Wiesbaden v Mainz, Jena v Erfurt and Braunschweig v Hannover are derbies.
- **Ratings every 4 seasons:** after Season 4, 8, 12 …, every player's BAT and BOWL move by at most ±7, by how they played over those 4 club seasons compared with what their rating promised (a straight line fitted through rating → performance; 3 points per standard deviation; fewer than 8 innings or 8 overs count for less, under 3 none). The changes are kept in `clubs.rated` and shown on the player card.
- **Renamed players:** Bronson Reed is now Wren Sinclair and Jon Moxley is now Kendal Gray, in every profile and on old scorecards (`FIXED_RENAMES`, which also renames three more players since 15 Dec 2026).
- **Delivery needle:** the bar shows the odds of each ball; the needle sweeps to the result. Dots, 1s, 2s and 3s glide in and settle. For a four, a six or a wicket the needle slows down near a border and creeps over it, and about half the time first slips into the next segment and drifts back. Then the hit segment pops (the others dim) and the result is stamped big (FOUR!, SIX!, OUT!); a six bursts, a wicket shakes the bar, and phones that allow it vibrate. Segments light up as the needle passes. A tap on the bar skips the sweep; Quick mode and Auto/Sim skip it too. On phones the bar sits right under the score so it and Bowl fit on one screen.
- **Shot directions:** from now on every scoring shot's direction is saved with the batter in the scorecard (`ww`: runs × 1000 + degrees, 0 = straight, clockwise = off side for a right-hander), kept for wagon wheels later. Older matches have none.
- **Player of the Season:** the best player across both competitions, plus the best of each division and of the Städtepokal (home page between seasons, and in History).
- **The old Länderliga** (16 states in two divisions, 7 players each) stays in History. A running Länderliga season is finished with the state squads; the switch to the city clubs happens at the next draft. Players keep their Länderliga stats as a separate "Länderliga (old)" row.

- 120 players in one shared pool. Each player belongs to one city team and (for 112 of them) one state team. The 8 not in a state squad play only the Städtepokal.
- **Cancel a season:** a running season (for example one in an old format) can be cancelled from its page; its matches are deleted and stats recalculated. Finished seasons are never touched.
- **The draft:** before every new season, each club keeps its 2 best performers of last season by Player of the Series points (Städteliga and Städtepokal together). Everyone else goes into a draft. Each player gets a temporary draft rating: their overall rating (average of bat and bowl) moved up 🔥 or down ❄️ by up to 15 for how they played last season (fewer matches count less). The team with the weakest real squad picks first, snake order; every team takes the best player left but makes sure it ends up with 2 batters and 3 bowlers. The draft is revealed in stages: first every club's 1st keeper, then its 2nd keeper, then one full round of picks at a time (Pick next round, or Skip to end). Every player shows last season's numbers for the Städteliga and the Städtepokal separately ("did not play" if they missed one). The draft is saved with the season (Draft tab). Draft ratings only count for the draft: matches always use the normal ratings. The same finished season always gives the same draft. Each season remembers its squads, so old seasons and scorecards stay correct.
- **Leaderboards** show each player's team (in that season, or their current team for all-time lists).
- Retired batters come back in (earliest first) only when everyone else is out or retired, and then bat with no limit.
- **Openers don't bowl:** in both competitions the two best batters open and never bowl. The other 4 share the overs (max 2 each, never two in a row), and a bowler's second over is bowled tired: −30 bowling rating for that over (median first innings: Städteliga about 55, Städtepokal about 66).
- **Getting set:** a batter is set after 25 balls (less likely out, more boundaries); openers are set after 12 balls. (The old nervous first 2 balls for new batters was removed because it caused too many collapses.)
- **Division leaders:** the Städteliga has no separate Leaders tab. Under each division's table (1., 2. and 3. Liga) are that division's leaders this season: the Player of the series points race (top 5), most runs and most wickets (top 5 each). The 1. Liga tab also shows the Player of the series once the season is over and the season records of the whole Städteliga. What each side needs still shows as "At stake" on the next match. The Städtepokal keeps its race boxes under the groups and its Leaders tab.
- **Form 🔥 ❄️:** each player's last 5 matches are compared with their own career average: batting by runs per innings (3 runs = 1 point), bowling by (20 × wickets − runs) per over (5 = 1 point). That gives up to ±4 rating points for the next competition match. 🔥 from +2, ❄️ from −2. Nothing permanent.
- **Last man stands:** in both competitions, when everyone else is out the last batter bats on alone and always keeps the strike. The innings is over when every batter is out (7 wickets in the league, 6 in the cup). Not used in Super Overs or friendly matches.
- **Toss:** the toss winner decides automatically from the pitch and its squad (green top with 2+ seamers: bowl; dusty turner: bat; flat road: chase; good pitch: bat with the stronger batting, bowl with the stronger attack, otherwise chase). The reason is shown and the match starts after 3 seconds.
- **Automatic plans:** in competition matches the computer picks shot and bowling plan from the situation (overs, wickets, required rate). When the chasers need more than 10 an over, the bowlers go fully tight only half the time, so chases are about 50/50.
- Older histories are upgraded automatically: Bonn, Essen, Augsburg and Karlsruhe left the Städtepokal and their players joined other cities. Finished seasons and a season already in progress keep the old format.
- Every match can be **played** ball by ball or **quick-simmed**. Both count toward stats.
- Group/league ties give 1 point each. A tied knockout is decided on boundary count, then fewer wickets lost, then a bowl-out.

## Your saved history: `data/history.json`

Everything is saved after each match into one file:

- `players`: names, ratings, city and state team
- `competitions`: every season, fixtures, results, and for finished seasons a `summary` with champion, runner-up, final, semifinals, top run scorers and wicket takers
- `matches`: full scorecard of every match
- `stats`: every player's career totals, plus `league` and `cup` splits (all = league + cup)

`data/history.backup.json` holds the version before the last save. To start over, stop the server and delete both files.

## Files

- `public/engine.js`: ball-by-ball match engine
- `public/competition.js`: squads, fixtures, standings, history and stats
- `public/js/*.js`, `public/style.css`, `public/index.html`: the game UI, in ten plain scripts that `index.html` loads in order and that share one scope (a name declared at the top of one file can be used by the files after it):
  - `core.js`: shared state and helpers, new match, toss, game flow
  - `i18n.js`: translations (Deutsch, বাংলা)
  - `settings.js`: Settings page, sound, colour themes, language switch
  - `play.js`: the live match (play screen, the field, scorecard, bowler picker, innings break, result)
  - `views.js`: the dice and field views of each ball
  - `data.js`: How it works, saving (online, offline copy, profiles), navigation and lookups
  - `home.js`: banners, derbies, Team of the Round, head-to-head, home page, season ceremony and story
  - `comp.js`: competition pages (tables, fixtures, draft, record pop-ups, division leaders)
  - `cards.js`: saved scorecards, Player stats and the player card, quick look, club ranking, club card
  - `history.js`: History page, keyboard shortcuts and start-up
- `public/sw.js`: keeps the app's files so it opens offline
- `server.js`: local server, saves `data/history.json`
- `api/db.js`, `api/_handler.js`: Vercel function, saves to MongoDB
- `pull.js`, `push.js`: copy history between MongoDB and `data/history.json`
- `simulate.js`: balance check (`npm run simulate`)
- `test-competitions.js`: simulates full seasons and checks stats add up (`npm test`)
- `build-single.py`: bundles the game into one HTML file for the phone link
