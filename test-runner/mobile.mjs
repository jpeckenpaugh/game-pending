// Mobile touch smoke test: emulates a phone, drives the on-screen gamepad with
// real touch events, and verifies movement, jumping, firing, pause, and the
// randomized uncustomized run. Run with: npm run test:mobile (from test-runner).
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.env.GAME_ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../html');
const output = process.env.MOBILE_ARTIFACTS_DIR || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../test-artifacts/mobile');
const port = Number(process.env.MOBILE_PORT || 4174);
const errors = [];
let browser;
let server;

const result = { status: 'failed', viewport: { width: 390, height: 844 }, steps: [], errors };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const record = (step) => result.steps.push({ step, status: 'passed' });

try {
  await fs.mkdir(output, { recursive: true });
  server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
      assert(file.startsWith(path.resolve(root) + path.sep), 'Invalid static path');
      const data = await fs.readFile(file);
      const ext = path.extname(file);
      const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ico': 'image/x-icon', '.webp': 'image/webp' };
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
      res.end(data);
    } catch { res.writeHead(404); res.end('Not found'); }
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));

  browser = await chromium.launch({
    headless: true,
    args: ['--host-resolver-rules=MAP gp.livive.net 127.0.0.1'],
    ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
  });
  const context = await browser.newContext({
    viewport: result.viewport,
    screen: result.viewport,
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  const cdp = await context.newCDPSession(page);

  const api = () => page.evaluate(() => window.__GAME_TEST__());
  const button = async (id) => (await api()).gamepad.layout.find((item) => item.id === id);
  async function hold(id, ms) {
    const target = await button(id);
    assert(target, `Missing gamepad button ${id}`);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: target.x, y: target.y, id: 1, radiusX: 8, radiusY: 8, force: 1 }],
    });
    await page.waitForTimeout(ms);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  // Resolve the production hostname so the INDEX companion selects the real
  // Game Pending experience and the test covers its floating note + mascot.
  await page.goto(`http://gp.livive.net:${port}/?test=1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'title');
  const title = await api();
  assert(title.gamepad.enabled === true, 'Touch gamepad was not detected on a mobile device');
  assert(title.gamepad.visible === false, 'Gamepad should stay hidden on the title screen');
  await page.screenshot({ path: path.join(output, 'mobile-title.png') });
  record('mobile title loaded; gamepad hidden');

  // Tap the New Game title button (canvas coordinates from customize.js layout).
  await page.touchscreen.tap(195, 412);
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'playing');
  const started = await api();
  assert(started.gamepad.visible === true, 'Gamepad did not appear during gameplay');
  for (const id of ['left', 'right', 'jump', 'shoot', 'duck', 'dash', 'pause']) {
    assert(started.gamepad.buttons.includes(id), `Gamepad is missing the ${id} button`);
  }
  const canvasBox = await page.evaluate(() => {
    const rect = document.querySelector('canvas').getBoundingClientRect();
    return { height: rect.height, bottom: rect.bottom, innerHeight: window.innerHeight };
  });
  assert(Math.abs(canvasBox.height - canvasBox.innerHeight) <= 1, `Canvas does not match the visible viewport: ${JSON.stringify(canvasBox)}`);
  for (const control of started.gamepad.layout) {
    assert(control.y + control.r <= canvasBox.innerHeight, `${control.id} button falls below the viewport (${control.y + control.r} > ${canvasBox.innerHeight})`);
    assert(control.x - control.r >= 0 && control.x + control.r <= result.viewport.width, `${control.id} button falls outside the viewport horizontally`);
  }
  assert(started.uncustomized === true, 'Fresh run was unexpectedly treated as customized');
  assert(started.template && started.colorTheme && started.weaponType, 'Randomized run did not expose a template/theme/weapon');
  const loadout = started.startingPowerUps;
  assert(Object.values(loadout).every((tier) => tier >= 0 && tier <= 3), `Random starting power-ups out of range: ${JSON.stringify(loadout)}`);
  result.roll = { template: started.template, colorTheme: started.colorTheme, weaponType: started.weaponType, startingPowerUps: loadout };
  await page.screenshot({ path: path.join(output, 'mobile-gamepad.png') });
  record('new game starts with the virtual gamepad and a randomized loadout');

  const xStart = started.playerX;
  await hold('right', 550);
  await page.waitForTimeout(120);
  const afterRight = await api();
  assert(afterRight.playerX > xStart + 20, `Right button did not move the player (${xStart} -> ${afterRight.playerX})`);
  await hold('left', 350);
  await page.waitForTimeout(120);
  const afterLeft = await api();
  assert(afterLeft.playerX < afterRight.playerX, 'Left button did not move the player back');
  record('virtual left/right buttons move the player');

  const yBefore = (await api()).playerY;
  await hold('jump', 90);
  await page.waitForTimeout(140);
  const afterJump = await api();
  assert(afterJump.playerY < yBefore - 8, `Jump button did not lift the player (${yBefore} -> ${afterJump.playerY})`);
  await page.waitForTimeout(700);
  record('virtual jump button jumps');

  const ammoBefore = (await api()).ammo;
  await hold('shoot', 450);
  await page.waitForTimeout(150);
  const afterShoot = await api();
  assert(afterShoot.ammo < ammoBefore, `Shoot button did not fire (ammo ${ammoBefore} -> ${afterShoot.ammo})`);
  record('virtual shoot button fires and holding auto-fires');

  const beforeReroll = await api();
  await page.keyboard.press('r');
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'playing');
  const afterReroll = await api();
  const signature = (state) => JSON.stringify({ template: state.template, colorTheme: state.colorTheme, weaponType: state.weaponType, startingPowerUps: state.startingPowerUps });
  assert(signature(beforeReroll) !== signature(afterReroll), 'Restarting an uncustomized run did not roll a new loadout');
  result.reroll = { before: signature(beforeReroll), after: signature(afterReroll) };
  record('restarting an uncustomized run rolls a fresh theme and bonuses');

  const pause = await button('pause');
  await page.touchscreen.tap(pause.x, pause.y);
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'paused');
  await page.screenshot({ path: path.join(output, 'mobile-paused.png') });
  // Pause menu Continue sits at the same layout used by input.js.
  await page.touchscreen.tap(195, Math.max(190, result.viewport.height * 0.34) + 24);
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'playing');
  record('pause button and touch Continue work');

  // Touch-only Customize flow: open it from the title, change the theme, save,
  // then confirm the next run keeps the saved loadout instead of rerolling.
  await page.touchscreen.tap(pause.x, pause.y);
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'paused');
  await page.touchscreen.tap(195, Math.max(190, result.viewport.height * 0.34) + 186 + 24);
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'title');
  await page.touchscreen.tap(195, Math.max(282, result.viewport.height * 0.46 + 62) + 24);
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'customize');
  const themeBefore = (await api()).colorTheme;
  await page.touchscreen.tap(195, 168.8 + 34 + 17);
  await page.waitForTimeout(120);
  const themeAfter = (await api()).colorTheme;
  assert(themeAfter !== themeBefore, `Tapping the theme row did not cycle it (${themeBefore})`);
  await page.screenshot({ path: path.join(output, 'mobile-customize.png') });
  await page.touchscreen.tap(100, 726);
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'title');
  assert((await api()).uncustomized === false, 'Saving Customize did not mark the run as customized');
  await page.touchscreen.tap(195, 412);
  await page.waitForFunction(() => window.__GAME_TEST__?.().state === 'playing');
  const savedRun = await api();
  assert(savedRun.uncustomized === false, 'Customized run was treated as uncustomized');
  assert(savedRun.colorTheme === themeAfter, `Saved theme ${themeAfter} was not kept (${savedRun.colorTheme})`);
  record('touch Customize saves and keeps the chosen theme instead of rerolling');

  assert(errors.length === 0, `Browser errors: ${errors.join('; ')}`);
  result.status = 'passed';
} catch (error) {
  result.failure = error.stack || String(error);
  errors.push(String(error));
  try {
    await browser?.contexts()[0]?.pages()[0]?.screenshot({ path: path.join(output, 'mobile-failure.png'), fullPage: true });
  } catch {}
} finally {
  result.finishedAt = new Date().toISOString();
  result.errors = errors;
  await fs.writeFile(path.join(output, 'result.json'), JSON.stringify(result, null, 2));
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
}

console.log(JSON.stringify(result, null, 2));
if (result.status !== 'passed') process.exitCode = 1;
