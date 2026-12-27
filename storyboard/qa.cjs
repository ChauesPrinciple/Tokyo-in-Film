// Build first. Run with Node, Playwright and an installed Chrome browser.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const entry = path.join(__dirname, 'dist', 'index.html');
const web = process.argv.includes('--web');
const origin = 'https://storyboard.tokyoinfilm.com/';
const title = 'Night Crossing';
const beat = 'A bicycle passes the station.';

// Independent expectations. A new page should match the advertised sequence
// even if the renderer, the artwork or the panel counter changes.
const sequences = [
  ['Establishing to Eyeline', 4],
  ['Shot / Reverse Shot', 6],
  ['Kuleshov Triad', 3],
  ['Kishotenketsu (4-Koma)', 4],
  ['Action, Impact, Reaction', 4],
  ['Ozu Pillow-Shot Pause', 4],
  ['Match Cut / Graphic Bridge', 4],
  ['Reveal / Push-In Escalation', 4],
  ['Walk-and-Talk Tracking', 5],
  ['Dialogue Montage (6-Panel)', 6]
];

async function checkArt(locator, label) {
  await locator.scrollIntoViewIfNeeded();
  // Compare the actual rendered pictures, not only ten distinct URLs.
  return locator.evaluate(async (image, name) => {
    await image.decode();
    if (!image.complete || !image.naturalWidth || !image.naturalHeight || !image.getBoundingClientRect().width)
      throw Error(name + ' did not load');
    const tile = document.createElement('canvas');
    tile.width = 32;
    tile.height = 45;
    const ctx = tile.getContext('2d');
    ctx.drawImage(image, 0, 0, tile.width, tile.height);
    const pixels = ctx.getImageData(0, 0, tile.width, tile.height).data;
    let dark = 0, light = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] && pixels[i] < 100) dark++;
      if (pixels[i + 3] && pixels[i] > 155) light++;
    }
    if (!dark || !light) throw Error(name + ' appears blank');
    return tile.toDataURL();
  }, label);
}

