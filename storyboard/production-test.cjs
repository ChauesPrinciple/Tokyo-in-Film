// Run after npm run build. Requires Chrome, Playwright, ffprobe and ffmpeg.
'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const file = pathToFileURL(path.resolve(__dirname,process.argv[2] || 'dist/index.html')).href;
const sizes = { manga:[1280,720], '16:9':[1280,720], '2.39:1':[1280,536], '4:3':[960,720] };

async function open(browser, fallback=false) {
  const page = await browser.newPage({offline:true,viewport:{width:1280,height:900},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7000);
  await page.addInitScript(forceRecorder=>{
    window.print = ()=>{ window.printed = !!document.querySelector('.printProject'); };
    window.tones=[];
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){
      window.tones.push(this.frequency.value);
      return start.apply(this,args);
    };
    if(forceRecorder) Object.defineProperty(window,'VideoEncoder',{value:undefined});
  },fallback);
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=name=>button(name).click();
  const label=name=>page.getByLabel(name,{exact:true});
  const download=async name=>{
    const [d]=await Promise.all([page.waitForEvent('download',{timeout:30000}),click(name)]);
    assert.equal(await d.failure(),null);
    return d;
  };
  const close=async()=>{await page.close();assert.deepEqual(errors,[]);};
  await page.goto(file);
  await click('Open Last Train example');
  await button('Duplicate').waitFor();
  return {page,button,click,label,download,close};
}

// Hold the print dialog open to check the actual print surface, then dispatch
// afterprint as the browser would when the user finishes or cancels.
async function sheets({page,click},cuts){
  await page.evaluate(()=>{window.printed=false;});
  await click(cuts?'Print / Save as PDF':'Print pages / Save as PDF');
  await page.waitForFunction(()=>window.printed);
  await page.emulateMedia({media:'print'});
  assert.ok(await page.locator('#r').isHidden());
  const root=page.locator('.printProject');
  assert.ok(await root.isVisible());
  assert.deepEqual(await root.locator('h1').allTextContents(),['Last Train','Last Train']);
  const sheets=await root.locator('section').evaluateAll(nodes=>nodes.map(n=>({
    dimensions:[...n.querySelectorAll('canvas')].map(c=>[c.width,c.height]),
    after:getComputedStyle(n).breakAfter
  })));
  assert.deepEqual(sheets.map(s=>s.after),['page','auto']);
  assert.deepEqual(sheets.map(s=>s.dimensions.length),cuts?[6,1]:[1,1]);
  if(cuts){
    assert.ok(sheets.every(s=>s.dimensions.every(([w,h])=>w===960&&h===Math.round(960/2.39))));
    assert.match(await root.locator('article').first().textContent(),/Actor Turn/);
  }else assert.ok(sheets.every(s=>s.dimensions[0][0]<s.dimensions[0][1]));
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  await page.emulateMedia({media:'screen'});
  assert.equal(await root.count(),0);
  assert.ok(await page.locator('#r').isVisible());
}

async function handoff(browser) {
  const ui=await open(browser), {page,click,button,label,download}=ui;
  await click('Duplicate');
  await sheets(ui,false);
  await click('2. Full Storyboard (Cut List)');
  const format=label('Frame format');
  assert.equal(await format.inputValue(),'manga');
  async function frame(mode,height) {
    await format.selectOption(mode);
    await page.waitForFunction(h=>{
      const cuts=[...document.querySelectorAll('.cutGrid canvas')];
      return cuts.length===8 && cuts.every(c=>c.width===640&&c.height===h&&
        c.getContext('2d').getImageData(1,1,1,1).data[3]===255);
    },height);
    return page.locator('.cutGrid canvas').nth(1).evaluate(c=>
      Array.from(c.getContext('2d').getImageData(1,1,1,1).data));
  }
  const manga=await frame('manga',360);
  await frame('4:3',480);
  const wide=await frame('16:9',360);
  assert.notDeepEqual(wide,manga,'A narrow panel should fill the rectangular frame');
  await frame('2.39:1',268);
  assert.deepEqual(await frame('manga',360),manga);
  await frame('2.39:1',268);
  await click('Move cut 2 earlier');
  await button('Skip').last().click();
  await label('Action, cut 1').fill('She turns, "Wait."\nThen stops.');
  await label('Audio, cut 1').fill(' =1+1');
  await label('Camera, cut 1').fill('35 mm, handheld');
  const d=await download('Shot list CSV');
  assert.match(d.suggestedFilename(),/shot-list\.csv$/);
  const csv=await fs.readFile(await d.path(),'utf8');
  assert.ok(csv.startsWith('\uFEFF"Cut","Page","Panel","Shot Size","Seconds","Action","Audio","Camera","Arrows"\r\n'));
  const rows=csv.trimEnd().split('\r\n').slice(1);
  assert.equal(rows.length,7);
  assert.equal(rows[0],'"1","1","2","Medium","1.8","She turns, ""Wait.""\nThen stops.","\' =1+1","35 mm, handheld","Actor Turn"');
  assert.ok(rows[6].startsWith('"7","2","3"'));
  await sheets(ui,true);
  const project=await download('Save JSON');
  assert.equal(JSON.parse(await fs.readFile(await project.path(),'utf8')).frame,'2.39:1');
  for(let i=0;i<7;i++) await button('Skip').first().click();
  for(const name of ['Print / Save as PDF','Shot list CSV','Download Storyboard PNG']) assert.ok(await button(name).isDisabled());
  await click('3. Wordless Animatic');
  assert.equal(await button('Export WebM').count(),0);
  await ui.close();
  console.log('PASS frame dimensions, restored shape, JSON preference, print pages, six-up cut sheets, CSV escaping, order and skips');
}

