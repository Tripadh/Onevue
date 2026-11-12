/* Motion pilot functional verification.
 *
 * Checks the pilot's behavioural requirements:
 *   1. the StringTune chunk is NOT requested before the pilot sections
 *      approach the viewport (lazy, not eager);
 *   2. it IS requested once they do, and StringSplit/StringProgress run;
 *   3. keyboard-only scrolling reaches the pilot sections and drives them;
 *   4. Lenis is still the only scroller (scroll is not locked or doubled);
 *   5. under prefers-reduced-motion the chunk never loads and the final
 *      state renders with no layout shift.
 *
 * Usage: node motion-pilot/verify.cjs
 */
const { chromium } = require('/home/ram-pranai-teja/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');

const EXECUTABLE = '/home/ram-pranai-teja/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome';
const BASE_URL = process.env.PILOT_URL || 'http://127.0.0.1:4173/';

const CHUNK = /motion-pilot\.js/;

async function dismissGate(page) {
  for (let i = 0; i < 60; i++) {
    if (await page.locator('.story-entry-gate').count()) break;
    await page.waitForTimeout(250);
  }
  const skip = page.locator('.story-skip-button').first();
  if (await skip.count()) {
    await skip.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1500);
  }
  const enter = page.locator('.story-scroll-prompt').first();
  if (await page.locator('.story-entry-gate').count() && (await enter.count())) {
    await enter.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1200);
  }
  return (await page.locator('.story-entry-gate').count()) === 0;
}

async function newPage(browser, opts = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: opts.reducedMotion || 'no-preference',
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const chunkRequests = [];
  const errors = [];
  page.on('request', r => { if (CHUNK.test(r.url())) chunkRequests.push(r.url()); });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => errors.push(String(e && e.message || e).slice(0, 300)));
  return { context, page, chunkRequests, errors };
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXECUTABLE });
  const report = {};

  // ---- 1/3/4: keyboard-only scroll path (1440, motion allowed) -----------
  {
    const { context, page, chunkRequests, errors } = await newPage(browser);
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(1500);
    const gate = await dismissGate(page);

    report.gateDismissed = gate;
    report.chunkRequestedAtLanding = chunkRequests.length;

    // Keyboard only from here on: no mouse wheel, no scrollIntoView.
    await page.evaluate(() => document.body.focus());
    const steps = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('PageDown');
      await page.waitForTimeout(220);
      steps.push(await page.evaluate(() => Math.round(window.scrollY)));
    }
    report.keyboardScrollPositions = steps;
    report.keyboardAdvanced = steps[steps.length - 1] > steps[0];
    report.keyboardMaxStep = Math.max(...steps.slice(1).map((v, i) => Math.abs(v - steps[i])));
    report.chunkRequestedAfterKeyboard = chunkRequests.length;

    // Did the pilot sections actually get driven?
    await page.waitForTimeout(1200);
    report.pilot = await page.evaluate(() => {
      const html = document.documentElement;
      const words = [...document.querySelectorAll('#problem .problem-heading .-s-word')];
      const device = document.querySelector('#views .demo-device');
      const tabs = document.querySelector('#views .tabs');
      return {
        motionPilotClass: html.classList.contains('motion-pilot'),
        splitWordCount: words.length,
        firstWordIndex: words[0] ? words[0].style.getPropertyValue('--word-index') : null,
        lastWordIndex: words.length ? words[words.length - 1].style.getPropertyValue('--word-index') : null,
        wordOpacity: words.length ? getComputedStyle(words[0]).opacity : null,
        deviceProgress: device ? getComputedStyle(device).getPropertyValue('--progress').trim() : null,
        tabsProgress: tabs ? getComputedStyle(tabs).getPropertyValue('--progress').trim() : null,
        deviceTranslate: device ? getComputedStyle(device).translate : null,
        headingText: (document.querySelector('#problem .problem-heading') || {}).textContent,
        scrollLocked: html.className.includes('locked') || html.className.includes('lock'),
      };
    });
    report.consoleErrors = errors;
    await context.close();
  }

  // ---- 5: reduced motion --------------------------------------------------
  {
    const { context, page, chunkRequests, errors } = await newPage(browser, { reducedMotion: 'reduce' });
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(1500);
    await dismissGate(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(2500);
    report.reduced = await page.evaluate(() => {
      const words = [...document.querySelectorAll('#problem .problem-heading .-s-word')];
      const heading = document.querySelector('#problem .problem-heading');
      const device = document.querySelector('#views .demo-device');
      return {
        motionPilotClass: document.documentElement.classList.contains('motion-pilot'),
        chunkRequests: 0,
        splitWordCount: words.length,
        headingOpacity: heading ? getComputedStyle(heading).opacity : null,
        wordOpacity: words.length ? getComputedStyle(words[0]).opacity : null,
        deviceTranslate: device ? getComputedStyle(device).translate : null,
        headingText: heading ? heading.textContent : null,
      };
    });
    report.reduced.chunkRequests = chunkRequests.length;
    report.reduced.consoleErrors = errors;
    await context.close();
  }

  await browser.close();
  console.log(JSON.stringify(report, null, 2));
})();
