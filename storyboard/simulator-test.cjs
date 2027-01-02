'use strict';
// node simulator-test.cjs [path/to/Tokyo-in-Film-v36.html] after npm run build.
// Optional second app runs offline and supplies real downloads from all seven maps.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const sharp = require('sharp');
const {chromium} = require('playwright');
const entry = path.resolve(__dirname, 'dist/index.html');
const versions = ['onnazaka-01', 'suga-walk-01', 'yotsuya-01', 'kukyo-01', 'suzume-01', 'sky-01', 'ginza-01'];
const places = ['Chiyoda', 'Suga Shrine', 'Yotsuya Station', 'Kukyo Hall', 'Hijiri Bridge', 'Shibuya', 'Ginza'];
const ginza = {version:'ginza-01',view:6,camera:[15.3,0,-25,1.62,-157,15,17,0],guide:'2.39',
  kaiju:{joints:[],rotation:0,frame:0,rate:1,mode:'Stride',z:127,height:50},
  origin:[139.763252675,35.6725214,0],gridBearing:131.703,
  fields:['right_m','base_m','northwest_m','eye_m','pan_deg','tilt_deg','horizontal_fov_deg','radius_m'],
  layers:[true,false,true,true,false,false,true,true,true,true,true,true],aperture:5.6,
  equivalent35mm:120.4,focusMeters:'infinity',note:'Hold at the crossing.'};

