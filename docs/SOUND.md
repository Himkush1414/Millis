# Sound

The plan the generator follows. Everything is made in code by `scripts/generate-audio.mjs`: no samples, no third-party audio.
Measurements of the finished files: `docs/AUDIO-REPORT.md`. Nobody has judged the result by ear yet; see the end.

## What it should feel like

Calm, precise and close, like a good instrument and not like a toy. A hit is a contact, then a note, then nothing.

## Rules

| Rule | Value | Checked by `check-audio.mjs` |
|---|---|---|
| Key | A minor. Effects use A C D E G, so every hit fits every chord | by construction |
| Tempo | 120, sixteen bars, 32.0 s for every loop, so any track can fade into any other | loop length |
| Loudness of music | −16 LUFS for each loop, −23 for the layer | within 0.7 |
| Loudness of the mix | −18 LUFS at default volumes, −16 with every slider at the top | within 2.5, all 50 games |
| Peaks | under −1 dBTP in a file, under 0 in the mix | yes |
| Cue over music | at least 5 dB on a phone speaker | yes |
| Sharpness | 2.5 to 6 kHz at least 7 dB under the rest | yes |
| Tails | hits, cues, misses and buttons are gone in 0.55 s | yes |
| Start | a cue or hit reaches the ear within 20 ms | yes |
| Two games | never sound alike (fingerprint under 0.85) | yes |
| Repeats | a hit has three shades of pitch (within 16 cents) and force. The same one never comes twice in a row | unit test |
| Rest | drums and bass leave for two bars in the middle of each loop, menu apart. After two passes (64 s) the music sinks to 45% until the next level or screen | unit test for the sinking |
| Glides | at most a third. No whistles, springs or beeps | by hand |

## Layers of a hit

1. **Contact:** 6 ms of filtered noise near 1.7 kHz. The finger.
2. **Body:** the game's own material and motif, mostly between A3 and A5.
3. **Knock:** a short low A, with a few overtones added so that a phone speaker can suggest it.
4. **One step of a scale** underneath. It climbs as the level fills up, and the last hit lands on the top.

That is all. A blazing hit makes the scale step louder; it no longer adds a sound.

## Palette per chapter

| Chapter | Materials | Room | Music |
|---|---|---|---|
| Menu | felt piano, held chords | large, dark | the theme, slowly |
| Warm-up | felt, wood, water | close and warm | plucked bass, soft kick, brushes |
| Rising | keys, strings, latches | small and bright | a steady pulse whose filter opens and closes |
| Beast | steel, skin, current | dry and near | half-time drums, a low figure with one wrong note |
| Legendary | bowls, glass, stone | a hall | voices, slow drums, the theme on horns |
| Beyond | pure tones, pulses, space | wide | the same, with a glass layer on top |

The theme is four notes that climb and hang. The menu, Warm-up and Rising share it, and the summit answers it.

**A miss belongs to the chapter, not to the game.** It is the one sound a player has to know at once, so there are five: contact, then two
notes stepping down.

## How it is made

Drawn at 48 kHz, so FM and saturation stay clean, and stored at 24 kHz through a steep filter. The parts: band-limited oscillators, two-operator
FM, modal synthesis (struck objects built from their real modes, each with a detuned twin so that it moves), plucked strings, pink noise, shelves,
and a room of eight delay lines that feed each other. Mastering takes off rumble, rounds the top, sets loudness and limits true peaks.
Sounds over two seconds are then stored as AAC (`scripts/audio/aac.mjs`, needs ffmpeg), the rest as WAV. Why: `docs/DECISIONS.md` §31.

## Hear it

In a development build: long-press the wordmark on the menu and open the audition screen. Every sound, each game's round at real volumes, every loop, every haptic.

## Not known yet

Whether it is pleasing, whether the vibration fits it, and how your phone's speaker treats it. Numbers can rule out harsh, quiet and uneven.
They cannot say beautiful.
