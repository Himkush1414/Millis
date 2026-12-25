# Millis — The 50 Games

Every level is a different game. Each one has its own mechanic, look, sound identity and
intro hint. All input works with **touch and mouse** (multi-touch games accept two quick
sequential clicks). Windows are computed as `rtBase × levelFactor + 60 ms` (see
[DIFFICULTY.md](DIFFICULTY.md)).

**Legend.** *Input:* tap · hold · drag · swipe · multi-touch · audio cue.
*Unit* is what counts as one successful reaction toward the level's target.

## Warm-up (levels 1–7) · calm teal · breather after each level

| # | Game | One-line rule | Input | Mistake | Difficulty levers | Category |
|---|---|---|---|---|---|---|
| 1 | **First Spark** | Tap each spark before it fades. | tap | A spark fades, or you tap empty space | window, spark size, spread across stage | tap |
| 2 | **Drill Down** | Hit every drill. Never touch a mine. | tap | A drill gets away, or you hit a mine (empty hatches are harmless) | up-time, drills at once, share of mines | tap / go-no-go |
| 3 | **Green Light** | Tap on GO. Freeze on STOP. | tap | Tapping a STOP, or missing a GO | window, STOP ratio, foreperiod jitter | go/no-go |
| 4 | **Dot Trail** | Keep your finger on the gliding dot. | drag | Lifting, or straying off the dot longer than the grace time | speed, turn sharpness, dot size, grace | track |
| 5 | **Light Chain** | Draw through the chain in one stroke. | drag | The chain goes cold (lifting early only restarts it) | time, chain length 3 to 5 | track |
| 6 | **Zero Stop** | Stop the countdown on 0.00. | tap | Stopping outside the zero zone, or letting it fall past | tolerance, countdown speed | timing |
| 7 | **Pulse Sync** | Tap when the ring meets the circle. | tap (rhythm) | Tapping off-beat, or missing a beat | tolerance, tempo, tempo changes | rhythm |

## Rising (levels 8–14) · amber · breather after each level

| # | Game | One-line rule | Input | Mistake | Difficulty levers | Category |
|---|---|---|---|---|---|---|
| 8 | **Orbit** | Hold to swing out. Let go to come in. | hold | Flying past a star | orbit speed, where the stars sit | track |
| 9 | **Twin Taps** | Two gems at once. Get them both. | multi-touch | Either gem fades | window, distance between twins, size | multi-touch |
| 10 | **Word Clash** | Tap the shape of the FRAME, not the word. | tap (choice) | Wrong shape, or too slow | window, congruent ratio, option count | Stroop / choice |
| 11 | **Lane Dodge** | Tap left or right to dodge the falling walls. | tap | Colliding with a wall | fall speed, wave spacing, double walls | dodge |
| 12 | **Odd One Out** | Find the one tile that is different. | tap (search) | Wrong tile, or too slow | grid size, difference subtlety, window | visual search |
| 13 | **Sound Snap** | Tap only when you HEAR the snap. Ignore flashes. | audio cue | Tapping on a silent flash, tapping early, missing a snap | window, decoy flash rate, foreperiod | audio cue / fake-out |
| 14 | **Mirror Tap** | Tap where the spark's mirror twin would be. | tap | Tapping the spark itself, wrong side, or too slow | window, axis (vertical/horizontal), spread | spatial / Simon |

## Beast Mode (levels 15–19) · crimson heat · no breather

