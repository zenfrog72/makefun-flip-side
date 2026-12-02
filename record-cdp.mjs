// Record the three FLIP SIDE video segments via CDP screencast (frame-accurate,
// no stop() hang): prompt card -> terminal card -> bot-played gameplay.
// Frames are written as JPEGs + an ffmpeg concat list with real durations,
// then encoded to seg-<name>.mp4 at 30 fps.
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const dir = '/home/hatch/workspace/makefun-agent-builds-a-game-20261201';
const errors = [];
const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--window-size=1280,720'],
  defaultViewport: { width: 1280, height: 720 },
});
const page = await browser.newPage();
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const client = await page.createCDPSession();

async function recordSegment(name, durationMs, during) {
  const frames = [];
  const onFrame = async ({ data, sessionId, metadata }) => {
    frames.push({ data, ts: metadata.timestamp });
    try { await client.send('Page.screencastFrameAck', { sessionId }); } catch (e) {}
  };
  client.on('Page.screencastFrame', onFrame);
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });
  const t0 = Date.now();
  if (during) await during();
  const elapsed = Date.now() - t0;
  if (elapsed < durationMs) await sleep(durationMs - elapsed);
  await client.send('Page.stopScreencast');
  client.off('Page.screencastFrame', onFrame);
  await sleep(250); // let in-flight frames land

  const fdir = dir + '/frames-' + name;
  fs.rmSync(fdir, { recursive: true, force: true });
  fs.mkdirSync(fdir, { recursive: true });
  const target = durationMs / 1000;
  let list = '';
  for (let i = 0; i < frames.length; i++) {
    const fname = 'f' + String(i).padStart(5, '0') + '.jpg';
    fs.writeFileSync(fdir + '/' + fname, Buffer.from(frames[i].data, 'base64'));
    let d;
    if (i + 1 < frames.length) d = frames[i + 1].ts - frames[i].ts;
    else d = Math.max(1 / 30, target - (frames[i].ts - frames[0].ts));
    d = Math.min(Math.max(d, 1 / 120), 0.6);
    list += `file '${fname}'\nduration ${d.toFixed(4)}\n`;
  }
  // concat demuxer needs the last file repeated to honour its duration
  if (frames.length) list += `file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'\n`;
  fs.writeFileSync(fdir + '/list.txt', list);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', fdir + '/list.txt',
    '-vf', 'fps=30,scale=1280:720,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
    dir + '/seg-' + name + '.mp4']);
  const span = frames.length > 1 ? (frames[frames.length - 1].ts - frames[0].ts).toFixed(2) : '0';
  console.log(`seg-${name}: ${frames.length} frames, span ${span}s`);
}

// --- segment 1: prompt typing (5.6 s) ---
await page.goto('file://' + dir + '/prompt-card.html', { waitUntil: 'load' });
await recordSegment('prompt', 5600, null);

// --- segment 2: terminal (5.2 s) ---
await page.goto('file://' + dir + '/terminal-card.html', { waitUntil: 'load' });
await recordSegment('terminal', 5200, null);

// --- segment 3: gameplay (16 s) ---
await page.goto('file://' + dir + '/flip-side.html', { waitUntil: 'load' });
await sleep(500);
await recordSegment('game', 16000, async () => {
  await sleep(700);                       // title beat
  await page.keyboard.press('Space');     // start
  await page.evaluate(() => {
    const S = window.FLIP;
    const FLIP_TIME = 0.40;
    function landingSafe() {
      const p = S.player;
      const other = p.surface === 'floor' ? 'ceil' : 'floor';
      for (const sp of S.spikes) {
        if (sp.surface !== other) continue;
        const xAtLand = sp.x - S.speed * FLIP_TIME;
        if (xAtLand + sp.w > p.x - 30 && xAtLand < p.x + p.w + 150) return false;
      }
      return true;
    }
    function tick() {
      if (S.mode === 'playing' && !S.player.flipping) {
        const p = S.player;
        let threat = Infinity;
        for (const sp of S.spikes) {
          if (sp.surface !== p.surface) continue;
          const d = sp.x - (p.x + p.w);
          if (d > -sp.w && d < threat) threat = d;
        }
        const react = S.speed * 0.60 + 30;
        if (threat < react) {
          if (landingSafe() || threat < S.speed * 0.28) S.flip();
        } else if (threat > S.speed * 1.15) {
          for (const st of S.starItems) {
            if (st.surface === p.surface || st.taken) continue;
            const d = st.x - (p.x + p.w);
            if (d > S.speed * 0.25 && d < S.speed * 1.25 && landingSafe()) { S.flip(); break; }
          }
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
});
const endState = await page.evaluate(() => ({
  mode: window.FLIP.mode, score: Math.floor(window.FLIP.score),
  hearts: window.FLIP.hearts, stars: window.FLIP.stars, streak: window.FLIP.streak,
}));
console.log('game end state:', JSON.stringify(endState));
console.log('ERRORS:', errors.length ? JSON.stringify(errors) : 'none');
await browser.close();
console.log('done');
