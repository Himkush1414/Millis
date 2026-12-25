# Audio report

Written by `scripts/generate-audio.mjs` from the finished files. `node scripts/check-audio.mjs` fails the build when a limit is broken.
Loudness is ITU-R BS.1770 (LUFS), peaks are true peaks between the samples (dBTP). Nobody has judged these numbers by ear.

## Files

| Group | Files | MB | Loudness, LUFS | On a phone speaker, dB | True peak, dBTP | Heard for, s | Sharpness, dB |
|---|---|---|---|---|---|---|---|
| Music | 6 | 2.0 | -23.0 to -16.1 |  | -5.9 to -2.6 |  | -21.5 to -13.0 |
| Cues | 45 | 0.9 | -22.3 to -14.7 | -15.0 to -12.0 | -5.9 to -4.1 | 0.1 to 0.5 | -28.8 to -7.6 |
| Hits | 50 | 1.1 | -20.5 to -11.7 | -13.3 to -9.0 | -4.4 to -3.8 | 0.2 to 0.5 | -26.0 to -7.9 |
| Sounds of one rule | 17 | 0.4 | -20.6 to -14.6 | -15.8 to -12.0 | -4.5 to -3.9 | 0.1 to 1.1 | -28.5 to -7.6 |
| Misses | 5 | 0.1 | -15.0 to -13.3 | -13.2 to -11.0 | -3.1 to -3.1 | 0.4 to 0.5 | -29.8 to -20.9 |
| Streak scale | 8 | 0.1 | -22.6 to -22.0 | -14.0 to -14.0 | -8.0 to -7.9 | 0.2 to 0.3 | -25.5 to -11.1 |
| Interface | 10 | 0.1 | -30.0 to -16.4 | -21.5 to -12.0 | -8.7 to -1.5 | 0.0 to 0.3 | -29.6 to -6.2 |
| Voices | 8 | 0.1 | -27.8 to -22.1 | -19.0 to -19.0 | -8.7 to -1.5 | 0.1 to 0.2 | -26.6 to -13.7 |
| Moments | 19 | 0.9 | -19.9 to -10.3 | -14.3 to -10.0 | -4.4 to -1.3 | 0.3 to 4.5 | -25.9 to -13.3 |

Sharpness is the energy from 2.5 to 6 kHz, where ears tire first, against everything above 350 Hz. Lower is softer.

## Music

| Loop | Seconds | LUFS | dBTP |
|---|---|---|---|
| music_beast | 32.0 | -16.7 | -2.6 |
| music_calm | 32.0 | -16.2 | -2.9 |
| music_legendary | 32.0 | -16.1 | -3.0 |
| music_legendary_layer | 32.0 | -23.0 | -5.9 |
| music_menu | 32.0 | -16.2 | -3.0 |
| music_rising | 32.0 | -16.3 | -2.9 |

## Compressed files, before and after

Sounds over two seconds are AAC at 80 kbit/s, measured here after decoding. Before is the same sound uncompressed.

| File | KB before | KB after | LUFS before | LUFS after | dBTP before | dBTP after |
|---|---|---|---|---|---|---|
| beyond_human | 183 | 39 | -15.33 | -15.36 | -1.51 | -1.50 |
| milestone_major | 157 | 35 | -13.45 | -13.46 | -1.51 | -1.49 |
| music_beast | 1500 | 372 | -16.63 | -16.66 | -2.97 | -2.58 |
| music_calm | 1500 | 342 | -16.15 | -16.18 | -3.03 | -2.94 |
| music_legendary | 1500 | 321 | -16.05 | -16.07 | -3.09 | -3.05 |
| music_legendary_layer | 1500 | 321 | -23.00 | -23.04 | -5.85 | -5.94 |
| music_menu | 1500 | 317 | -16.15 | -16.16 | -3.08 | -2.99 |
| music_rising | 1500 | 352 | -16.26 | -16.28 | -2.96 | -2.95 |
| splash_logo | 96 | 21 | -14.26 | -14.32 | -1.51 | -1.49 |
| stinger_beyond | 143 | 30 | -12.56 | -12.57 | -1.50 | -1.41 |
| stinger_legendary | 131 | 30 | -10.26 | -10.27 | -1.51 | -1.32 |
| ultimate | 240 | 52 | -11.68 | -11.71 | -1.51 | -1.38 |

## The mix

Sixteen seconds of each game at the default volumes: its music, a cue every 900 ms, and a hit with the streak scale. Target: −18 LUFS, give or take 2.5, which is −16 with every slider at the top. Music alone is made at −16.

| Chapter | Mix, LUFS | Loudest game | Quietest game | Highest peak, dBTP | Cue above music, dB |
|---|---|---|---|---|---|
| warmup | -18.4 | first-spark (-17.6) | pulse-sync (-20.2) | -1.4 | 8.8 to 8.9 |
| rising | -18.6 | lane-dodge (-17.2) | word-clash (-19.3) | -1.2 | 7.7 to 10.7 |
| beast | -18.4 | ghost-tracking (-15.9) | number-rush (-20.0) | -0.4 | 10.1 to 10.6 |
| legendary | -17.9 | pattern-flash (-16.7) | echo-rhythm (-19.3) | -0.5 | 7.4 to 7.4 |
| beyond | -17.8 | hold-rings (-16.2) | beat-lanes (-19.3) | -0.5 | 5.3 to 7.4 |
