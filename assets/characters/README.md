# Character art (optional)

Put drawn art here to replace the built-in characters. No code changes are needed.

```
assets/characters/<id>/<expression>.png     a still picture (or .webp)
assets/characters/<id>/<expression>.json    a Lottie animation
```

- `id` is one of `milli`, `ohm`, `surge`, `zenith`.
- `expression` is one of `idle`, `cheer`, `wow`, `hype`, `sad`, `determined`.
- If an expression is missing, the character's `idle` file is used. With no file at all, the built-in drawing is used.
- If both a picture and an animation exist, phones play the animation and the web build shows the picture.
- With Reduce motion on, animations stay on their first frame.
- Pictures: square, transparent background, at least 512 × 512. Keep the character centred, with its feet about 7% above the bottom edge, where the floor shadow is drawn.
- Lottie: square canvas, no embedded fonts, under 200 KB. It loops, so the last frame should match the first.
- Rive files (`.riv`) are not loaded: Rive does not run in Expo Go. Export to Lottie instead.
- After adding files, restart the dev server with `npx expo start -c`.
