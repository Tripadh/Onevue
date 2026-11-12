/* Focused A/B/A landing-LCP harness.
 *
 * Only measures what the LCP acceptance criterion is about: the landing LCP
 * and the bytes/requests present at the landing snapshot. Same browser launch
 * (Playwright defaults, no extra flags), same gate dismissal and the same
 * wait window as motion-pilot/measure.cjs, so the numbers are comparable.
 *
 * Usage: node /tmp/ab/lcp-ab.cjs --tag=A1 --runs=7 --viewport=1440
 */
const { chromium } = require('/home/ram-pranai-teja/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');

const EXECUTABLE = '/home/ram-pranai-teja/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome';
const BASE_URL = process.env.PILOT_URL || 'http://127.0.0.1:4173/';

const arg = (name, fallback) => {
  const hit = process.argv.find(a => a.startsWith(`--${name}=`));
  return hit ? hit.split('=')[1] : fallback;
};
const TAG = arg('tag', 'A1');
const RUNS = parseInt(arg('runs', '5'), 10);
const VIEWPORT = arg('viewport', '1440').split('x').map(Number);
if (VIEWPORT.length < 2) VIEWPORT.push(900);

const OBSERVER = () => {
  window.__pilot = { lcp: 0, lcpUrl: '', cls: 0, longTaskMs: 0, longTasks: 0, longestTask: 0 };
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) window.__pilot.lcp = e.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (_) {}
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        if (e.hadRecentInput) continue;
        window.__pilot.cls += e.value;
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
    const enter = page.locator('.story-scroll-prompt').first();
    if (await enter.count()) {
      await enter.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(1200);
      dismissed = (await page.locator('.story-entry-gate').count()) === 0;
    }
  }
  return dismissed;
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXECUTABLE });
  const results = [];
  for (let i = 0; i < RUNS; i++) {
    const context = await browser.newContext({
      viewport: { width: VIEWPORT[0], height: VIEWPORT[1] },
      reducedMotion: 'no-preference',
      deviceScaleFactor: 1,
    });
    await context.addInitScript(OBSERVER);
    const page = await context.newPage();

    const sizePromises = [];
    let phase = 'landing';
    let chunkPhase = null;
    const consoleErrors = [];
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
    page.on('pageerror', e => consoleErrors.push('pageerror:' + String(e.message || e).slice(0, 200)));
    page.on('request', r => { if (/dist\/motion-pilot\.js/.test(r.url())) chunkPhase = phase; });
    page.on('response', response => {
      sizePromises.push(response.request().sizes().then(s => ({
        url: response.url(),
        type: response.request().resourceType(),
        bytes: s.responseBodySize || 0,
      })).catch(() => null));
    });

    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(1500);
    await dismissGate(page);
    await page.waitForTimeout(2500);

    const landing = await page.evaluate(() => ({ ...window.__pilot }));
    const sizes = (await Promise.all(sizePromises)).filter(Boolean);
    const bytes = sizes.reduce((s, r) => s + r.bytes, 0);
    const pilotUrls = sizes.filter(r => /motion-pilot/.test(r.url)).map(r => ({ url: r.url, bytes: r.bytes }));

    await context.close();
    const row = {
      lcpMs: Math.round(landing.lcp),
      cls: +landing.cls.toFixed(5),
      landingBytes: bytes,
      landingRequests: sizes.length,
      longTaskMs: Math.round(landing.longTaskMs),
      consoleErrors: consoleErrors.length,
      chunkPhase,
      pilotUrls,
    };
    results.push(row);
    console.log(`${TAG} run ${i + 1}/${RUNS}: lcp=${row.lcpMs}ms cls=${row.cls} bytes=${row.landingBytes} req=${row.landingRequests} longtask=${row.longTaskMs}ms err=${row.consoleErrors} chunk=${row.chunkPhase || 'none'}`);
  }
  await browser.close();

  const lcp = results.map(r => r.lcpMs).sort((a, b) => a - b);
  const mid = Math.floor(lcp.length / 2);
  const median = lcp.length % 2 ? lcp[mid] : (lcp[mid - 1] + lcp[mid]) / 2;
  const summary = {
    tag: TAG,
    viewport: VIEWPORT.join('x'),
    recordedAt: new Date().toISOString(),
    runs: results,
    lcpMedian: median,
    lcpMin: lcp[0],
    lcpMax: lcp[lcp.length - 1],
    loadAvg: require('node:fs').readFileSync('/proc/loadavg', 'utf8').trim().split(' ').slice(0, 3).join('/'),
  };
  console.log(`${TAG} summary: median=${median}ms min=${lcp[0]}ms max=${lcp[lcp.length - 1]}ms load=${summary.loadAvg}`);
  require('node:fs').writeFileSync(`/tmp/ab/${TAG}.json`, JSON.stringify(summary, null, 2));
})();