async function exercise(page) {
  const button = name => page.getByRole('button', { name, exact: true });
  const field = name => page.getByLabel(name, { exact: true });
  const checkPressed = async name => assert.equal(await button(name).getAttribute('aria-pressed'), 'true', name);
  const status = text => page.getByRole('status').filter({ hasText: text }).waitFor();
  async function choose(label, name, mimeType, buffer) {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), button(label).click()]);
    await picker.setFiles({ name, mimeType, buffer });
  }
  async function download(label, filename) {
    const [file] = await Promise.all([page.waitForEvent('download'), button(label).click()]);
    assert.equal(file.suggestedFilename(), filename);
    assert.equal(await file.failure(), null);
    return fs.readFile(await file.path());
  }
  async function png(label, suffix, width, height) {
    const data = await download(label, 'night-crossing-' + suffix + '.png');
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [width, height]);
    // The original artwork has a distinctive blue left half. Look for it in
    // the decoded download, independently of any on-screen export preview.
    const hasArt = await page.evaluate(async encoded => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + encoded;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 128, 128);
      const pixels = ctx.getImageData(0, 0, 128, 128).data;
      let blue = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] < 40 && pixels[i + 1] > 70 && pixels[i + 1] < 110 && pixels[i + 2] > 200) blue++;
      }
      return blue > 100;
    }, data.toString('base64'));
    assert.ok(hasArt, label + ' is missing the artwork');
    console.log('PASS', label, width, height);
  }

  const exampleLoads=[];
  if(web)page.on('request',request=>{
    const name=new URL(request.url()).pathname;
    if(/^\/(?:banner|crossing)-.*\.webp$/.test(name))exampleLoads.push(name.split('-')[0]);
  });
  await page.goto(web ? origin : pathToFileURL(entry).href);
  await page.getByRole('heading', { name: 'Manga Storyboard Builder' }).waitFor();
  const gallery = page.getByRole('main', {name:'Shot Sequences'});
  await gallery.waitFor();
  assert.equal(await gallery.locator('.sequenceCard').count(),sequences.length);
  assert.equal(await gallery.locator('img.storySheet').count(),sequences.length);
  assert.equal(await button('Replace image').count(),0);
  // A fresh visit should teach image placement without first clicking New.
  await button('Tutorial').click();
  await button('Next').click();
  await button('Drop sample still').click();
  await button('Replace image').waitFor();
  assert.equal(await button('Page 2').count(),0);
  await button('Close tutorial').click();
  await button('New').click();
  await gallery.waitFor();
  console.log('PASS first-visit tutorial adds a sample directly into an empty panel');
  const thumbnails = new Set(), previews = new Set();
  const dialog = page.getByRole('dialog');
  for (const [name, count] of sequences) {
    const card = button(name), preview = button('Preview ' + name);
    assert.equal(await card.locator('.panelCount').innerText(),count+' panels',name);
    thumbnails.add(await checkArt(card.locator('img.storySheet'), name));
    await preview.press('Enter');
    await dialog.getByRole('heading', {name,exact:true}).waitFor();
    assert.ok((await dialog.locator('img').getAttribute('alt')).length > 40,name+' art description');
    assert.equal(await dialog.locator('.shotOrder li:visible').count(),count,name+' shot breakdown');
    previews.add(await checkArt(dialog.locator('img'), 'Preview ' + name));
    await button('Use this sequence').waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    await gallery.waitFor();
    await button(name).click();
    await button('Add image to panel 1').waitFor();
    assert.equal(await page.getByRole('button',{name:/^Select panel \d+$/}).count(),count,name);
    assert.equal(await page.getByRole('button',{name:/^Add image to panel \d+$/}).count(),count,name);
    assert.equal(await field('Storyboard title').inputValue(),'');
    await button('New').click();
    await gallery.waitFor();
  }
  assert.equal(thumbnails.size, sequences.length, 'duplicate tile artwork');
  assert.equal(previews.size, sequences.length, 'duplicate preview artwork');
  console.log('PASS ten distinct thumbnails and previews, keyboard dismissal and correct empty panel counts');
  if(web)assert.deepEqual(exampleLoads,['/banner'],'The gallery must not fetch the full example');
  await button('Open Last Train example').click();
  await button('Replace image').waitFor();
  if(web)assert.deepEqual(exampleLoads,['/banner','/crossing'],'The editor must use the full-size artwork');
  assert.equal(await field('Storyboard title').inputValue(),'Last Train');
  const demo=JSON.parse(await download('Save JSON','last-train.json'));
  assert.equal(Object.keys(demo.images).length,4);
  assert.ok(demo.pages[0].marks.some(m=>m.k==='stamp'));
  assert.ok(demo.pages[0].marks.some(m=>m.k==='balloon'));
  await button('New').click();
  await button('Continue').click();
  await button('Tutorial').click();
  await button('Next').click();
  await button('Drop sample still').click();
  await button('Page 2').waitFor();
  const filled=JSON.parse(await download('Save JSON','last-train.json'));
  assert.deepEqual(filled.pages[0],demo.pages[0]);
  assert.ok(filled.pages[1].tree.img);
  await button('Undo').click();
  await button('Page 2').waitFor({state:'hidden'});
  await button('Back').click();
  await page.getByRole('button',{name:/^Kuleshov Triad/}).click();
  await button('Next').click();
  await button('Drop sample still').click();
  const withLayout=JSON.parse(await download('Save JSON','last-train.json'));
  assert.deepEqual(withLayout.pages[0],demo.pages[0]);
  assert.equal(withLayout.pages[1].pat,'kule');
  assert.ok(withLayout.pages[1].tree.a.img);
  await button('Close tutorial').click();
  console.log('PASS tutorial preserves a filled board with and without choosing a layout');
  await button('New').click();
  await button('Build Your Own').click();
  await button('Blank panel').click();
  await button('Split Horizontal').click();
  await button('Split Vertical').click();
  await button('Select panel 3').waitFor();
  assert.equal(await button('Select panel 4').count(),0);
  await field('Layout name').fill('Three panels');
  await button('Save as Custom Template').click();
  await button('Duplicate').click();
  await button('Page 2').waitFor();
  await button('Undo').click();
  await button('Page 2').waitFor({state:'hidden'});
  await button('Redo').click();
  await button('Page 2').waitFor();
  await button('Annotate / Direct').click();
  await button('Dolly In').click();
  await page.getByRole('group',{name:'Dolly In',exact:true}).waitFor();
  await field('Storyboard title').fill('Practice');
  const practice=JSON.parse(await download('Save JSON','practice.json'));
  assert.equal(practice.templates.length,1);
  assert.equal(practice.pages.length,2);
  assert.equal(practice.pages[1].marks[0].v,'dolly-in');
  console.log('PASS example, custom page, template, split, undo, redo and movement');
  await button('New').click();
  await button('Establishing to Eyeline').click();
  assert.equal(await field('Storyboard title').inputValue(),'');
  const fixture = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 120;
    canvas.height = 60;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#105ada';
    ctx.fillRect(0, 0, 60, 60);
    ctx.fillStyle = '#fca311';
    ctx.fillRect(60, 0, 60, 60);
    return canvas.toDataURL('image/png');
  });
  await choose('Add image to panel 1', 'fixture.png', 'image/png', Buffer.from(fixture.split(',')[1], 'base64'));
  await button('Original').click();
  await field('Storyboard title').fill(title);
  await field('Script or beat').fill(beat);
  await button('Letter it as a caption').click();
  assert.equal(await field('Mark text').inputValue(), beat);
  const json = await download('Save JSON', 'night-crossing.json');
  const project = JSON.parse(json);
  assert.equal(project.title, title);
  const { tree, marks } = project.pages[0];
  assert.equal(project.images[tree.a.img], fixture);
  assert.equal(tree.a.cap, beat);
  assert.ok(marks.some(m => m.p === tree.a.id && m.k === 'box' && m.s === beat));
  console.log('PASS image import, caption and full-resolution JSON');

  await status('saved in this browser');
  await page.reload();
  await status('Your last storyboard is back.');
  await gallery.waitFor();
  await button('Open Last Train example').click();
  await button('Replace image').waitFor();
  await page.waitForTimeout(1150);
  await page.reload();
  await button('Continue').waitFor();
  await page.setViewportSize({width:390,height:844});
  await button('Preview Kuleshov Triad').tap();
  await dialog.locator('summary').tap();
  assert.equal(await dialog.locator('.shotOrder li:visible').count(),3,'Show panel order on phone');
  await button('Close preview').tap();
  await dialog.waitFor({state:'hidden'});
  await button('Preview Kuleshov Triad').tap();
  await button('Use this sequence').tap();
  await dialog.waitFor({state:'hidden'});
  await button('Add image to panel 1').waitFor();
  assert.equal(await page.getByRole('button',{name:/^Add image to panel \d+$/}).count(),3);
  assert.equal(await button('Select panel 3').count(),1);
  assert.equal(await button('Select panel 4').count(),0);
  await page.reload();
  await page.setViewportSize({width:1440,height:960});
  await button('Continue').waitFor();
  await button('Continue').click();
  assert.equal(await field('Storyboard title').inputValue(), title);
  assert.equal(await field('Script or beat').inputValue(), beat);
  await button('Replace image').waitFor();
  await checkPressed('Original');
  console.log('PASS reload restores autosaved art and edits');
  await button('New').click();
  await gallery.waitFor();
  await choose('Load JSON', 'night-crossing.json', 'application/json', json);
  await status('Storyboard loaded.');
  assert.equal(await field('Storyboard title').inputValue(), title);
  assert.equal(await field('Script or beat').inputValue(), beat);
  await button('Replace image').waitFor();
  console.log('PASS reimport saved JSON');
  await png('Download Page PNG (Clean Manga)', 'page-1-clean', 2480, 3507);
  await png("Download Page PNG (Director's Board)", 'page-1-directors-board', 3869, 3507);

  await button('2. Full Storyboard (Cut List)').click();
  const cards = page.getByRole('article');
  assert.equal(await cards.count(), 4);
  assert.equal(await field('Action, cut 1').inputValue(), beat);
  await field('Seconds, cut 1').fill('0.6');
  await field('Audio, cut 1').fill('Bell');
  await button('Move cut 1 later').click();
  assert.equal(await field('Audio, cut 2').inputValue(), 'Bell');
  await button('Back to page order').click();
  assert.equal(await field('Seconds, cut 1').inputValue(), '0.6');
  await cards.last().getByRole('button', { name: 'Skip' }).click();
  await cards.last().getByRole('button', { name: 'Bring back' }).waitFor();
  await png('Download Storyboard PNG', 'storyboard', 2520, 819);
  console.log('PASS timing, order, notes and skip');

  await button('Play Wordless Animatic').click();
  await checkPressed('Wordless');
  assert.equal(await page.getByRole('button', { name: /^Go to cut / }).count(), 3);
  const first = page.getByRole('img', { name: /^Cut 1:/ });
  const frame = () => first.evaluate(canvas => canvas.toDataURL());
  const silent = await frame();
  await button('With Dialogue').click();
  assert.ok((await frame()) !== silent, 'Caption must appear in dialogue mode');
  await button('Wordless').click();
  assert.ok((await frame()) === silent, 'Wordless mode must hide captions');
  await button('Play').click();
  await page.getByRole('img', { name: /^Cut 2:/ }).waitFor();
  await button('Pause').click();
  assert.ok(Number(await field('Timeline').inputValue()) >= 0.6);
  await button('Go to cut 1').click();
  assert.equal(await field('Timeline').inputValue(), '0');
  console.log('PASS wordless frames, dialogue, playback, pause and seek');

  await page.setViewportSize({ width: 390, height: 844 });
  async function fits(label) {
    const { width, viewport } = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth
    }));
    assert.equal(viewport, 390);
    assert.ok(width <= viewport + 1, label + ' overflow at phone width: ' + width);
  }
  await button('Next cut').tap();
  await page.getByRole('img', { name: /^Cut 2:/ }).waitFor();
  await fits('Animatic');
  await button('1. Page Builder').tap();
  await button('Select panel 2').tap();
  await checkPressed('Select panel 2');
  await field('Script or beat').fill('Train arrives.');
  await fits('Builder');
  for (const width of [320,360,375,390,414,490,491,595,600,740,741,768,960,961,1021,1280,1440]) {
    await page.setViewportSize({width,height:844});
    const cut=await button('Cut into Storyboard').evaluate(el=>{
      const box=el.getBoundingClientRect(), tabs=el.parentElement.querySelector('.views').getBoundingClientRect();
      const text=document.createRange();
      text.selectNodeContents(el);
      const label=text.getBoundingClientRect();
      return {
        text:el.innerText,
        font:parseFloat(getComputedStyle(el).fontSize),
        clipped:label.width<100 || label.left<box.left || label.right>box.right ||
          box.left<0 || box.right>innerWidth || document.documentElement.scrollWidth>innerWidth+1,
        overlap:box.top<tabs.bottom && box.left<tabs.right,
        height:box.height
      };
    });
    assert.equal(cut.text,'Cut into Storyboard');
    const steps=await page.getByRole('group',{name:'Workspace',exact:true}).getByRole('button').evaluateAll(nodes=>nodes.map(node=>{
      const r=node.getBoundingClientRect();
      return [node.querySelector('.stepNumber').textContent,node.querySelector('.stepName').textContent,
        r.width>=77 && r.height>=44 && r.left>=0 && r.right<=innerWidth && node.scrollWidth<=node.clientWidth+1];
    }));
    assert.deepEqual(steps,[['1','Page Builder',true],['2','Cut List',true],['3','Animatic',true]],width+'px navigation');
    assert.ok(cut.font>=13 && !cut.clipped && !cut.overlap && cut.height>=34,width+'px: '+JSON.stringify(cut));
  }
  console.log('PASS three numbered steps and full Cut into Storyboard label at 17 widths');
  await page.setViewportSize({width:390,height:844});
  await button('Cut into Storyboard').tap();
  assert.equal(await field('Action, cut 2').inputValue(), 'Train arrives.');
  await cards.last().getByRole('button', { name: 'Bring back' }).tap();
  await fits('Cut list');
  console.log('PASS 390px touch navigation, panel editing and cut restoration');
}

