# Research, round 3

Written 2026-12-25. Earlier studies cover game feel, motion curves, accessibility and the shape of the difficulty curve
(`RESEARCH-POLISH.md`, `RESEARCH-MOTION.md`, `RESEARCH-FINAL.md`). This one looks at what makes a casual game feel finished: the first
half minute, maps, HUD, losing, light and colour, type, sound that lasts, staging, and saying how hard something is.

**How far to trust it.** Sources 1 to 61 were opened for this study and the claim beside each number was read there. Sources marked
**S** were only seen as search extracts. Most are practitioners' articles or a company's own guidance, not experiments. "Judgement" marks a
decision of ours that no source settles. Store listings show what a studio chooses to say and show, not why it sells.

**Principles only.** No art, sound, character, name, text or layout was taken from anyone. Listing pictures were looked at, not kept.

## 1. The first thirty seconds

| Finding | Why it works | In Millis |
| --- | --- | --- |
| Skip splash screens, menus and agreements where possible, and let people act at once [1]. | Every screen before the first action is a chance to leave, and none of them is the game. | A new player goes from the warning straight into level 1. No menu, no intro card. The warning stays: it is a safety notice. |
| Teach one step at a time, in the moment it is needed [1]. | People remember what they use at once. | Level 1 teaches tapping. Keys, checkpoints and the cast are introduced where they first matter, never up front. |
| Budge found that 25% of new players finished the first loop. One task at its end was too hard for them. After the change it was 74% [2]. | One hard step early undoes everything before it. | The first event of every game must be slow, plain and winnable. The bots now check that the first five seconds hold no trick. |
| A game can open on its own fiction: in Alto's Adventure, pressing start releases the llamas you then chase [9]. | The start button is already part of the play. | The splash light, the warning and level 1 share one world and one colour, so the start is one movement. |
| Listings of the most installed games lead with one verb: match, tap, connect, stack [48-61]. | The verb is the promise. | The verb of each game is the largest thing shown before it starts. |

## 2. Menus and level maps

| Finding | Why it works | In Millis |
| --- | --- | --- |
| Keep high contrast for what is selected or can be pressed [5]. | Contrast is a pointer. Used everywhere, it points nowhere. | On the map only your level and the play button are bright. Locked chapters step back. |
| Flat areas look dull; fog adds volume and ties a map to the game's other screens [5]. | Depth without detail. | Soft light and haze in every painted place, the same in menus and games. |
| A level can hold several goals, so an old level gives a reason to come back [4]. | Replaying has a purpose. | Best time under every cleared level. Kept from round 2. |
| A saga map suits games where chance decides. Skilled players who are stuck on a map leave [3]. | In a game of skill, being stuck feels like a verdict. | Never sell a way past a level. A miss costs at most one stretch, and the first level after a checkpoint is gentler. |
| Clash Royale puts its controls on the surface and cuts the number of steps between places [22]. | Fewer doors, less friction. | Play is one tap from every main screen. |

## 3. The HUD

| Finding | Why it works | In Millis |
| --- | --- | --- |
| Away from the point you look at, fine detail and colour are lost. Big, bold and high in contrast survives [19]. | In a reaction game nobody looks at the HUD. It must be read from the corner of the eye. | The count and the line of ticks get larger and brighter. Lit against dark, never one hue against another. |
| Things packed together hide each other, and more so at the edge of sight [19]. | Crowding. | The rule leaves the HUD once play has begun: it was read before the start, and it stays on the pause card. |
| Every element competes for attention. Show it only when it is needed [20]. | Restraint is the design. | Level, name, count, ticks. The streak appears from three. |
| Motion at the edge draws the eye [19]. | Useful for danger, harmful during a reaction. | Nothing in the HUD moves on its own. Only the newest tick lights up. |
| Threes became good when obstacles, monsters and symbols were taken out [27, 28]. | What is left is the game. | Any label a game does not need after its first hit goes away. |
| Stack shows one number and nothing else during play [56, by eye]. | The number belongs to the scene. | The count is the largest thing in the HUD. |

## 4. Losing, reviving, trying again

