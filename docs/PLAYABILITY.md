# Playability

After the owner got stuck at level 3 or 4 on a real phone, every level was played by three kinds of made-up people.
Everything here is **verified** by tests unless it says assumed. No one but the owner has played on a phone.

## Why people got stuck

The windows were not the problem: 1.3 seconds or more in the first levels, and touch timing worked.

1. **One slip ended the run** and sent you back to level 1. With 5 to 10% clumsy taps and seven hits per level, that is
   most runs. Worst cause by far.
2. **Taps were judged too strictly.** A tap meant for the last picture counted against a new STOP or a new mine. A tap
   just beside a spark did nothing, so the spark ran out.
3. **Dot Trail (4)** wanted the finger almost on the dot, which your thumb hides, and moved off at once.
4. **The first rule was on screen for 1.4 seconds.** That is too short to read and understand.
5. A touch whose end the phone never reported could block later touches. Found by reading the code; never seen happen.

## What changed

- **Second chances:** 3 per level in levels 1 to 7, 2 in 8 to 14, 1 after that. They are the hearts at the top. A mistake
  shows what went wrong and the rule, then play goes on with your hits kept.
- **Levels 1 to 7 restart where you failed**, not at level 1. From 8 on you go back to the checkpoint, as before.
- **Nothing is judged in the first 220 ms**: nobody can react that fast, so such a tap was meant for something else.
- Windows are 30 ms longer everywhere, for the delay of the phone itself.
- The first two tries at a level show the rule and the finger gesture for about 3 seconds before anything happens.
- Smoothed: 4, 7, 13, 16, 19, 21, 24, 25, 26, 30, 32, 34, 44. Pattern Flash (28) starts with three cells and stops at
  five: seven cells at a glance was only possible for a machine.
- In Laser Gate (15), touching and lifting at once is a change of grip, not a mistake.

## The made-up people

| | Reaction | Extra time to choose | Mistimed taps | Finger off by | New rule |
|---|---|---|---|---|---|
| Clumsy | 320 to 450 ms | 70 to 175 ms | 1 in 10 | about 10 dp | half a second lost |
| Steady | 270 to 350 ms | 45 to 120 ms | 1 in 100 | about 6 dp | a moment lost |
| Practised | the edge of what each level needs | none | none | exact | none |

A slip is a tap half a second late, or a second tap nobody meant. They also fall for traps at the same rate.

## How many get through, with second chances

Clumsy people: 40 in levels 1 to 7, 30 in 8 to 14, 24 in 15 to 30.

| 1 to 6 | 7 | 8 to 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 100% | 98% | 100% | 88 | 83 | 100 | 96 | 75 | 58 | 63 | 92 | 75 | 50 | 38 | 100 | 100 | 67 | 50 | 21 |

By fours, 15 to 30 goes 92, 72, 66, 60%. Level 26 is a planned breather. Clean Cut (27) looks easier here than it is,
because the made-up people never slash a red spike by accident. Steady people clear 15 to 49 at close to 100%, and 50
three times in four.

Goals: 95% in levels 1 to 7 and 80% in 8 to 14 for clumsy people; 80% in 15 to 30 for steady people. The tests
`src/games/__tests__/people-*.test.ts` hold them at every check, with somewhat smaller crowds. To measure again:
`CROWD="clumsy 15-20 24" npx jest crowd-report`.

**Assumed:** that real people are like these. They are built from published reaction times, not from watching anyone.

## The check of all 50 levels

| What | How |
|---|---|
| Starts, right number, title, rule and count | a test runs 1 to 50 through the real play screen; all 50 seen in a browser |
| Can be finished, and ends | practised players, three tries each |
| Goes on after a mistake, never stuck | a mistake forced in every level |
| No crash on wild tapping | random players, all levels |
| Breaks, milestones, Beast Mode, Legendary, level 30 and 50 films, titles, keys | the same 1 to 50 run |
| Try again, revive once, save and load, back button, leaving the app | tests on the real play screen |
| Hit areas | every target takes touches at least 65 dp wide on a 360 dp phone, whole lanes or the whole screen in many |

Found and fixed on the way: the note of an old mistake came back after a pause; the pause card named the wrong next level
when you replayed an earlier one; lifting a resting finger after a mistake failed Laser Gate.