| # | Game | One-line rule | Input | Mistake | Difficulty levers | Category |
|---|---|---|---|---|---|---|
| 15 | **Laser Gate** | Hold to shield. Release when the gate opens. | hold / release | Not holding when the laser fires, or not releasing in time | open window, laser rhythm, fake flickers | hold / go-no-go |
| 16 | **Peripheral Ping** | Watch the center. Tap edge pings only when the center shows a ring. | tap | Tapping a ping while the center shows ✕, or missing a valid ping | window, ping distance, center switch rate | peripheral |
| 17 | **Number Rush** | Tap the numbers in ascending order before they collapse. | tap (sequence) | Wrong order, or the cluster collapses | cluster size, window per cluster | choice / sequence |
| 18 | **Lost in the Crowd** | Follow the marked light through the shuffle, then tap it. | tap (tracking) | Tapping the wrong light, or too slow | decoys, shuffle speed, shuffle length | multiple-object tracking |
| 19 | **Lights Out** | Tap the instant the lights go out — not before. | tap | Tapping before lights-out (false start), tapping on an aborted sequence, too slow | window, foreperiod, abort rate | fake-out |

## Legendary (levels 20–30) · gold & violet holographic · extra music layer

| # | Game | One-line rule | Input | Mistake | Difficulty levers | Category |
|---|---|---|---|---|---|---|
| 20 | **Gravity Flip** | Tap to flip gravity and dodge the spikes. | tap | Hitting a spike | scroll speed, spike density, paired spikes | dodge / timing |
| 21 | **Echo Rhythm** | Watch and hear the beat, then tap it back. | tap (rhythm memory) | A tap off by more than the tolerance, extra or missing taps | pattern length, tempo, tolerance | rhythm / memory |
| 22 | **Wire Defuse** | Swipe across the wire the detonator shows. | swipe | Cutting the wrong wire, or the fuse runs out | fuse time, wire count, look-alike symbols | swipe / choice |
| 23 | **Magnet Core** | Flick away spiky orbs. Let the smooth ones in. | tap (go/no-go) | A spiky orb reaches the core, or tapping a smooth one | orb speed, spawn rate, smooth ratio | go/no-go / track |
| 24 | **Shape Shift** | Tap the instant it becomes the target shape. | tap (timing) | Tapping on the wrong shape, or letting the target pass | morph speed, shape count, near-miss shapes | timing / choice |
| 25 | **Sand Tower** | Drop each block right on top of the tower. | tap | Dropping it too soon or too late, or never | swing speed, tolerance, the tower's lean | timing |
| 26 | **Orb Catcher** | Catch the glowing orbs. Dodge the spiked ones. | drag | Missing a glowing orb, or catching a spiked one | fall speed, spawn rate, spike ratio | track / dodge |
| 27 | **Clean Cut** | Slash the crystals while they are in the air. Leave the red spikes. | swipe | A crystal falls back, or cutting a spiked one | time in the air, spiked share, up to three at once | slash, go/no-go |
| 28 | **Pattern Flash** | Memorise the flashed cells, then tap them all. | tap (memory) | Tapping a cell that was not lit, or too slow | cells lit, flash time, grid size | memory flash |
| 29 | **Gap Hop** | Tap to hop out through the spinning ring's gap. | tap (timing) | Hitting a ring wall, or hesitating too long | ring speed, gap size, reversals | timing |
| 30 | **Zenith's Trial** | Tap the star's side. Moons mean wait. | tap | Wrong side, tapping a moon, or too slow | three acts, one announced rule each | finale |

## Beyond Human (levels 31–50) · prismatic legendary · the cast's mythic forms