| Finding | Why it works | In Millis |
| --- | --- | --- |
| A quick restart keeps cause and result together, so people think "I can fix that" [12]. | The mistake is still in mind. | "Try again" is always the same gold button in the same place. Paying a key never takes that place. |
| Cavanagh chose the restart time of Super Hexagon on purpose, and spent about half of development playing and adjusting [24]. | Tuning, not features. | The panel appears 0.65 s after a miss, long enough to see what happened. |
| "Hard, harder, hardest": his game says what it is and is not built to punish [24, 25]. | Honest framing turns losing into practice. | The panel says what happened, then the rule that was missed. No blame. |
| A game over screen breaks the flow it interrupts [11]. | It is a scene about the system, not the play. | The panel stands in the game's own chapter and is one card. |
| Candy Crush answers a loss with a short falling phrase and has almost no negative sounds [18]. | You are told, not told off. | One short, low miss sound per chapter. No buzzer. |
| Never help yourself to a player's items, and keep shop text neutral, away from the characters' mouths [34]. | Trust, and characters who are friends rather than sellers. | The shop loses its talking character. Revive states its price and what you keep. |

## 5. Colour, light and depth

| Finding | Why it works | In Millis |
| --- | --- | --- |
| A scene has an order: player, enemies, things to use, background. Value, saturation and hue can each show it [40]. | Seeing the order tells you what to do. | Backgrounds lose saturation and contrast around the play area, so the target is the brightest and purest colour. |
| Concept artists mute backgrounds to let play stand out; Ori is the usual example [42]. Alto uses paler colour behind [S1]. | Air between near and far. | Hills and peaks fade into haze toward their foot. |
| New background colours make similar levels feel different and show how much there is [40]. | Variety you can see at a glance. | Every game keeps its own colour world. |
| Monument Valley was meant to look like a page from a design magazine. Its maker names cohesion of sound, movement, colour and gradients as the reason it felt good [33]. | One hand drew everything. | One light for all: upper left, soft falloff, no hard rings, the same as in the portraits. |
| Alto's world is large and its people small, and detail is left out on purpose [6, 7, 8]. | Calm. | Cut clip-art: fences, puffy clouds, hard halos. |

## 6. Type

| Finding | Why it works | In Millis |
| --- | --- | --- |
| Use a display face for a few words and a plain one for the rest [29, 30]. | Personality in one, clarity in the other. | Unbounded for names and verbs. Manrope for everything else. |
| Look-alike characters create mistakes, and mistakes feel unfair [30]. | A misread number is a broken promise. | Digits must be plain. The dotted zero of the programming face goes. |
| Digits of equal width stop values from jittering [S2]. | The eye stays still. | Equal-width digits wherever a number changes. |
| Players notice a bad font first, and mods appear within days [31]. | Type is most of an interface. | Two families, no third. |

## 7. Motion and effects

| Finding | Why it works | In Millis |
| --- | --- | --- |
| Small things move briefly, large ones a little longer; what leaves is quicker [35]. | Speed is judged by distance. | Kept: 200 ms in, 120 out. |
| VFX artists "carry the heavy burden of restraint" so that players can tell what is going on [38]. | The effect must not hide the next event. | A hit is over before the next target. Its size follows the grade. |
| Players know an effect by its shape before anything else [39]. | Shape survives speed. | A hit is a ring, a miss is a cross. Never the reverse. |
| The size of an effect should match what it means [S3]. | A small act with a big effect lies. | Three sizes: hit, clear, milestone. |

## 8. Sound

| Finding | Why it works | In Millis |
| --- | --- | --- |
| "A sound that delights the first time might become unbearable after the five-hundredth." If it tires, the job was not done [16]. | A tap here is heard hundreds of times. | Every hit gets three natural variants that never repeat twice in a row. |
| Phone speakers have little bass and sharp highs, so reduce the highs and check through a filter that imitates one [17]. | What is heard is the speaker, not the file. | The mix is measured through a phone filter. The sharp band limit is tightened. |
| Any loop becomes boring. One advice is to play it once or twice and then rest [18]. | Silence makes the next note welcome. | After two passes the music sinks to a lower level until the next level starts. |
| A cue should last about one and a half times as long as people stay on a screen [43]. Contrast matters more than length [36]. | You leave before it repeats. | Levels last 15 to 45 s, the loops 32 s. Good enough, so the work goes into contrast. |
| Supercell's audio team puts sketches into the game early and has no house sound [16]. | A sound is judged in its place. | The audition screen plays sounds in their game, over the music. |
| Casual music is soft but still needs changes of key, mood or instrument [S4]. | Soft without change is wallpaper. | A quiet middle section in every loop. |

