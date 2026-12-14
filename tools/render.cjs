// Renders index.html to an MP4: every frame is drawn by the page's own renderer at a fixed
// time step, and the soundtrack is rendered offline by the same Web Audio graph the page plays live.
//
//   node tools/build.mjs && node tools/render.cjs [--fps 30] [--size 1920x1080] [--out film/dear-you.mp4] [--date 'December 14, 2026']
//
// Needs Playwright (Chromium) and ffmpeg on the PATH.
const { chromium } = require('playwright');
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; };
const root = path.join(__dirname, '..');
const fps = +arg('fps', 30);
const [W, H] = arg('size', '1920x1080').split('x').map(Number);
const out = path.resolve(root, arg('out', 'film/dear-you.mp4'));
const date = arg('date', 'December 14, 2026');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('page error:', e.message); process.exit(1); });
  await page.addInitScript(d => { window.__EXPORT = { date: d }; }, date);
  await page.goto('file://' + path.join(root, 'index.html'));
  await page.waitForFunction(() => window.__film && window.__film.ok, null, { timeout: 30000 });
  const T = await page.evaluate(([w, h]) => { window.__film.size(w, h); return window.__film.T; }, [W, H]);
  const frames = Math.round(T * fps);
  console.log(`film length ${T.toFixed(2)} s, ${frames} frames at ${fps} fps, ${W}x${H}`);

  // soundtrack
  const wav = path.join(os.tmpdir(), `dear-you-${process.pid}.wav`);
  let t0 = Date.now();
  const chunks = await page.evaluate(() => window.__film.audio());
  const parts = [];
  for (let i = 0; i < chunks; i++) parts.push(Buffer.from(await page.evaluate(i => window.__film.chunk(i), i), 'base64'));
  fs.writeFileSync(wav, Buffer.concat(parts));
  console.log(`soundtrack rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s (peak ${(await page.evaluate(() => window.__film.peak)).toFixed(3)})`);
  // One gain for the whole film, so the mix keeps its balance: measure, raise to -18 LUFS, and let a
  // limiter catch the few peaks (the carriage stops) that would pass -1.5 dBFS.
  const meter = spawnSync('ffmpeg', ['-hide_banner', '-i', wav, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const inI = +JSON.parse(meter.slice(meter.lastIndexOf('{'), meter.lastIndexOf('}') + 1)).input_i;
  const gain = -18 - inI;
  console.log(`soundtrack measures ${inI.toFixed(1)} LUFS; gain ${gain.toFixed(1)} dB`);

  // picture
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-i', wav,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-tune', 'film', '-pix_fmt', 'yuv420p',
    '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.84:attack=2:release=80:level=0`, '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exited ' + c))));
  t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    const url = await page.evaluate(t => window.__film.shot(t), i / fps);
    if (!ff.stdin.write(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % (fps * 10) === 0) {
      const el = (Date.now() - t0) / 1000, eta = i ? el / i * (frames - i) : 0;
      console.log(`frame ${i}/${frames}  ${el.toFixed(0)} s elapsed, about ${eta.toFixed(0)} s left`);
    }
  }
  ff.stdin.end();
  await done;
  fs.unlinkSync(wav);
  await browser.close();
  console.log('wrote', path.relative(root, out), (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
})().catch(e => { console.error(e); process.exit(1); });
