# Round 3: what is wrong, worst first

Written from the 128 pictures in `docs/screens/round3/before/` (16 screens at 3 sizes, all 50 games on a tall phone, 15 of them also on a small phone and a tablet), read against `docs/RESEARCH-ROUND3.md`, and from the bots, which now also report when the first hit lands, the longest wait and how long a level takes.

- **Verified** here means: seen in a picture, read in the code or measured by a bot. The bots play at human speed without a miss, so a real player needs longer.
- **Assumed** means: a judgement about how it feels to a person. Nobody has played this round on a phone.

## The list

| # | Gap | Evidence | Research | What to do |
|---|---|---|---|---|
| 1 | **Six steps before the first tap that counts.** Logo, warning, menu, Play, intro card, "I'm ready", countdown. | Verified: `index`, `warning`, `menu`, `play` | First launch | A new player goes from the warning straight into level 1. The menu comes after. |
| 2 | **The scenery is clip-art, and the faces are not.** Lit, soft portraits stand before flat discs with hard rings, puffy clouds and picket fences. It looks like two different apps. | Verified: every menu picture, games 2, 9, 18, 27, 47, 48 | Colour, staging | One light for everything: soft glow in place of rings, haze at the foot of every hill, banks of mist in place of clouds. Cut the fence and the graves. |
| 3 | **Backgrounds that look like targets.** A pale disc hangs in the half where you must tap pale discs (45). The moon is as bright as an orb you must catch (26), and red fruit is as red as the orbs to avoid. Rings round the sun look like the ring round a spark (1). A round light sits behind the ghosts (18). | Verified: games 1, 12, 18, 23, 26, 29, 45 | Fairness, HUD | Nothing round, bright or ringed in the play area unless you can tap it. |
| 4 | **The paid button takes the place of the free one.** After a miss, gold means "spend a key" if you have one, and "try again" if you do not. | Verified: `Moments.tsx` | Fail and revive | "Try again" is always gold and always in the same place. The key is a quieter second choice. |
| 5 | **Three games are slow.** Reflex Duel takes 52 s for 14 taps, Lights Out 56 s for 10 with waits near 10 s, Bounce Keeper 57 s for 15. Reflex Duel is also the same game as Lights Out: wait, ignore the bluff, tap. | Verified: bots | Variety, pacing | Replace Reflex Duel with something no other level does. Shorten the waits in the other two. |
| 6 | **Arrow Clash is Zenith's Trial with less in it.** Both show a sign on one side and ask for a side, three levels apart. | Verified: code of 27, 30 and 36 | Variety | Replace Arrow Clash. |
| 7 | **Numbers look like source code.** The typeface is a programming face with a dot in the zero and wide gaps: "0 of 8", "None yet", "0 min". | Verified: HUD, stats, fail, clear | Typography | Numbers in the text face with equal-width digits. Drop the third family. |
| 8 | **The HUD is a card of small print.** The count, which is what you want at a glance, is small and in the corner. The rule stays for the whole level. The ticks stop short of the edge because of a streak that is not there. | Verified: all games | HUD | Large count, full-width ticks. The rule fades once you have shown you know it, and waits in the pause card. |
| 9 | **The Ready button is cut off on a small phone.** | Verified: `breather-small`, `clear-small` | Layout | Everything on the screen, always. |
| 10 | **Milli has a long thin neck.** The head floats above narrow shoulders, on the menu, the splash and the icon. | Verified: `menu-*`, `cast-*` | Characters | Shorter, wider neck and broader shoulders. |
| 11 | **Slow starts.** Echo Rhythm's first hit comes after 7 s, Code Burst's after 6 s. | Verified: bots | First five seconds | A shorter first pattern and code. |
| 12 | **Uneven length.** Dual Lanes, the opening of the last chapter, is over in 7 s, Magnet Core and Orb Catcher in 9 s. Their neighbours take 25 to 45 s. | Verified: bots | Pacing | Longer or shorter goals, so that levels past 20 take 12 to 40 s. |
| 13 | **The map says nothing about difficulty.** It has space for it: each chapter card ends in an empty strip. | Verified: `map-*` | Difficulty | Each chapter says how long you have to react. Trim the strip. |
| 14 | **Cartoon parts.** A mole with a pink nose, hearts, ghosts with eyes, a smiling ball, a triangle with a face, a robot in a poncho. | Verified: 2, 9, 18, 20, 29, 47 | "Nothing cartoonish" in the brief | Redraw as lights, machines and mineral forms. The rules stay. |
| 15 | **Ohm and Milli talk over the result.** A line, a scale, a face, the next level and a button compete between levels. | Verified: `breather-*` | Reward | Result first and large, one line, one next level. |
| 16 | **A character sells keys.** | Verified: `shop-*` | Shop | The shop explains what a key does and what each one costs. No face. |
| 17 | **The same sound on every hit.** A game's hit is one file, up to 25 times a level. | Verified: `GameHost`, the manifest | Sound | Small natural differences between hits. |
| 18 | **Music never rests.** One loop at one level for a whole chapter. | Verified: `music.mjs`, `play.tsx` | Music | It steps back when a level goes on and returns with the next. |
| 19 | **Dead cells in Stats.** "None yet" and "0 min" in the large numeral style. | Verified: `stats-*` | Hierarchy | An empty value is quiet, and says what will fill it. |
| 20 | **Cast ends two thirds of the way down.** | Verified: `cast-tall` | Layout | The portrait takes the space. |

