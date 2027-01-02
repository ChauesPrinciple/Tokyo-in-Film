// Run after npm run build with Playwright and Chrome installed.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const sharp = require('sharp');

async function run(page) {
  const button = name => page.getByRole('button', { name, exact:true });
  const click = name => button(name).click();
  const canvas = page.getByRole('img', { name:/^Manga page/ });
  const draw = async (a, b) => {
    await canvas.evaluate(el => el.scrollIntoView({block:'center'}));
    const {x,y,width:w,height:h}=await canvas.boundingBox();
    const move = ([u,v])=>page.mouse.move(x+w*u, y+h*v);
    await move(a);
    await page.mouse.down();
    if (b) await move(b);
    await page.mouse.up();
  };
  const download = async name => {
    const [d] = await Promise.all([page.waitForEvent('download'),click(name)]);
    return fs.readFile(await d.path());
  };
  const snapshot = async () => JSON.parse(await download('Save JSON'));
  const strokes = d => d.pages[0].marks.filter(m=>m.k==='ink').map(m=>m.pts);
  const dot = async (u,v) => canvas.evaluate((el,[u,v])=>el.getContext('2d')
    .getImageData(el.width*u, el.height*v, 1, 1).data[0],[u,v]);
  const brush = async () => {
    await click('Annotate / Direct');
    await click('Ink pen');
    await page.getByLabel('Pen size',{exact:true}).press('End');
  };
  await page.goto(pathToFileURL(path.resolve(__dirname, process.argv[2] || 'dist/index.html')).href);
  await click('Build Your Own');
  await click('Blank panel');
  await click('Split Horizontal');
  await page.getByLabel('Slant of the dotted gutter',{exact:true}).press('End');
  await brush();
  await draw([.75,.15],[.75,.72]);
  const diagonal = strokes(await snapshot())[0];
  assert.ok(diagonal[3]>.4 && diagonal[3]<.7 && await dot(.75,.45)>240,'Stroke stops at a slanted gutter');
  await click('Clear sketch');
  await click('Align Image');
  await page.getByLabel('Slant of the dotted gutter',{exact:true}).fill('0');
  await brush();
  await draw([.25,.15],[.25,.72]);
  await draw([.6,.15]);
  assert.ok(await dot(.25,.2)<50 && await dot(.6,.15)<50,'Ink accepts short strokes and dots');
  assert.ok(await dot(.25,.6)>240,'Pen stays inside its starting panel');
  const before = strokes(await snapshot());
  assert.equal(before.length,2);
  assert.ok(before.flat().every(x=>x>=-1e-9&&x<=1+1e-9),'Normalized panel coordinates');
  await click('Eraser');
  await draw([.15,.3],[.35,.3]);
  assert.ok(await dot(.25,.3)>240 && await dot(.25,.2)<50 && await dot(.25,.4)<50,'Partial erase');
  const after = strokes(await snapshot());
  assert.equal(after.length,3,'A single move across two samples splits the line');
  await click('Undo');
  assert.deepEqual(strokes(await snapshot()),before);
  await click('Redo');
  assert.deepEqual(strokes(await snapshot()),after);
  await click('Hide Sketch');
  assert.ok(await dot(.25,.2)>240);
  await click('Show Sketch');
  await click('Align Image');
  await draw([.5,.5],[.5,.65]);
  const saved = await snapshot();
  assert.ok(saved.pages[0].tree.at>.6,'Gutter moved');
  assert.deepEqual(strokes(saved),after,'Coordinates stay attached through gutter resize');
  assert.ok(await dot(.25,.53)<50,'Line scales with the panel');
  await click('New');
  await page.getByLabel('Choose a storyboard file',{exact:true}).setInputFiles({
    name:'blocking.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(saved))
  });
  await page.getByRole('status').filter({hasText:'Storyboard loaded.'}).waitFor();
  assert.deepEqual(strokes(await snapshot()),after);
  const png = await download('Download Page PNG (Clean Manga)');
  const pixel = await sharp(png).extract({left:620,top:1859,width:1,height:1}).raw().toBuffer();
  assert.ok(pixel[0]<50,'Clean page includes the drawing');
  console.log('PASS pen, panel clipping, eraser, undo, visibility, resize, JSON and clean PNG');

  await click('2. Full Storyboard (Cut List)');
  await click('Play Wordless Animatic');
  const frame = page.getByRole('img',{name:/^Cut 1:/});
  await frame.waitFor();
  assert.ok(await frame.evaluate(el=>{
    const {width:w,height:h}=el;
    const data=el.getContext('2d').getImageData(0,0,w,h).data;
    // The first panel now fills the central image area. Check the left side
    // of the paper, away from the borders and blank interface background.
    let dark=0;
    for(let y=Math.floor(h*.25);y<h*.8;y++) for(let x=Math.floor(w*.31);x<w*.46;x++)
      if(data[4*(y*w+x)]<60)dark++;
    return dark>300;
  }),'Sketch remains visible in the wordless cut');
  await click('New');
  await click('Establishing to Eyeline');
  const [pick]=await Promise.all([page.waitForEvent('filechooser'),click('Add image to panel 1')]);
  await pick.setFiles({name:'still.png',mimeType:'image/png',
    buffer:await sharp({create:{width:160,height:100,channels:3,background:'#808080'}}).png().toBuffer()});
  await click('Original');
  await brush();
  await draw([.3,.14],[.6,.14]);
  assert.ok(await dot(.45,.14)<50);
  await click('Dolly In');
  await click('Eraser');
  await draw([.45,.14]);
  const gray=await dot(.45,.14);
  assert.ok(gray>=125&&gray<=131,'Erasing reveals the underlying image');
  await click('Clear sketch');
  const clean = await snapshot();
  assert.equal(strokes(clean).length,0);
  assert.ok(clean.pages[0].marks.some(m=>m.k==='stamp'),'Direction marks survive erasing');
  await page.setViewportSize({width:360,height:800});
  await click('Ink pen');
  for (const name of ['Select','Ink pen','Eraser','Clear sketch']) {
    const box = await button(name).boundingBox();
    assert.ok(box.width>=44 && box.height>=44 && box.x>=0 && box.x+box.width<=360,name);
  }
  await canvas.evaluate(el=>el.scrollIntoView({block:'center'}));
  const b = await canvas.boundingBox();
  await page.touchscreen.tap(b.x+b.width*.25,b.y+b.height*.2);
  assert.equal(strokes(await snapshot()).length,1,'A touch draws a dot');
  console.log('PASS wordless playback, eraser protection for stills and arrows, phone controls');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1000},offline:true,hasTouch:true});
    page.setDefaultTimeout(5500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await run(page);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e);process.exitCode=1; });