## 9. Haptics

| Finding | Why it works | In Millis |
| --- | --- | --- |
| A haptic should always have the same cause, match what is seen and heard, and never be overused [36b]. | People learn it like a word. | One tick for a hit, one pattern for a miss, one for a clear. Nothing else. |
| Always offer an off switch, even if the phone has one: vibration can hurt [37]. | Repetitive strain, sensory needs. | In Settings. Kept. |

## 10. Characters on stage

| Finding | Why it works | In Millis |
| --- | --- | --- |
| Fixed places for people on a stage, with heads near a third of the frame [32]. | Your eye knows where to go. | One place for the speaker on every card: head on the upper third, words below the chin. |
| A few poses and many faces. Big changes of pose read as a dance, not as acting [32b]. | Small changes are believed. | Six faces, one pose, a slight turn. Kept. |
| Light joins a figure to its background [32b]. | Without it, a sticker. | The rim light takes the chapter's colour, and the same light stands behind the head. |

## 11. Saying how hard it is

| Finding | Why it works | In Millis |
| --- | --- | --- |
| Challenge that comes from missing information is unfair; what looks the same must act the same [44]. | You cannot learn from a surprise. | No decoy may look like a target in the background. |
| Make the measures known and do not hide help [45]. | People plan around what they can see. | The map says how long you have to react in each chapter. The easier level after a checkpoint is called what it is. |
| Marking hard levels explains why one suddenly feels hard [46]. | Otherwise people blame themselves. | Chapters state their pace. Finales are marked. |

## 12. Variety across fifty games

| Finding | Why it works | In Millis |
| --- | --- | --- |
| WarioWare changes the game instead of making one game more complex. Each has its own look, rule, view and sound [47]. | Novelty does the work of difficulty. | Two games may share a skill but never the same thing to do with the same thing to see. |
| One clear goal and usually one action wins [47]. | Nothing to read while the clock runs. | Kept. |

## 13. Shop and notifications

| Finding | Why it works | In Millis |
| --- | --- | --- |
| Show full prices and explain without pressure [34]. | Trust. | Price per key beside the price of each pack, so "best value" can be checked. |
| A notification needs a reason that matters to this player; "come and play" is never one [41]. Ask only after a good moment [S5]. | Otherwise it is spam. | Millis has nothing of that kind to say, so it sends none and never asks. In-game notices keep the rules of `DECISIONS.md`. |

## What did not turn up

No measured data on how long a fail panel should wait, how many hits a sound survives, or how a map changes retention in a game of skill.
Those choices are judgement. No postmortem of a pure reaction game with numbers was found.

## Sources

