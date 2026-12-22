# Character art (optional)

Put drawn art here to replace the built-in vector characters. No code changes are needed.

```
assets/characters/<id>/<expression>.png    (or .webp)
```

- `id` is one of `milli`, `ohm`, `surge`, `zenith`.
- `expression` is one of `idle`, `cheer`, `wow`, `hype`, `sad`, `determined`.
- If an expression is missing, the character's `idle` image is used. If there's no image at all, the vector art is used.
- Use square images with a transparent background, at least 512×512. Keep the character centred, with its feet about 8% above the bottom edge: the floor shadow is drawn there.
- After adding files, restart the dev server (`npx expo start -c`).