| # | Game | One-line rule | Input | Mistake | Difficulty levers | Category |
|---|---|---|---|---|---|---|
| 31 | **Dual Lanes** | Two ships, two halves — tap a half to switch its ship. | multi-touch | Either ship collides | fall speed, desync between halves | multi-touch / dodge |
| 32 | **Clock Stop** | Tap as the hand crosses each marked tick. | tap (timing) | Tapping off a mark, or letting a mark pass | hand speed, tolerance, direction flips | timing |
| 33 | **Quick Count** | Count the flash. Tap the number. | tap (estimate) | Wrong count, or too slow | flash duration, dot count range, clustering | estimate |
| 34 | **Blackout Arrival** | The comet goes dark. Tap when it would arrive. | tap (prediction) | Tapping too early or too late | hidden fraction, speed variance, tolerance | estimate / anticipation |
| 35 | **Hold Rings** | Press, hold as the ring fills, release when it's full. | hold | Releasing early or late | fill speed, tolerance, overlapping rings | hold / timing |
| 36 | **Swipe Storm** | Swipe with solid arrows. Swipe against hollow ones. | swipe (choice) | Wrong direction, or too slow | window, inverted ratio, diagonal arrows | swipe / choice |
| 37 | **Liar Lights** | The sign says NOW or WAIT. Upside-down signs lie. | tap (go/no-go) | Acting on a lie, or missing a true NOW | window, lie ratio, sign rotation speed | misdirection |
| 38 | **Bounce Keeper** | Tap the ball as it drops into the strike band. | tap (timing) | Tapping outside the band, or the ball drops | gravity, band height, ball count | timing |
| 39 | **Tunnel Weave** | Steer through the winding tunnel. | drag | Touching the tunnel wall, or lifting | scroll speed, tunnel width, curvature | track |
| 40 | **Star Compass** | Eyes on the center. Swipe toward the star at the edge. | swipe (peripheral) | Wrong direction, or too slow | 4 → 8 directions, window, center distractors | peripheral / swipe |
| 41 | **Code Burst** | Digits flash one by one. Type the code. | tap (keypad memory) | Wrong digit, or too slow | code length, flash speed | memory flash |
| 42 | **Change Spot** | One shape changes. Tap it. | tap (search) | Tapping an unchanged shape, or too slow | field size, change subtlety | change detection |
| 43 | **Meteor Shield** | Drag around the core to block every meteor. | drag (rotate) | A meteor hits the core | meteor speed, simultaneous meteors, shield arc | track / dodge |
| 44 | **Beat Lanes** | Tap each lane as its note crosses the line. | tap (rhythm) | Off-beat tap, empty-lane tap, missed note | tempo, chords, tolerance | rhythm |
| 45 | **Split Focus** | Left: GO lights. Right: sparks. Both at once. | multi-touch | Any mistake on either side | window, event overlap | dual task |
| 46 | **Hot Swarm** | Tap balls that turn into stars. Never the diamonds. | tap (tracking) | Tapping a diamond or a plain ball, or a star cools off | swarm speed, decoy ratio, window | go/no-go / track |
| 47 | **Photo Finish** | Three boats race to the line. Tap the one that will be there first. | tap (judging speed) | Wrong boat, or none before the line | time to the line, lead of the winner | estimating arrival |
| 48 | **Pitch Sort** | High tone: tap the top. Low tone: tap the bottom. | audio cue (choice) | Wrong half, or too slow | window, pitch gap, misleading arrows | audio cue / choice |
| 49 | **Task Switch** | Circle frame: tap the bigger number. Square: the smaller. | tap (rule switch) | Wrong number, or too slow | window, switch rate | task switching |
| 50 | **One Human Limit** | The final trial: every kind of reaction, one last time. | all | Any rule broken | all levers at their peak | finale |

## Category coverage

| Category | Games |
|---|---|
| Tap | 1, 2, 5, 9 |
| Track / follow | 4, 5, 8, 26, 39, 43 |
| Timing / stop | 6, 24, 29, 32, 35, 38 |
| Memory flash | 21, 28, 41 |
| Go/no-go & choice | 3, 10, 16, 17, 23, 27, 36, 49 |
| Rhythm | 7, 21, 44 |
| Audio cue | 13, 48 |
| Multi-touch | 9, 31, 45 |
| Dodge | 11, 20, 31 |
| Estimate | 33, 34 |
| Peripheral | 16, 40 |
| Fake-out / misdirection | 13, 19, 37, 47 |
| Visual search / tracking | 12, 14, 18, 42, 46 |

## Audio-only games and accessibility
Games 13 and 48 rely on sound. If sound is muted, the game shows a gentle prompt to enable
it. The **Visual sound cues** setting (Settings → Accessibility) adds a waveform cue that
appears at the same moment as the sound, so the games stay playable without hearing.
