# Your own character art (optional)

The cast is painted by code (`scripts/characters`) and baked into `assets/cast`. To replace a character, put your own files here. No code changes are needed.

```
assets/characters/<id>/<expression>.png     a still picture (or .webp)
assets/characters/<id>/<expression>.json    a Lottie animation
```

- `id` is one of `milli`, `ohm`, `surge`, `zenith`.
- `expression` is one of `idle`, `cheer`, `wow`, `hype`, `sad`, `determined`.
- If an expression is missing, the character's `idle` file is used. With no file at all, the built-in portrait is used.
- If both a picture and an animation exist, phones play the animation and the web build shows the picture.
- With Reduce motion on, animations stay on their first frame.
- **Framing**: square, transparent, at least 900 × 900. A head-and-shoulders portrait: chin at about 67% of the height, shoulders fading out before the bottom edge. Speech covers the lowest eighth.
- **Lottie**: square canvas, no embedded fonts, under 200 KB. It loops, so the last frame should match the first.
- **Rive** (`.riv`) is not loaded: Rive does not run in Expo Go. Export to Lottie instead.
- Small round portraits (level map, cast list) always use `assets/cast/<id>/portrait.webp`.
- After adding files, stop the dev server and start it again.
