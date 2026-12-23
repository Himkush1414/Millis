# Audio report

Written by `scripts/generate-audio.mjs` from the finished files. `node scripts/check-audio.mjs` fails the build when a limit is broken.
Loudness is ITU-R BS.1770 (LUFS), peaks are true peaks between the samples (dBTP). Nobody has judged these numbers by ear.

## Files

| Group | Files | MB | Loudness, LUFS | On a phone speaker, dB | True peak, dBTP | Heard for, s | Sharpness, dB |
|---|---|---|---|---|---|---|---|
| Music | 6 | 8.8 | -23.0 to -16.1 |  | -5.9 to -3.0 |  | -21.4 to -12.8 |
| Cues | 45 | 0.9 | -22.3 to -14.7 | -15.0 to -12.0 | -5.9 to -4.1 | 0.1 to 0.5 | -28.8 to -6.2 |
| Hits | 50 | 1.1 | -20.5 to -11.7 | -13.3 to -9.0 | -4.4 to -3.8 | 0.2 to 0.5 | -26.0 to -7.1 |
| Sounds of one rule | 17 | 0.4 | -20.6 to -14.6 | -15.8 to -12.0 | -4.5 to -3.9 | 0.1 to 1.1 | -28.5 to -7.6 |
| Misses | 5 | 0.1 | -15.0 to -13.3 | -13.2 to -11.0 | -3.1 to -3.1 | 0.4 to 0.5 | -29.8 to -20.9 |
| Streak scale | 8 | 0.1 | -22.6 to -22.0 | -14.0 to -14.0 | -8.0 to -7.9 | 0.2 to 0.3 | -25.5 to -11.1 |
| Interface | 10 | 0.1 | -30.0 to -16.4 | -21.5 to -12.0 | -8.7 to -1.5 | 0.0 to 0.3 | -29.6 to -6.2 |
| Voices | 8 | 0.1 | -27.8 to -22.1 | -19.0 to -19.0 | -8.7 to -1.5 | 0.1 to 0.2 | -26.6 to -13.7 |
| Moments | 19 | 1.6 | -19.9 to -10.3 | -14.3 to -10.0 | -4.4 to -1.5 | 0.3 to 4.5 | -25.9 to -13.3 |

Sharpness is the energy from 2.5 to 6 kHz, where ears tire first, against everything above 350 Hz. Lower is softer.

## Music

| Loop | Seconds | LUFS | dBTP |
|---|---|---|---|
| music_beast | 32.0 | -16.6 | -3.0 |
| music_calm | 32.0 | -16.2 | -3.0 |
| music_legendary | 32.0 | -16.1 | -3.1 |
| music_legendary_layer | 32.0 | -23.0 | -5.9 |
| music_menu | 32.0 | -16.2 | -3.1 |
| music_rising | 32.0 | -16.3 | -3.0 |

## The mix

Sixteen seconds of each game at the default volumes: its music, a cue every 900 ms, and a hit with the streak scale. Target: −18 LUFS, give or take 2.5, which is −16 with every slider at the top. Music alone is made at −16.

| Chapter | Mix, LUFS | Loudest game | Quietest game | Highest peak, dBTP | Cue above music, dB |
|---|---|---|---|---|---|
| warmup | -18.4 | first-spark (-17.5) | pulse-sync (-20.2) | -1.4 | 8.8 to 8.9 |
| rising | -18.6 | lane-dodge (-17.2) | word-clash (-19.3) | -1.2 | 7.7 to 10.7 |
| beast | -18.4 | ghost-tracking (-15.9) | number-rush (-20.0) | -0.3 | 10.1 to 10.5 |
| legendary | -18.0 | pattern-flash (-16.7) | echo-rhythm (-19.3) | -0.5 | 7.4 to 7.4 |
| beyond | -17.7 | hold-rings (-16.2) | beat-lanes (-19.3) | -0.4 | 5.2 to 7.4 |
