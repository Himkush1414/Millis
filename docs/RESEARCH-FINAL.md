# Research: game design, pacing and flow

Written 2026-12-23. The first study (`RESEARCH-POLISH.md`) covers game feel, interface, sound, haptics and
accessibility. This one covers what it left open: understanding a game in seconds, difficulty over fifty levels,
failing and retrying, story, reward moments and an honest shop.

**How to read it.** Pages 3, 10, 11, 12, 13, 14, 16 and 17 were opened and support the claim beside them (12 only in
part: it says failure drives learning, not how to word it). The rest were read as search extracts only: some refused
automated reading, others were not opened. Most are practitioner articles, not studies. "Judgement" marks a decision of ours that no source supports directly. Principles only: no art,
sound, names, characters or layouts were taken from any game.

The "In Millis" column is a plan until the last column says done.

## 1. Understanding a game in five seconds

| What it is | Why it works | In Millis | State |
| --- | --- | --- | --- |
| Short-form games open each round with one word or phrase that names the goal ([review][1]). | The player holds one goal and looks for the means, instead of reading a rule while the clock runs. | Every game has one short verb of its own ("Drop it", "Spot the lie"), shown large as play begins and gone before the first event. The rule sits under the countdown and stays in the bar. | done |
| Each round asks for one action, and usually only one way succeeds ([Fishburn, CMU][2]). | Nothing to choose between, so the first try is already the real thing. | Fifty games, one input idea each. The exceptions, Split Focus and One Human Limit, sit near the end of the climb. The audit found four games that repeated another; 5, 8, 25 and 30 have new mechanics. | done |
| Familiar fiction keeps sudden changes understandable ([Gingold][3]). | You know how moles, lights and wires behave before you read anything. | Rule, world and object must name the same thing. The review found two that did not: Twin Taps said "sparks" and drew hearts, Quick Count said "dots" and drew fireflies. | done |
| Rhythm games put a short practice in front of each new idea ([series article][4]). | The first attempt is safe, so it teaches. | The first event of each game is always the plain case: never a decoy, never the odd rule. The audit fixed four games that could open with a trick: 37, 45, 46 and 48. | done |

## 2. Difficulty over fifty levels

| What it is | Why it works | In Millis | State |
| --- | --- | --- | --- |
| Good curves rise like a saw blade: climb, relief, higher climb ([guide][5], [overview][6]). | Constant pressure is numbing. A valley makes the next peak visible. | The level after each checkpoint gives 12% more time and asks 15% fewer hits. Every other step still tightens. | done |
| An easier level after a hard one lets people use what they learned and feel clever ([Puzzledorf][7]). | Skill becomes visible to the player. | Relief lands on the level after each checkpoint. | done |
| A new idea on top of a difficulty peak is the classic mid-game spike ([guide][5]). | Two unknowns at once read as unfair. | Where a peak does bring a new rule (30), the game stops, says it, and uses it at once. | done |
| Combination stages test everything learned so far ([Kotaku on remix stages][8]). The counterpoint: they are also large spikes, and a predictable one is an anticlimax ([TV Tropes][9]). | Mastery is shown, not told. | Tier finales mix ideas from their own tier. One Human Limit already does this for the whole game. Limit Break, a second wait-then-tap game, made way for Zenith's Trial, the finale of Legendary. | done |

## 3. Failing and trying again

| What it is | Why it works | In Millis | State |
| --- | --- | --- | --- |
| Hard games that keep players restart in under a second, without a screen in between ([Super Meat Boy][10], [Game Developer][11]). | Failure becomes rhythm, not punishment. | A run restarts at a checkpoint, so the panel stays, but its intro card goes: after "try again" the countdown starts at once. | done |
| Say what happened, not that you lost ([learning through failure][12]). | A reason is something to fix. | Every fail already names its cause, often in milliseconds. Keep, and add no blame. | done |

## 4. Reward moments

| What it is | Why it works | In Millis | State |
| --- | --- | --- | --- |
| Big celebrations are kept for landmarks; repeating one turns it into wallpaper ([streak teardown][13]). | Rarity gives it meaning. | Three sizes: a clear, a milestone, a tier ending. Only the last two overshoot. | done |
| Give an animation a beat even without sound, and do not bury the payoff (a designer at Duolingo, personal post). | The eye should land on the number. | On a clear, the time is the largest thing on screen and the tick supports it. | done |
| Streak screens lean on the fear of losing a count ([study of 859 designs][14]). | It works, by pressure. | **Not used.** No daily streak, no reminder, no countdown offer. | done |