async function run() {
  const browser = await chromium.launch({channel:'chrome',args:['--disable-background-networking','--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND']});
  try {
    const page = await browser.newPage({offline:true, acceptDownloads:true});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.setDefaultTimeout(9000);
    const button = name=>page.getByRole('button',{name,exact:true});
    const status = text=>page.getByRole('status').filter({hasText:text}).waitFor();
    const field = name=>page.getByLabel(name,{exact:true});
    const camera = field('Panel camera notes');
    const readLink = async()=>JSON.parse(Buffer.from((await field('Simulator link').inputValue()).split('#s=')[1],'base64').toString('ascii'));
    const shot = data=>({name:'shot.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
    const art = sharp({create:{width:320,height:180,channels:3,background:'#345678'}});
    const png = {name:'still.png',mimeType:'image/png',buffer:await art.png().toBuffer()};
    const jpeg = 'data:image/jpeg;base64,'+(await art.jpeg().toBuffer()).toString('base64');
    const choose = async files=>{
      const [picker] = await Promise.all([page.waitForEvent('filechooser'),button('Import Film Simulator shot').click()]);
      await picker.setFiles(files);
    };
    const save = async()=>{
      const [file] = await Promise.all([page.waitForEvent('download'),button('Save JSON').click()]);
      return JSON.parse(await fs.readFile(await file.path()));
    };
    await page.goto(pathToFileURL(entry).href);
    await button('Establishing to Eyeline').click();
    const role = await field('Shot size').inputValue();
    await choose([shot(ginza),png]);
    await status('imported with image');
    const notes = await camera.inputValue();
    for (const value of ['Ginza','Sukiyabashi','120.4 mm','2.39:1','1.62 m','Hold at the crossing.']) assert(notes.includes(value));
    assert.equal(await field('Shot size').inputValue(),role);
    const link = await readLink();
    assert.equal(link.note,undefined);
    assert.deepEqual(link.camera,ginza.camera);
    assert.equal(await button('Original').getAttribute('aria-pressed'),'true');
    await button('Undo').click();
    await button('Add image to panel 1').waitFor();
    assert.equal(await camera.inputValue(),'');
    await button('Redo').click();
    const board = await save();
    assert.equal(board.pages[0].tree.a.camn,notes);
    assert.equal(board.images[board.pages[0].tree.a.img],'data:image/png;base64,'+png.buffer.toString('base64'));
    console.log('PASS JSON + PNG in one undo step, original art and private note handling');

    const sheet = page.getByRole('img',{name:/^Manga page 1/});
    await button('Select panel 2').click();
    await sheet.evaluate((canvas,{json,base64})=>{
      const rect=canvas.getBoundingClientRect(),dataTransfer=new DataTransfer();
      dataTransfer.items.add(new File([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],'still.png',{type:'image/png'}));
      dataTransfer.items.add(new File([json],'shot.json',{type:'application/json'}));
      canvas.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,clientX:rect.x+rect.width*.55,clientY:rect.y+rect.height*.12,dataTransfer}));
    },{json:JSON.stringify({...ginza,view:5,shotSize:'Close-up',guide:'0'}),base64:png.buffer.toString('base64')});
    await status('Wako clock tower imported');
    assert.equal(await field('Shot size').inputValue(),'Close-Up');
    assert.match(await camera.inputValue(),/16:9/);
    assert.equal(await button('Select panel 1').getAttribute('aria-pressed'),'true');
    const prior = await camera.inputValue();
    await choose([shot({version:'other'}),png]);
    await status('Choose a Film Simulator shot');
    assert.equal(await camera.inputValue(),prior);
    await choose([shot(ginza),{...png,buffer:Buffer.from('corrupt')}]);
    await status('The shot image could not be read');
    assert.equal(await camera.inputValue(),prior);
    const hash = '#s='+Buffer.from(JSON.stringify({...link,view:8})).toString('base64');
    await field('Simulator link').fill(hash);
    await button('Use linked camera settings').click();
    await status('Railway underpass camera imported');
    await button('Replace image').waitFor();
    console.log('PASS targeted drop, explicit shot size, corrupt pair rejection and simulator link');

    const flight20={start:[-26.4,-8.97,-29.1,1.53,-22.9,-4.8,92,0],t:.34,guided:true};
    const sky={...ginza,version:'sky-01',view:36,filmMode:true,castVisible36:false,flight20:{...flight20,other:'excluded'}};
    await choose(shot(sky));
    await status('Jump to Scramble camera imported');
    const jump=await readLink();
    assert.equal(jump.filmMode,true);
    assert.equal(jump.castVisible36,false);
    assert.deepEqual(jump.flight20,flight20);
    console.log('PASS v36 film mode, cast and guided descent link');

    const set={version:'set-01',takes:[
      {n:2,label:'Mullion',shot:{...ginza,view:7},jpeg},
      {n:5,label:'On the deck',shot:{...ginza,version:'sky-01',view:13},jpeg}
    ]};
    await page.setViewportSize({width:320,height:650});
    await button('Select panel 2').click();
    await choose(shot(set));
    await field('Approved take').selectOption('1');
    assert(await page.getByRole('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth));
    await button('Import take').click();
    await status('Take 5');
    assert.match(await camera.inputValue(),/Shibuya.*On the deck/);
    assert(Object.values((await save()).images).includes(jpeg));
    await choose(shot(set));
    assert.equal(await page.getByRole('checkbox',{name:/Replace this panel/}).isChecked(),false);
    await button('Cancel').click();
    assert.match(await camera.inputValue(),/On the deck/);
    await button('2. Full Storyboard (Cut List)').click();
    assert.match(await field('Camera, cut 2').inputValue(),/On the deck/);
    await button('1. Page Builder').click();
    console.log('PASS 320px take picker, preview, cancel, Cut List integration');

    if (process.argv[2]) {
      const sim = await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:800,height:720}});
      await sim.goto(pathToFileURL(path.resolve(process.argv[2])).href+'#chiyoda');
      for (const [i,version] of versions.entries()) {
        if (i) await sim.selectOption('#loc7',String(i));
        await sim.waitForFunction(n=>document.querySelector('#opening')?.hidden && document.querySelector('#loc7')?.value===String(n) && document.body.dataset.renderer==='webgl',i,{timeout:55000});
        const [file] = await Promise.all([sim.waitForEvent('download'),sim.evaluate(()=>document.querySelector('#save').click())]);
        const data = JSON.parse(await fs.readFile(await file.path()));
        assert.equal(data.version,version);
        await choose(shot(data));
        await status(places[i]+' ·');
        const saved=await readLink();
        const {note,savedAt,...shareable}=data;
        assert.deepEqual(saved,shareable);
        console.log('PASS simulator export and link round trip',version);
      }
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
