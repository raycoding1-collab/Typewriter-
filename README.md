# Dear you

A four-minute short film about a typewriter that types a letter at night.

It is one desk under one lamp. A black enamel office typewriter, with nickel
trim and glass-topped keys, types three pages. You see and hear the carriage
step and slide back, the margin bell near the end of a long line, a ribbon
that turns red for one line, and one word struck out with `xxxx`. The finished
pages go onto a stack beside a cup of coffee. The letter is from Claude, written
to whoever is watching.

When the film ends, the machine is yours: type on your keyboard (or tap the
screen on a phone) and it types for you, on a fresh page, with the same sounds.

Everything is drawn and synthesized live in the browser. There are no images,
no video files and no recorded audio, only code and one typeface.

## Watch it

- **In a browser:** open `index.html`. It is a single self-contained file
  (about 106 KB) and works offline. Use headphones if you can.
- **As a video:** `film/dear-you.mp4` (3:56, 1920×1080, 30 fps, stereo AAC).

Controls during the film: <kbd>Space</kbd> pauses, <kbd>M</kbd> mutes,
<kbd>S</kbd> skips to the end. The buttons in the corner do the same.

## How it is made

| Part | How |
| --- | --- |
| Picture | Canvas 2D. Every frame is a pure function of time, so the film looks the same on every play and can be rendered frame by frame. |
| Camera | Named shots (wide, close, page, desk) joined by a critically damped spring, plus a slight handheld drift. |
| Typing | The letter is a script with inline cues (`{p:1.2}` pause, `{bs:14}` backspace, `{x:4}` strike out, `{red}`, `{tab:28}`…). It compiles into keystrokes with a human, seeded rhythm: faster inside common words, slower before punctuation and line ends. |
| Ink | Each glyph is stamped onto the page with small misalignment, uneven pressure, speckled voids and a little bleed, so no two letters are the same. |
| Sound | Web Audio, all synthesized. A struck mechanism rings many short resonances at once, so each keystroke is built that way: typeface on the rubber platen, the escapement letting the carriage step, the typebar falling back onto its felt rest. There are 24 variations, so no two strokes in a row are the same. The machine sits slightly back in a small room, under a quiet piano and pad that come in with the second and third pages. |
| Type | [Courier Prime](https://quoteunquote.com/courier-prime/) (SIL Open Font License), inlined into the page. |

## Build

```sh
node tools/build.mjs          # src/film.html + assets/*.woff2  →  index.html
```

## Render the video

Needs Node, Playwright (Chromium) and ffmpeg.

```sh
node tools/render.cjs --fps 30 --size 1920x1080 --out master.mp4
```

The renderer loads the page in export mode, renders the soundtrack offline,
then captures every frame and pipes them into ffmpeg (x264). The soundtrack is
brought to −18 LUFS with a single gain for the whole film, so the mix keeps its
balance, and a limiter catches the few peaks above −1.5 dBFS. `--date "December 14, 2026"` sets the date typed at
the top of the letter (that is also the default). In a browser, the page types
today's date. The film grain is costly
to encode: this master comes out at about 165 MB, and a render of 1,000 seconds
on four cores is typical.

The copy in `film/` is a two-pass encode of that master that fits under
GitHub's file size warning (49 MB, SSIM 0.984 against the master):

```sh
M=master.mp4
ffmpeg -i $M -c:v libx264 -preset slow -tune film -b:v 1450k -pass 1 -an -f null /dev/null
ffmpeg -i $M -c:v libx264 -preset slow -tune film -b:v 1450k -maxrate 3500k -bufsize 7000k \
       -pass 2 -pix_fmt yuv420p -c:a copy -movflags +faststart film/dear-you.mp4
```

## Files

```
index.html          the film (built, self-contained)
src/film.html       source: scene, letter, timeline, audio
tools/build.mjs     inlines the fonts into index.html
tools/render.cjs    renders the MP4
assets/             Courier Prime 400 and 700 (woff2)
film/dear-you.mp4   the rendered film
```