async function timing({page,label,button,click}) {
  const canvas=page.locator('.projection canvas');
  assert.equal(await label('Frame format').inputValue(),'2.39:1');
  for(const mode of ['manga','4:3','16:9','2.39:1']){
    await label('Frame format').selectOption(mode);
    assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),sizes[mode]);
    assert.equal(await button('Fill the frame').isVisible(),mode==='manga');
  }
  const rail=label('Timeline');
  await click('Go to cut 2');
  assert.equal(Number(await rail.inputValue()),.4);
  assert.equal(await button('Go to cut 2').getAttribute('aria-current'),'true');
  const digest=()=>canvas.evaluate(c=>c.toDataURL('image/webp',.6));
  const bare=await digest();
  await click('Show movement arrows');
  assert.ok((await digest())!==bare,'Movement arrow is visible in scope framing');
  await click('Show movement arrows');
  assert.ok((await digest())===bare,'Movement arrow toggle restores the image');
  await rail.fill('1.55');
  assert.equal(await button('Go to cut 4').getAttribute('aria-current'),'true');
  const track=page.locator('.timeTrack');
  const widths=await track.locator('.timeCut').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));
  assert.ok(Math.abs(widths[1]/widths[0]-1.5)<.03,'Timeline widths reflect durations');
  const edge=label('Duration of cut 1');
  await edge.scrollIntoViewIfNeeded();
  const {x,y,width,height}=await edge.boundingBox();
  const px=(await track.boundingBox()).width / Number(await rail.getAttribute('max'));
  await page.mouse.move(x+width/2,y+height/2);
  await page.mouse.down();
  await page.mouse.move(x+width/2+.2*px,y+height/2,{steps:5});
  await page.mouse.up();
  assert.equal(await edge.getAttribute('aria-valuenow'),'0.6');
  await edge.press('ArrowLeft');
  assert.equal(await edge.getAttribute('aria-valuenow'),'0.5');
  assert.equal(Number(await rail.getAttribute('max')),2);
  assert.deepEqual(await page.evaluate(()=>window.tones),[]);
  await click('Go to cut 1');
  await click('Cut click');
  await click('Play');
  await button('Pause').waitFor();
  await button('Play').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.tones),[800,800,800]);
  await click('Cut click');
  await click('Go to cut 3');
  await click('Play');
  await button('Pause').waitFor();
  await button('Play').waitFor();
  assert.equal(await page.evaluate(()=>window.tones.length),3,'Click turns off');
  console.log('PASS Animatic formats, arrows, seek, proportional timing, drag, keyboard timing and optional cut click');
}

async function verifyMovie(download,fallback) {
  assert.match(download.suggestedFilename(),/animatic\.webm$/);
  const filename=await download.path();
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',filename]));
  assert.equal(probe.streams.length,1,'Silent video only');
  const [s]=probe.streams;
  assert.equal(s.codec_type,'video');
  assert.ok(['vp8','vp9'].includes(s.codec_name));
  assert.deepEqual([s.width,s.height],[1280,536]);
  const count=Number(s.nb_read_frames);
  if(!fallback){
    assert.equal(count,48);
    assert.equal(s.r_frame_rate,'24/1');
    assert.ok(Math.abs(Number(probe.format.duration)-2)<.01);
  } else assert.ok(count>10,'Recorder produced too few frames');
  // Decode every frame. The four stills must transition in sequence.
  const raw=execFileSync('ffmpeg',['-v','error','-i',filename,'-vf','scale=16:9,format=gray','-fps_mode','passthrough','-f','rawvideo','-']);
  assert.equal(raw.length,count*144);
  const transitions=[];
  for(let n=1;n<count;n++){
    let delta=0;
    for(let j=0;j<144;j++) delta+=Math.abs(raw[n*144+j]-raw[(n-1)*144+j]);
    if(delta>144*7) transitions.push(n);
  }
  if(!fallback) assert.deepEqual(transitions,[12,26,36],'Cumulative frame boundaries');
  else assert.equal(transitions.length,3,'All four cuts appear in the recording');
  console.log('PASS',fallback?'MediaRecorder':'VideoEncoder',s.codec_name,count,'decoded frames, transitions at',transitions);
}

async function movie(browser,fallback){
  const ui=await open(browser,fallback);
  const {page,label,click,download}=ui;
  await click('2. Full Storyboard (Cut List)');
  await label('Frame format').selectOption('2.39:1');
  for(const [i,d] of [.4,.6,.4,.5].entries()) await label('Seconds, cut '+(i+1)).fill(String(d));
  await click('3. Wordless Animatic');
  if(!fallback) await timing(ui);
  else {
    await click('Export WebM');
    await page.getByRole('button',{name:/^Cancel export/}).click();
    await ui.button('Export WebM').waitFor();
  }
  await verifyMovie(await download('Export WebM'),fallback);
  await ui.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    await handoff(browser);
    await movie(browser,false);
    await movie(browser,true);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
