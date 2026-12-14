# Dear you

A four-minute short film about a typewriter that types a letter at night.

It is one desk under one lamp. A teal typewriter types three pages, with a
carriage that slides, a bell at the end of each line, a ribbon that turns red
for one line, and one word struck out with `xxxx`. The finished pages go onto a
stack beside a cup of tea. The letter is from Claude, written to whoever is
watching.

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
| Sound | Web Audio: key clacks, the space bar, the bell, the return lever, the carriage, paper and room tone, all synthesized. A quiet piano and pad come in with the second and third pages. |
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
then captures every frame and pipes them into ffmpeg (x264, loudness
normalized to −17 LUFS). `--date "December 14, 2026"` sets the date typed at
the top of the letter. By default it is today's date. The film grain is costly
to encode: this master comes out at about 170 MB, and a render of 1,000 seconds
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