## 5. Story

| What it is | Why it works | In Millis | State |
| --- | --- | --- | --- |
| The simplest method wraps levels in small story beats ([Short][15]). A story needs a character, a conflict and a change ([GameAnalytics][16]). | Progress gets a reason. | Zenith doubts that a human can get below the limit. Milli bets on you. Every tier moves that argument one step, and level 50 settles it (`src/characters/story.ts`). | done |
| Story progress and play progress should be the same thing ([Juego Studio][17]). | Nobody has to track two lines. | Beats sit only on tier entries, milestones and endings, one line each, never during play, told once. | done |
| A story needs to end ([Pocket Gamer][18]). | An ending is a reward. | Fifty levels, two endings, no filler after them. | done |

## 6. An honest shop

| What it is | Why it works | In Millis | State |
| --- | --- | --- | --- |
| A study of 1,496 mobile games found dark patterns even in harmless-looking ones ([arXiv 2412.05039][19]). | They are easy to add by habit. | A written list of what we refuse: timed offers, a currency that hides prices, a continue that costs more each time, a failure called "so close" when it was not. See `docs/DECISIONS.md`. | done |
| Clearly priced items are the honest opposite of hidden costs (search extract; judgement). | Trust lasts longer than a sale. | Real price on every button, no invented "Popular" tag, one item type, one revive a run, free keys explained first. | done |

## 7. Reaction time facts used by the re-audit

| What it is | In Millis | State |
| --- | --- | --- |
| With a random delay, people react faster the longer they have waited, because the signal becomes more likely ([foreperiod study][20]). | Wait-then-tap games draw from a wide range, so counting does not work: gaps vary from 0.6 to 1.4 times their base. | done |
| Switching rules costs time and errors compared with repeating (well established; Monsell 2003 is the usual review, not opened). | Games that switch rules need a wider window than games that repeat. The human-speed players check it with at least a tenth of the reaction to spare. | done |

## What the searches did not answer

No timing data on how fast people grasp a new rule. Nothing on Super Hexagon's restart. No study of relief levels in
casual games, and no figures for false starts. Those choices are judgement, checked only by simulated players.

[1]: https://www.backloggd.com/reviews/everyone/eternity/liked/warioware-inc-mega-microgames/
[2]: https://press.etc.cmu.edu/file/download/868/06d51f33-0868-4366-a930-3d62cec0dbd0
[3]: https://gamestudies.org/0501/gingold
[4]: https://en.wikipedia.org/wiki/Rhythm_Tengoku
[5]: https://bugnet.io/blog/difficulty-curves-how-to-get-them-right
[6]: https://www.abratabia.com/game-design/difficulty-curves.php
[7]: https://www.gamedeveloper.com/game-platforms/reflections-on-difficulty-pacing-in-i-puzzledorf-i-
[8]: https://kotaku.com/rhythm-heaven-s-remix-stages-are-genius-1712462339
[9]: https://tvtropes.org/pmwiki/pmwiki.php/YMMV/RhythmHeaven
[10]: https://screenwiseapp.com/media/super-meat-boy-game
[11]: https://gamedeveloper.com/design/keep-them-coming-back
[12]: https://gamedeveloper.com/design/failure-by-design-encouraging-learning-through-failure-with-games-
[13]: https://duolingo.deconstructoroffun.com/mechanics/streaks
[14]: https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs.md
[15]: https://emshort.blog/2020/01/09/casual-games-and-storylets-or-how-to-make-game-mechanics-express-choice/
[16]: https://www.gameanalytics.com/blog/budget-games-top-the-charts-by-focusing-on-story
[17]: https://www.juegostudio.com/blog/storytelling-in-casual-games
[18]: https://pocketgamer.biz/storytelling-in-free-to-play-games-the-good-and-the-bad
[19]: https://arxiv.org/abs/2412.05039
[20]: https://link.springer.com/doi/10.1007/s00426-020-01297-1
