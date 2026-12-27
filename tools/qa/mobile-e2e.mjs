/**
 * Mobile QA harness — Playwright (412×915, isMobile + hasTouch).
 * Walks every screen / main flow, plays a full Quick match with the real board, checks
 * layout overflow + tap targets, and writes qa-reports/mobile-e2e.{json,md}.
 *
 * Usage: node tools/qa/mobile-e2e.mjs   (needs `npm run dev` on :3000)
 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.QA_URL || 'http://localhost:3000';
const SHOTS = 'qa-reports/screens';
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
const pageErrors = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 300) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
async function step(name, fn) {
  try { await fn(); } catch (e) { check(name, false, e.message?.slice(0, 200)); }
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') pageErrors.push('console: ' + m.text().slice(0, 200)); });

const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const smallTargets = () => page.evaluate(() => {
  const els = [...document.querySelectorAll('button, a, [role="button"], input, select')];
  const bad = [];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none') continue;
    if (r.width < 44 || r.height < 44) bad.push((el.id || el.className || el.tagName).toString().slice(0, 40) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return bad;
});

async function shot(name) { await page.screenshot({ path: `${SHOTS}/${name}.png` }); }
async function dismissLevelUp() {
  if (await page.locator('#levelup-celebration-modal.open').count()) {
    await page.locator('#btn-levelup-continue').click().catch(() => {});
    await page.waitForTimeout(400);
  }
}

// ---------- 1. Main menu ----------
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#screen-main-menu', { timeout: 20000 });
await page.waitForTimeout(1200);
check('menu loads', true);
check('menu has 5 mode options', (await page.locator('.realms-mode-option').count()) === 5, String(await page.locator('.realms-mode-option').count()));
check('menu play button visible', await page.locator('#btn-play').isVisible());
check('menu no horizontal overflow', (await overflow()) <= 1, String(await overflow()));
let small = await smallTargets();
check('menu tap targets ≥44px', small.length === 0, small.slice(0, 4).join(' | '));
await shot('01-main-menu');

await step('menu guardian carousel', async () => {
  const before = await page.locator('#menu-guardian-name').innerText();
  await page.locator('#btn-guardian-next').click(); await page.waitForTimeout(300);
  const after = await page.locator('#menu-guardian-name').innerText();
  check('guardian carousel changes guardian', before !== after, `${before} → ${after}`);
  await page.locator('#btn-guardian-prev').click(); await page.waitForTimeout(200);
});
await step('menu help modal', async () => {
  await page.locator('#btn-menu-help').click(); await page.waitForTimeout(300);
  check('help modal opens', (await page.locator('#menu-help-modal.open').count()) > 0);
  await page.locator('#btn-close-menu-help').click(); await page.waitForTimeout(200);
  check('help modal closes', (await page.locator('#menu-help-modal.open').count()) === 0);
});
await step('settings screen', async () => {
  await page.locator('#btn-quick-settings').click(); await page.waitForTimeout(500);
  check('settings screen visible', await page.locator('#screen-settings').isVisible());
  check('settings has toggles', (await page.locator('#toggle-music, #toggle-sfx, #toggle-haptic').count()) >= 3);
  await page.locator('#btn-settings-back').click(); await page.waitForTimeout(400);
  check('settings back to menu', await page.locator('#screen-main-menu').isVisible());
});
await step('profile screen', async () => {
  await page.locator('#user-badge').click(); await page.waitForTimeout(600);
  check('profile screen visible', await page.locator('#screen-profile').isVisible());
  check('profile xp section', (await page.locator('#profile-xp-section').count()) > 0);
  check('profile daily missions', (await page.locator('#profile-daily-missions').count()) > 0);
  await page.locator('[data-profile-tab="BADGES"]').click(); await page.waitForTimeout(300);
  check('profile achievements grid', (await page.locator('#achievements-grid').count()) > 0);
  await shot('02-profile');
  await page.locator('[data-profile-tab="OVERVIEW"]').click(); await page.waitForTimeout(300);
});
await step('collection screen', async () => {
  const colBtn = page.locator('#btn-profile-collection');
  if (await colBtn.count()) {
    await colBtn.click(); await page.waitForTimeout(600);
    check('collection screen visible', await page.locator('#screen-collection').isVisible());
    await shot('03-collection');
    await page.locator('#btn-collection-back').click(); await page.waitForTimeout(400);
  } else { check('collection button exists', false); }
  await page.locator('#btn-profile-back').click(); await page.waitForTimeout(400);
  check('profile back to menu', await page.locator('#screen-main-menu').isVisible());
});
await step('mode select', async () => {
  await page.locator('#btn-modes-quick').click(); await page.waitForTimeout(500);
  check('mode select visible', await page.locator('#screen-mode-select').isVisible());
  check('mode select has 5 cards', (await page.locator('[id^="mode-card-"]').count()) === 5, String(await page.locator('[id^="mode-card-"]').count()));
  await page.locator('#btn-mode-back').click(); await page.waitForTimeout(400);
});

// ---------- 2. Player setup + full Quick game ----------
await step('setup screen + guardian picker', async () => {
  await page.locator('.realms-mode-option[data-mode-id="Quick"]').click(); await page.waitForTimeout(200);
  await page.locator('#btn-play').click(); await page.waitForTimeout(600);
  check('player setup visible', await page.locator('#screen-player-setup').isVisible());
  await page.locator('.count-tab-btn[data-count="2"]').click(); await page.waitForTimeout(300);
  check('setup 2 seat cards', (await page.locator('.slot-card').count()) === 2, String(await page.locator('.slot-card').count()));
  await page.locator('.slot-creature-hero-box').first().click(); await page.waitForTimeout(300);
  check('guardian picker opens', await page.locator('#guardian-choice-modal').isVisible());
  await page.locator('.guardian-choice-option').nth(1).click(); await page.waitForTimeout(300);
  check('guardian picker closes', !(await page.locator('#guardian-choice-modal').isVisible()));
});

await step('start Quick game', async () => {
  await page.locator('#btn-start-game').click();
  await page.waitForSelector('#game-board-container', { timeout: 15000 });
  await page.waitForTimeout(1500);
  check('game screen visible', await page.locator('#screen-game').isVisible());
  check('game canvas exists', (await page.locator('#game-board-container canvas').count()) > 0);
  check('game roll button exists', (await page.locator('#btn-roll-dice-tray').count()) > 0);
  await page.evaluate(() => { try { window.__LUDO_DEBUG__.engine.setSpeedMultiplier(2); } catch {} });
  check('game no horizontal overflow', (await overflow()) <= 1, String(await overflow()));
  await shot('04-game-quick');
});

async function playUntilResults(budgetMs = 240000) {
  const t0 = Date.now();
  let rolls = 0, moves = 0, guard = 0;
  while (Date.now() - t0 < budgetMs) {
    if (await page.locator('#screen-results').count()) return { done: true, rolls, moves, ms: Date.now() - t0 };
    guard++;
    if (guard % 200 === 0) console.log('  … playing', rolls, 'rolls', moves, 'moves');
    const winModal = page.locator('#winner-modal.open');
    if (await winModal.count()) {
      const cont = page.locator('#btn-winner-continue');
      if (await cont.isVisible().catch(() => false)) await cont.click().catch(() => {});
      else {
        const res = page.locator('#btn-winner-results');
        if (await res.isVisible().catch(() => false)) await res.click().catch(() => {});
      }
      await page.waitForTimeout(400); continue;
    }
    const picker = page.locator('#piece-picker-backdrop');
    if (await picker.isVisible().catch(() => false)) {
      const opt = page.locator('.piece-picker-item').first();
      if (await opt.count()) await opt.click().catch(() => {});
      await page.waitForTimeout(150); continue;
    }
    const st = await page.evaluate(() => {
      const d = window.__LUDO_DEBUG__;
      if (!d) return null;
      const s = d.engine.getState();
      const scene = d.getScene();
      const active = d.engine.getActivePlayer();
      const out = { phase: s.phase, valid: s.validPieceIds || [], human: active?.type === 'HUMAN', blocked: d.engine.isInputBlocked(), coords: [] };
      if (scene && out.valid.length) {
        const cam = scene.cameras.main; const rect = scene.game.canvas.getBoundingClientRect(); const k = rect.width / scene.scale.width;
        for (const id of out.valid) {
          const v = scene.pieceVisuals.get(id); if (!v) continue;
          out.coords.push({ x: rect.left + (v.container.x - cam.worldView.x) * cam.zoom * k, y: rect.top + (v.container.y - cam.worldView.y) * cam.zoom * k });
        }
      }
      return out;
    });
    if (!st) { await page.waitForTimeout(200); continue; }
    if (st.blocked) {
      const skip = page.locator('#btn-skip-fatality');
      if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => {});
      await page.waitForTimeout(200); continue;
    }
    if (st.human && st.valid.length && st.coords.length) { await page.mouse.click(st.coords[0].x, st.coords[0].y); moves++; await page.waitForTimeout(120); continue; }
    const roll = page.locator('#btn-roll-dice-tray');
    if (st.human && await roll.isEnabled().catch(() => false)) { await page.evaluate(() => document.querySelector('#btn-roll-dice-tray')?.click()); rolls++; await page.waitForTimeout(120); continue; }
    const pass = page.locator('#btn-power-pass');
    if (await pass.isVisible().catch(() => false)) { await pass.click().catch(() => {}); continue; }
    await page.waitForTimeout(200);
  }
  return { done: false, rolls, moves, ms: Date.now() - t0 };
}

await step('play full Quick match on mobile', async () => {
  const r = await playUntilResults(260000);
  check('Quick match reaches Results', r.done, `rolls=${r.rolls} moves=${r.moves} in ${Math.round(r.ms / 1000)}s`);
  if (r.done) {
    await page.waitForTimeout(500);
    check('results screen visible', await page.locator('#screen-results').isVisible());
    check('results xp bar present', (await page.locator('#results-xp-fill').count()) > 0);
    await shot('05-results-quick');
    await dismissLevelUp();
    await page.locator('#btn-results-menu').click(); await page.waitForTimeout(700);
  }
});

// ---------- 3. Power mode HUD ----------
await step('Power mode dock + overcharge', async () => {
  await page.waitForSelector('#screen-main-menu', { timeout: 10000 });
  await page.locator('.realms-mode-option[data-mode-id="Power"]').click(); await page.waitForTimeout(200);
  await page.locator('#btn-play').click(); await page.waitForTimeout(600);
  await page.locator('#btn-start-game').click();
  await page.waitForSelector('#game-board-container', { timeout: 15000 });
  await page.waitForTimeout(1200);
  check('Power dock visible', await page.locator('#power-dock').isVisible());
  check('Power overcharge meter present', (await page.locator('#power-surge').count()) > 0);
  await shot('06-power-mode');
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#screen-main-menu', { timeout: 15000 });
  await page.waitForTimeout(800);
});

// ---------- 4. Tournament bracket ----------
await step('Tournament bracket flow', async () => {
  await page.locator('#btn-modes-quick').click(); await page.waitForTimeout(500);
  await page.locator('#mode-card-tournament').click(); await page.waitForTimeout(200);
  await page.locator('#btn-continue-mode').click(); await page.waitForTimeout(300);
  check('tournament format modal opens', await page.locator('#tourney-format-modal').isVisible());
  await page.locator('[data-tourney-format="BOTS"]').click(); await page.waitForTimeout(700);
  check('bracket setup note shown', (await page.locator('.setup-tourney-bracket-note').count()) > 0);
  check('bracket setup shows only the human seat', (await page.locator('.slot-card').count()) === 1, String(await page.locator('.slot-card').count()));
  await shot('07-tournament-setup');
  await page.locator('#btn-start-game').click();
  await page.waitForSelector('#game-board-container', { timeout: 15000 });
  await page.waitForTimeout(1500);
  const players = await page.evaluate(() => window.__LUDO_DEBUG__.engine.getState().players.length);
  check('tournament duel has 2 players', players === 2, String(players));
  await page.evaluate(() => window.__LUDO_DEBUG__.engine.debugForceWin());
  await page.waitForSelector('#screen-results', { timeout: 25000 });
  check('tournament QF results reachable', true);
  await page.waitForTimeout(500);
  await dismissLevelUp();
  const adv = await page.locator('#btn-tourney-advance').count();
  check('tournament advance button present', adv > 0);
  await shot('08-tournament-results');
  if (adv) {
    await page.locator('#btn-tourney-advance').click(); await page.waitForTimeout(4500);
    const sf = await page.evaluate(() => window.__LUDO_DEBUG__?.engine?.getState()?.players?.map((p) => `${p.name}|${p.pieceStyle}`) || []);
    check('tournament semifinal starts (2 players)', sf.length === 2, sf.join(', '));
  }
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#screen-main-menu', { timeout: 15000 });
});

check('no page/console errors during mobile run', pageErrors.length === 0, pageErrors.slice(0, 5).join(' | '));

// ---------- 5. 360×640 small phone overflow ----------
await step('small phone 360×640', async () => {
  const c2 = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p2 = await c2.newPage();
  await p2.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await p2.waitForSelector('#screen-main-menu', { timeout: 15000 });
  await p2.waitForTimeout(800);
  const ov = await p2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('360px menu no horizontal overflow', ov <= 1, String(ov));
  await p2.locator('#btn-play').click(); await p2.waitForTimeout(500);
  await p2.locator('#btn-start-game').click();
  await p2.waitForSelector('#game-board-container', { timeout: 15000 });
  await p2.waitForTimeout(1000);
  const ov2 = await p2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('360px game no horizontal overflow', ov2 <= 1, String(ov2));
  await p2.screenshot({ path: `${SHOTS}/09-game-360.png` });
  await c2.close();
});

await browser.close();

// ---------- report ----------
const pass = results.filter((r) => r.ok).length;
const fail = results.length - pass;
const report = { generatedAt: new Date().toISOString(), viewport: '412x915 mobile + 360x640', pass, fail, results, pageErrors };
fs.writeFileSync('qa-reports/mobile-e2e.json', JSON.stringify(report, null, 2));
const md = ['# Mobile E2E QA report', '', `Generated: ${report.generatedAt}`, `**${pass} pass · ${fail} fail**`, '', '| Result | Check | Detail |', '|---|---|---|',
  ...results.map((r) => `| ${r.ok ? '✅' : '❌'} | ${r.name} | ${r.detail.replace(/\|/g, '/')} |`), '', '## Page errors', ...(pageErrors.length ? pageErrors.map((e) => '- ' + e) : ['- none'])].join('\n');
fs.writeFileSync('qa-reports/mobile-e2e.md', md);
console.log(`\nMOBILE E2E: ${pass} pass · ${fail} fail · pageErrors ${pageErrors.length}`);
process.exit(fail > 0 ? 1 : 0);
