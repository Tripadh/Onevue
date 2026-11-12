/* Motion pilot measurement harness.
 *
 * Records, for each viewport/motion variant: LCP, CLS, total bytes, request
 * count, long-task time and console errors. The same script produces the
 * baseline and the after-run numbers so the two are directly comparable.
 *
 * LCP on this machine is noisy (the landing route loads a WebGL scene and
 * three CDN bundles), so every variant is measured --repeats times and the
 * median is reported; the min/max are kept so the noise band is visible.
 *
 * Usage: node motion-pilot/measure.cjs --tag baseline --repeats=3
 *        node motion-pilot/measure.cjs --tag after    --repeats=3
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('/home/ram-pranai-teja/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');

// Playwright's bundled headless shell is not installed on this machine, so the
// launch points at the Chromium build that is present. No extra flags are
// passed: these are Playwright's default launch arguments.
const EXECUTABLE = '/home/ram-pranai-teja/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome';
const BASE_URL = process.env.PILOT_URL || 'http://127.0.0.1:4173/';
const OUT_DIR = __dirname;
const SHOT_DIR = path.join(OUT_DIR, 'shots');

const TAG = (process.argv.find(a => a.startsWith('--tag=')) || '--tag=baseline').split('=')[1];
const REPEATS = Math.max(1, parseInt((process.argv.find(a => a.startsWith('--repeats=')) || '--repeats=1').split('=')[1], 10) || 1);
const VARIANT_FILTER = (process.argv.find(a => a.startsWith('--variants=')) || '').split('=')[1];

const OBSERVER = () => {
  window.__pilot = { lcp: 0, lcpUrl: '', cls: 0, clsShifts: [], longTaskMs: 0, longTasks: 0, longestTask: 0 };
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        window.__pilot.lcp = e.startTime;
        window.__pilot.lcpUrl = e.url || e.element ? (e.url || (e.element && e.element.tagName) || '') : '';
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (_) {}
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        if (e.hadRecentInput) continue;
        window.__pilot.cls += e.value;
        window.__pilot.clsShifts.push({ value: +e.value.toFixed(5), t: Math.round(e.startTime) });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch (_) {}
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        window.__pilot.longTaskMs += e.duration;
        window.__pilot.longTasks += 1;
        window.__pilot.longestTask = Math.max(window.__pilot.longestTask, e.duration);
      }
    }).observe({ type: 'longtask', buffered: true });
  } catch (_) {}
};

const VARIANTS = [
  { name: '1440', width: 1440, height: 900, reducedMotion: 'no-preference' },
  { name: '1440-reduced', width: 1440, height: 900, reducedMotion: 'reduce' },
  { name: '360', width: 360, height: 740, reducedMotion: 'no-preference' },
  { name: '360-reduced', width: 360, height: 740, reducedMotion: 'reduce' },
];

async function dismissGate(page) {
  for (let i = 0; i < 60; i++) {
    if (await page.locator('.story-entry-gate').count()) break;
    await page.waitForTimeout(250);
  }
  const skip = page.locator('.story-skip-button').first();
  let dismissed = false;
  if (await skip.count()) {
    await skip.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1500);
    dismissed = (await page.locator('.story-entry-gate').count()) === 0;
  }
  if (!dismissed) {
    // reduced-motion builds show a static gate with a different button
    const enter = page.locator('.story-scroll-prompt').first();
    if (await enter.count()) {
      await enter.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(1200);
      dismissed = (await page.locator('.story-entry-gate').count()) === 0;
    }
  }
  return dismissed;
}

// Lenis owns the page scroll, so a bare window.scrollTo() is fought by the
// smooth scroller and the position stalls. Drive the app's own Lenis instance
// when it exists so every run scrolls identically.
async function scrollTo(page, y) {
  await page.evaluate(target => {
    const lenis = window.onevueLenis;
    if (lenis && lenis.scrollTo) lenis.scrollTo(target, { immediate: true, force: true });
    else window.scrollTo(0, target);
  }, y);
  await page.waitForTimeout(450);
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const lenis = window.onevueLenis;
    const step = Math.round(window.innerHeight * 0.7);
    const max = () => document.documentElement.scrollHeight;
    for (let y = 0; y < max(); y += step) {
      if (lenis && lenis.scrollTo) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
      await new Promise(r => setTimeout(r, 110));
    }
    if (lenis && lenis.scrollTo) lenis.scrollTo(max(), { immediate: true, force: true });
    else window.scrollTo(0, max());
    await new Promise(r => setTimeout(r, 400));
  });
  await page.waitForTimeout(1200);
}

async function shoot(page, name) {
  const targets = [
    ['top', 'body'],
    ['problem', '#problem .section-head'],
    ['views', '#views .demo-grid'],
  ];
  for (const [label, selector] of targets) {
    const file = path.join(SHOT_DIR, `${TAG}-${name}-${label}.png`);
    if (label === 'top') {
      await scrollTo(page, 0);
      await page.waitForTimeout(600);
      await page.screenshot({ path: file }).catch(() => {});
    } else {
      const el = page.locator(selector).first();
      if (!(await el.count())) continue;
      const offset = await el.evaluate(node => Math.round(node.getBoundingClientRect().top + window.scrollY - 80)).catch(() => null);
      if (offset === null) continue;
      await scrollTo(page, offset);
      await page.waitForTimeout(700);
      await el.screenshot({ path: file }).catch(() => {});
    }
  }
}

async function runVariant(browser, variant) {
  const context = await browser.newContext({
    viewport: { width: variant.width, height: variant.height },
    reducedMotion: variant.reducedMotion,
    deviceScaleFactor: 1,
  });
  await context.addInitScript(OBSERVER);
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 300)); });
  page.on('pageerror', err => pageErrors.push(String(err && err.message || err).slice(0, 300)));

  const sizePromises = [];
  let phase = 'landing';
  let chunkRequestPhase = null;
  let chunkRequestIndex = null;
  let requestIndex = 0;
  page.on('request', request => {
    requestIndex += 1;
    if (/dist\/motion-pilot\.js/.test(request.url())) {
      chunkRequestPhase = phase;
      chunkRequestIndex = requestIndex;
    }
  });
  page.on('response', response => {
    sizePromises.push(response.request().sizes().then(s => ({
      url: response.url(),
      status: response.status(),
      type: response.request().resourceType(),
      bytes: s.responseBodySize || 0,
    })).catch(() => null));
  });

  await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1500);
  const gateDismissed = await dismissGate(page);
  await page.waitForTimeout(2500);

  // Landing LCP: measured at the landing viewport before any scrolling.
  const landing = await page.evaluate(() => ({ ...window.__pilot }));
  const landingRequests = await Promise.all(sizePromises);
  const chunkRequestedDuringLanding = chunkRequestPhase === 'landing';

  phase = 'scroll';
  await scrollThrough(page);
  await page.waitForTimeout(1000);

  const final = await page.evaluate(() => ({ ...window.__pilot }));

  phase = 'shoot';
  await shoot(page, variant.name);
  await page.waitForTimeout(500);

  // Snapshot AFTER the screenshots so a late lazy-chunk request is still
  // counted against the page weight.
  const sizes = (await Promise.all(sizePromises)).filter(Boolean);

  const bytes = sizes.reduce((sum, s) => sum + s.bytes, 0);
  const jsBytes = sizes.filter(s => s.type === 'script').reduce((sum, s) => sum + s.bytes, 0);
  const requests = sizes.length;
  const pilotChunk = sizes.filter(s => /motion-pilot/.test(s.url)).map(s => ({ url: s.url, bytes: s.bytes }));

  await context.close();

  return {
    variant: variant.name,
    viewport: `${variant.width}x${variant.height}`,
    reducedMotion: variant.reducedMotion,
    gateDismissed,
    lcpMs: Math.round(landing.lcp),
    lcpAfterScrollMs: Math.round(final.lcp),
    cls: +final.cls.toFixed(5),
    clsAtLanding: +landing.cls.toFixed(5),
    totalBytes: bytes,
    jsBytes,
    requests,
    requestsAtLanding: landingRequests.filter(Boolean).length,
    longTaskMs: Math.round(final.longTaskMs),
    longTasks: final.longTasks,
    longestTaskMs: Math.round(final.longestTask),
    consoleErrors,
    pageErrors,
    pilotChunkRequests: pilotChunk,
    chunkRequestPhase,
    chunkRequestIndex,
    chunkRequestedDuringLanding,
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

(async () => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const browser = await chromium.launch({ executablePath: EXECUTABLE });
  const variants = [];
  for (const variant of VARIANTS) {
    if (VARIANT_FILTER && !VARIANT_FILTER.split(',').includes(variant.name)) continue;
    const runs = [];
    for (let i = 0; i < REPEATS; i++) {
      process.stdout.write(`measuring ${variant.name} run ${i + 1}/${REPEATS} ... `);
      const r = await runVariant(browser, variant);
      runs.push(r);
      console.log(`lcp=${r.lcpMs}ms cls=${r.cls} bytes=${r.totalBytes} req=${r.requests} longtask=${r.longTaskMs}ms err=${r.consoleErrors.length} chunk=${r.chunkRequestPhase || 'none'}`);
    }
    const pick = fn => runs.map(fn);
    variants.push({
      variant: variant.name,
      viewport: `${variant.width}x${variant.height}`,
      reducedMotion: variant.reducedMotion,
      runs,
      median: {
        lcpMs: median(pick(r => r.lcpMs)),
        lcpMin: Math.min(...pick(r => r.lcpMs)),
        lcpMax: Math.max(...pick(r => r.lcpMs)),
        cls: +median(pick(r => r.cls)).toFixed(5),
        clsMin: Math.min(...pick(r => r.cls)),
        clsMax: Math.max(...pick(r => r.cls)),
        totalBytes: median(pick(r => r.totalBytes)),
        jsBytes: median(pick(r => r.jsBytes)),
        requests: median(pick(r => r.requests)),
        requestsAtLanding: median(pick(r => r.requestsAtLanding)),
        longTaskMs: median(pick(r => r.longTaskMs)),
        longestTaskMs: median(pick(r => r.longestTaskMs)),
        consoleErrors: Math.max(...pick(r => r.consoleErrors.length)),
        pageErrors: Math.max(...pick(r => r.pageErrors.length)),
        chunkRequestedDuringLanding: pick(r => r.chunkRequestedDuringLanding).some(Boolean),
        chunkRequestPhases: [...new Set(pick(r => r.chunkRequestPhase))],
      },
    });
  }
  await browser.close();
  const out = { tag: TAG, url: BASE_URL, recordedAt: new Date().toISOString(), repeats: REPEATS, variants };
  const file = path.join(OUT_DIR, `${TAG}.json`);
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
  console.log('wrote', file);
})();