Opened: 1 developer.apple.com/app-store/onboarding-for-games ·
2 android-developers.googleblog.com/2017/04/app-onboarding-for-kids-how-budge.html ·
3 gamedeveloper.com/design/rethinking-progression-in-mobile-puzzle-games ·
4 gamedeveloper.com/design/gummy-drop-rethinking-the-saga-map ·
5 feitizogames.itch.io/geodessey/devlog/56371/designing-a-level-select-interface ·
6 gamedeveloper.com/business/road-to-the-igf-team-alto-s-i-alto-s-odyssey-i- ·
7 dice.com/career-advice/altos-odyssey-winning-mobile-game ·
8 thenextweb.com/gaming/2018/03/05/how-altos-odyssey-transports-players-to-a-whole-new-world ·
9 80.lv/articles/analyzing-the-beauty-of-narrative-design-in-alto-s-adventure ·
11 gamedeveloper.com/design/alternatives-to-the-game-over-screen ·
12 dotgg.gg/the-one-more-try-effect-why-instant-restarts-make-browser-games-so-replayable ·
13 gamedeveloper.com/design/smart-casual-the-state-of-tile-puzzle-games-level-design-part-1 ·
14 gamecenter.nyu.edu/game-designers-in-detail-asher-vollmer ·
15 gamedeveloper.com/audio/how-to-make-a-casual-mobile-game---designing-sounds-and-music ·
16 supercell.com/en/news/sound-of-supercell ·
17 azurgames.com/blog/how-comprehensive-sound-design-in-hyper-casual-games-influences-metrics ·
18 gamedeveloper.com/audio/why-candy-crush-saga-is-so-engaging-an-audio-breakdown ·
19 gamedeveloper.com/design/perceiving-without-looking-designing-huds-for-peripheral-vision ·
20 bugnet.io/blog/how-to-design-a-readable-hud ·
21 pocketgamer.biz/the-magic-that-makes-mobile-ui-look-good-and-feel-great ·
22 gamedeveloper.com/audio/6-examples-of-ui-design-that-every-game-developer-should-study ·
23 mechanicsofmagic.com/the-library/graphic-design-for-game-designers ·
24 engadget.com/2012/09/21/terry-cavanagh-goes-inside-super-hexagon ·
25 gamedeveloper.com/design/terry-cavanagh-and-the-heart-of-i-super-hexagon-i- ·
27 gamedeveloper.com/design/-i-threes-i-co-creator-wohlwend-on-the-value-of-minimalist-game-design ·
28 pocketgamer.biz/fighting-the-monsters-the-making-of-threes ·
29 gamedeveloper.com/design/down-to-the-letter-the-importance-of-typography-in-video-games ·
30 geekvibesnation.com/when-a-pretty-game-font-makes-the-ui-harder-to-play ·
31 pcgamer.com/au/how-game-developers-pick-their-fonts ·
32 failbettergames.com/news/character-positioning-in-mask-of-the-rose ·
32b failbettergames.com/news/the-art-of-mask-of-the-rose-bring-the-characters-to-life ·
33 theringer.com/video-games/2024/4/3/24119719 (Monument Valley, ten years) ·
34 pocketgamer.biz/prevent-ui-ux-dark-patterns-f2p-mobile-games ·
35 lollypop.design/blog/2026/december/animation-timing-and-spacing-ui-design ·
36 gamedeveloper.com/audio/rethinking-the-audio-loop-in-games ·
36b developer.apple.com/design/human-interface-guidelines/playing-haptics ·
37 gameaccessibilityguidelines.com/include-toggle-slider-for-any-haptics ·
38 riotgames.com/en/artedu/visual-effects ·
39 gamedeveloper.com/design/vfx-as-game-design-tools-the-ludology-of-vfx-in-god-of-war-ragnarok-and-halo-infinite ·
40 gamedeveloper.com/design/color-in-games-an-in-depth-look-at-one-of-game-design-s-most-useful-tools ·
41 developers.facebook.com/documentation/games/retain/notifications/best-practices ·
42 pixune.com/blog/color-theory-in-game-art-basics-and-complementary ·
43 shockwave-sound.com/blog/?p=91 ·
44 gamedeveloper.com/design/doing-difficulty-right-keeping-players-informed ·
45 gamedeveloper.com/game-platforms/opinion-ten-tips-for-managing-difficulty-in-games ·
46 helpfulgames.com/about/news/difficult-levels-clearly-marked.html ·
47 gamedeveloper.com/design/one-hit-wonders

Google Play listings, opened (text, and pictures where marked *): 48 Candy Crush Saga · 49 Royal Match* · 50 Two Dots* · 51 Alto's Odyssey* ·
52 Monument Valley* · 53 Magic Tiles 3* · 54 Tiles Hop* · 55 Geometry Dash Lite · 56 Stack* · 57 Threes* · 58 Lumosity · 59 Sudoku.com ·
60 Sudoku by Brainium · 61 Cookie Jam. Coin Master and Beach Buggy were opened as counter-examples: both sell with urgency or spectacle.

Search extracts only: S1 an interview about Alto's Odyssey · S2 articles on digits in interfaces ·
S3 the League of Legends VFX style guide (nexus.leagueoflegends.com) · S4 Metacore on sound for mobile games · S5 Meta, OneSignal and Klaviyo on when to ask.

Opened, but without anything usable: 13, 14, 15, 21, 23 and a colour palette article (general advice only).
