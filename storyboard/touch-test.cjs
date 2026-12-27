'use strict';

// Run after npm run build, with Playwright and desktop Chrome installed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const entry = pathToFileURL(path.join(__dirname, 'dist', 'index.html')).href;

async function checkTarget(locator, width) {
  await locator.scrollIntoViewIfNeeded();
  const result = await locator.evaluate(button => {
    const box = button.getBoundingClientRect();
    const name = button.getAttribute('aria-label') || button.innerText;
    const problems = [];
    if (box.width < 44 || box.height < 44) problems.push(box.width + ' x ' + box.height);
    if (box.left < 0 || box.right > innerWidth || document.documentElement.scrollWidth > innerWidth) {
      problems.push('horizontal overflow');
    }
    // The magnifier sits on its own layout card by design.
    const card = button.closest('.sequenceTile')?.querySelector('.sequenceCard');
    for (const other of document.querySelectorAll('button, input, select, label')) {
      if (other === card || button.contains(other) || other.contains(button)) continue;
      const rect = other.getBoundingClientRect();
      if (rect.width && rect.height && box.left < rect.right && box.right > rect.left &&
          box.top < rect.bottom && box.bottom > rect.top) {
        problems.push('overlaps ' + (other.getAttribute('aria-label') || other.innerText || other.tagName));
      }
    }
    // Also catch clipping and overlays that leave only the icon tappable.
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    for (const [dx, dy] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) {
      if (!button.contains(document.elementFromPoint(x + dx, y + dy))) {
        problems.push('obstructed tap area');
        break;
      }
    }
    return { name, problems };
  });
  assert.deepEqual(result.problems, [], width + 'px / ' + result.name + ': ' + result.problems.join(', '));
}

async function checkPhone(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 844 }, hasTouch: true, offline: true, serviceWorkers: 'block'
  });
  page.setDefaultTimeout(5000);
  const button = name => page.getByRole('button', { name, exact: true });
  const gallery = page.getByRole('heading', { name: 'Shot Sequences' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(entry);
    await gallery.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const previews = page.locator('.artZoom');
    assert.equal(await previews.count(), 10);
    for (const preview of await previews.all()) await checkTarget(preview, width);
    await previews.first().tap();
    await button('Close preview').tap();
    await button('Open Last Train example').tap();
    await button('+ Add Page').tap();
    await button('Build Your Own').tap();
    await button('Blank panel').tap();
    await button('Page 2').waitFor();

    for (const name of ['Fit width', 'Fit page', 'Move page earlier', 'Move page later', 'Undo', 'Redo', 'New']) {
      const target = button(name);
      await checkTarget(target, width);
      await target.tap();
      if (name.startsWith('Move page')) {
        const selected = name.endsWith('earlier') ? 'Page 1' : 'Page 2';
        assert.equal(await button(selected).getAttribute('aria-current'), 'true', name);
      }
    }
    await gallery.waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS ' + width + 'px: 10 previews and 7 editor targets, 44 x 44 minimum');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND']
  });
  try {
    for (const width of [320, 360, 390, 414]) await checkPhone(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