## Screen by screen

- **Splash.** The best screen: one face, one light, one word. The ring is a hard line where everything else could be soft. The neck shows most here.
- **Warning.** Clear and honest, and long on a small phone. Leave the words alone, they are for safety.
- **Menu.** Play is obvious. The sun behind the head has a hard edge that meets the hair. The clouds look pasted on.
- **Map.** The path reads well. The future levels are nearly as bright as the finished ones.
- **Game.** The target is always the brightest thing, except in the games of gap 3. The HUD takes a sixth of a small phone.
- **Between levels.** Too many things of equal weight (gap 15) and one cut off (gap 9).
- **Miss.** Says what went wrong. Does not say what the rule was. "0 of 8 Done" is a clumsy way to say it.
- **Shop, Stats, Settings, Cast.** Tidy. Shapes from the scenery show between cards as odd yellow triangles.

## The fifteen weakest games

| Level | Game | Main fault | Pace: first hit, longest wait, length (s) |
|---|---|---|---|
| 2 | Mole Mash | Cartoon mole, clip-art fence and clouds | 1.1, 0.8, 5 |
| 5 | Light Chain | Brick wall busier than the lamps | 1.3, 1.4, 9 |
| 9 | Twin Taps | Hearts and candy clouds | 1.1, 1.2, 11 |
| 14 | Mirror Tap | A moon where the reflection may be | 1.1, 3.5, 15 |
| 18 | Ghost Tracking | Cartoon ghosts, graves, a moon behind them | 4.3, 4.2, 24 |
| 20 | Gravity Flip | A face on the player, flat cave | 1.9, 0.8, 12 |
| 23 | Magnet Core | The core holds a red spike like the ones to tap | 1.1, 1.1, 9 |
| 26 | Orb Catcher | Moon and fruit look like orbs | 1.8, 1.6, 9 |
| 27 | Arrow Clash | Too close to 30 | 1.1, 0.8, 13 |
| 29 | Gap Hop | Face on the ball, a moon like the ball | 1.7, 2, 26 |
| 34 | Blackout Arrival | Empty, and nothing shows where the comet is heading | 1.8, 2.1, 35 |
| 38 | Bounce Keeper | Slow, bare court | 2.7, 4.2, 57 |
| 45 | Split Focus | A false spark in the sky | 1.4, 0.9, 13 |
| 47 | Reflex Duel | Slow, a cartoon, the same as 19 | 3.6, 4.4, 52 |
| 48 | Pitch Sort | Clip-art birds, fish and clouds | 1.5, 1, 21 |

## Left as it is, on purpose

- **50 different worlds.** Research favours one place per chapter. Fifty places are what this game has that others do not, so they stay, under one light.
- **No daily reward, no notification, no advert.** The research names them as what works for revenue and what players resent.
- **The epilepsy warning before anything else.** It costs a tap and it stays.
