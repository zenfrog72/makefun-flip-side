// Headless playtest for flip-side.html using puppeteer.
// Bot: flips away from spikes on its surface, flips toward stars when safe.
import puppeteer from 'puppeteer';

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

await page.goto('file://' + dir + '/flip-side.html', { waitUntil: 'load' });
await new Promise(r => setTimeout(r, 800));
const title = await page.evaluate(() => ({ mode: window.FLIP.mode, hasCanvas: !!document.querySelector('canvas') }));
console.log('TITLE:', JSON.stringify(title));
await page.screenshot({ path: dir + '/qa-title.png' });

await page.keyboard.press('Space');
await new Promise(r => setTimeout(r, 300));

// Install the bot (shared logic with the recording script).
await page.evaluate(() => {
  const S = window.FLIP;
  const FLIP_TIME = 0.40;
  function landingSafe() {
    const p = S.player;
    const other = p.surface === 'floor' ? 'ceil' : 'floor';
    for (const sp of S.spikes) {
      if (sp.surface !== other) continue;
      const xAtLand = sp.x - S.speed * FLIP_TIME;      // where the spike will be when we land
      if (xAtLand + sp.w > p.x - 30 && xAtLand < p.x + p.w + 150) return false;
    }
    return true;
  }
  function tick() {
    if (S.mode === 'playing' && !S.player.flipping) {
      const p = S.player;
      // nearest spike ahead on our surface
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
        // star seeking: flip toward stars on the other surface when safe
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

let over = false;
for (let i = 0; i < 7; i++) {
  await new Promise(r => setTimeout(r, 2000));
  const s = await page.evaluate(() => ({
    mode: window.FLIP.mode, score: Math.floor(window.FLIP.score), hearts: window.FLIP.hearts,
    stars: window.FLIP.stars, streak: window.FLIP.streak, speed: Math.round(window.FLIP.speed),
    surface: window.FLIP.player.surface, spikes: window.FLIP.spikes.length,
  }));
  console.log(`T+${(i + 1) * 2}s:`, JSON.stringify(s));
  if (i === 2) await page.screenshot({ path: dir + '/qa-play.png' });
  if (s.mode === 'over') { over = true; break; }
}
// Force game-over if the bot survived: one heart left + a spike under the robot.
if (!over) {
  await page.evaluate(() => {
    const S = window.FLIP;
    S.hearts = 1; S.player.invincible = 0; S.player.flipping = false;
    S.spikes.push({ x: S.player.x + 6, surface: S.player.surface, w: 36, n: 1 });
  });
  await new Promise(r => setTimeout(r, 700));
}
const afterOver = await page.evaluate(() => ({ mode: window.FLIP.mode, score: Math.floor(window.FLIP.score), best: window.FLIP.best, stars: window.FLIP.stars }));
console.log('AFTER OVER:', JSON.stringify(afterOver));
await page.screenshot({ path: dir + '/qa-over.png' });

await page.keyboard.press('r');
await new Promise(r => setTimeout(r, 600));
const afterRestart = await page.evaluate(() => ({ mode: window.FLIP.mode, score: Math.floor(window.FLIP.score), hearts: window.FLIP.hearts }));
console.log('AFTER RESTART:', JSON.stringify(afterRestart));

console.log('ERRORS:', errors.length ? JSON.stringify(errors) : 'none');
await browser.close();
