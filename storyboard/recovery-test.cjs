'use strict';
// Run after npm run build, in a fresh offline Chrome profile.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const sharp = require('sharp');
const entry = pathToFileURL(process.argv[2] || path.join(__dirname, 'dist', 'index.html')).href;

async function main() {
  const browser = await chromium.launch({channel: 'chrome', headless: true, args: ['--disable-background-networking']});
  try {
    const page = await browser.newPage({offline: true, acceptDownloads: true});
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const button = name => page.getByRole('button', {name, exact: true});
    const title = page.getByLabel('Storyboard title', {exact: true});
    const saved = () => page.getByRole('status').filter({hasText: 'saved in this browser'}).waitFor();
    async function project() {
      const [file] = await Promise.all([page.waitForEvent('download'), button('Save JSON').click()]);
      return JSON.parse(await fs.readFile(await file.path(), 'utf8'));
    }
    function database() {
      return page.evaluate(async () => {
        const value = req => new Promise((resolve, reject) => {
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const db = await value(indexedDB.open('manga-board'));
        const tx = db.transaction(['boards', 'images']);
        const [board, keys, blobs] = await Promise.all([
          value(tx.objectStore('boards').get('current')),
          value(tx.objectStore('images').getAllKeys()), value(tx.objectStore('images').getAll())
        ]);
        db.close();
        return {
          title: board?.title, size: JSON.stringify(board || {}).length, keys,
          bytes: blobs.reduce((n, b) => n + (b instanceof Blob ? b.size : 0), 0),
          legacy: localStorage.getItem('manga-board/autosave') !== null
        };
      });
    }
    await page.goto(entry);
    await button('Shot / Reverse Shot').click();
    // Each file is below the editor's PNG conversion threshold. Compare every
    // byte after reload rather than accepting small stand-ins as recovery.
    const files = await Promise.all(Array.from({length: 6}, async (_, i) => ({
      name: 'still-' + i + '.png', mimeType: 'image/png',
      buffer: await sharp(randomBytes(640 * 480 * 3), {raw:{width:640, height:480, channels:3}}).png().toBuffer()
    })));
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), button('Add image to panel 1').click()]);
    await picker.setFiles(files);
    await button('Replace image').waitFor();
    await title.fill('Big board');
    await saved();
    const big = await database();
    assert.ok(big.bytes > 5 * 1024 * 1024 && big.size < 16384 && !big.legacy);
    assert.equal(big.keys.length, 6);
    await button('Duplicate').click();
    await saved();
    const duplicated = await database();
    assert.deepEqual(duplicated.keys, big.keys);
    await page.reload();
    await button('Continue').click();
    const opened = await project();
    assert.equal(opened.title, 'Big board');
    assert.equal(opened.pages.length, 2);
    const expected = files.map(f => 'data:image/png;base64,' + f.buffer.toString('base64')).sort();
    assert.ok(Object.values(opened.images).sort().every((image, i) => image === expected[i]));
    assert.equal(Object.keys(opened.images).length, files.length);
    assert.deepEqual(errors, []);
    console.log('PASS two pages, over 5 MiB of image blobs, exact reload and JSON, no duplicate storage');

    // Reload immediately before the edit debounce would have fired.
    await title.fill('Last edit');
    await page.reload();
    await button('Continue').click();
    assert.equal(await title.inputValue(), 'Last edit');
    const flushed = await database();
    assert.deepEqual(flushed.keys, duplicated.keys);
    console.log('PASS immediate reload saves the last edit');

    // Fail the board write after the previous project's images are queued for
    // deletion. The whole transaction must roll back, including those deletes.
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === 'boards') throw new DOMException('Storage full', 'QuotaExceededError');
        return put.apply(this, args);
      };
    });
    await button('New').click();
    await button('Establishing to Eyeline').click();
    await title.fill('Unsaved edits');
    await page.getByRole('alert').filter({hasText:/storage is full.*Save JSON/i}).waitFor();
    assert.equal((await project()).title, 'Unsaved edits');
    assert.deepEqual(await database(), flushed);
    await page.reload();
    await button('Continue').click();
    const previous = await project();
    assert.equal(previous.title, 'Last edit');
    assert.ok(JSON.stringify(previous.images) === JSON.stringify(opened.images));
    console.log('PASS failed save warns, JSON remains available and previous draft survives');

    // Simulate upgrading from the old data-URL format in an isolated profile.
    const legacy = {format:'manga-board/2', title:'Legacy draft', pages:[{
      tree:{t:'leaf', id:'panel-1', img:'still'}, marks:[], rtl:true
    }], images:{still:Object.values(opened.images)[0]}};
    const upgrade = await browser.newPage({offline:true});
    await upgrade.goto(entry);
    await upgrade.getByRole('button', {name:'Build Your Own'}).waitFor();
    await upgrade.evaluate(data => localStorage.setItem('manga-board/autosave', JSON.stringify(data)), legacy);
    await upgrade.reload();
    await upgrade.getByRole('status').filter({hasText:'saved in this browser'}).waitFor();
    assert.equal(await upgrade.evaluate(() => localStorage.getItem('manga-board/autosave')), null);
    await upgrade.reload();
    await upgrade.getByRole('button', {name:'Continue'}).click();
    const [migrated] = await Promise.all([upgrade.waitForEvent('download'), upgrade.getByRole('button', {name:'Save JSON'}).click()]);
    const recovered = JSON.parse(await fs.readFile(await migrated.path(), 'utf8'));
    assert.equal(recovered.title, legacy.title);
    assert.deepEqual(recovered.images, legacy.images);
    await upgrade.close();
    console.log('PASS legacy draft and image migrated and restored');
    const blocked = await browser.newPage({offline:true});
    blocked.setDefaultTimeout(8000);
    await blocked.addInitScript(() => {
      IDBFactory.prototype.open = () => {throw new DOMException('Unavailable', 'SecurityError');};
    });
    await blocked.goto(entry);
    await blocked.getByRole('alert').filter({hasText:'Save JSON'}).waitFor();
    await blocked.getByRole('button', {name:'Establishing to Eyeline', exact:true}).click();
    await blocked.getByLabel('Storyboard title', {exact: true}).fill('Portable');
    await blocked.getByRole('alert').filter({hasText:'Auto-save failed'}).waitFor();
    const [portable] = await Promise.all([blocked.waitForEvent('download'), blocked.getByRole('button', {name:'Save JSON'}).click()]);
    assert.equal(JSON.parse(await fs.readFile(await portable.path(), 'utf8')).title, 'Portable');
    await blocked.close();
    console.log('PASS storage unavailable still allows editing and JSON backup');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