async function main() {
  await fs.access(entry);
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND']
  });
  try {
    const context = await browser.newContext({
      offline: true, serviceWorkers: 'block', acceptDownloads: true,
      viewport: { width: 1440, height: 960 }, hasTouch: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    if (web) {
      // Serve only the local release files with the actual response policy.
      // No live projects or network access are involved.
      const site=path.join(__dirname,'site');
      const rules=await fs.readFile(path.join(site,'_headers'),'utf8');
      const headers=Object.fromEntries(rules.split('\n\n')[0].trim().split('\n').slice(1).map(line=>{
        const at=line.indexOf(':');
        return [line.slice(0,at).trim(),line.slice(at+1).trim()];
      }));
      await page.route(origin+'**', async route=>{
        const name=new URL(route.request().url()).pathname.slice(1)||'index.html';
        if(!/^[a-z0-9.-]+$/.test(name))return route.abort();
        await route.fulfill({path:path.join(site,name),headers});
      });
      page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,220))});
    }
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', req => {
      if (/^https?:/.test(req.url())&&!(web&&req.url().startsWith(origin))) errors.push('External request: ' + req.url());
    });
    try {
      await exercise(page);
      assert.deepEqual(errors, []);
    } catch (error) {
      const screenshot = path.join(os.tmpdir(), 'manga-qa-' + process.pid + '.png');
      await page.screenshot({ path: screenshot, timeout: 4000 }).then(() => console.error(screenshot), () => {});
      if (errors.length) console.error(errors);
      throw error;
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
