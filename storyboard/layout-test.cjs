const { chromium }=require('playwright');
const { pathToFileURL }=require("url");
const assert=require("node:assert/strict");
(async()=>{const b=await chromium.launch({channel:"chrome",headless:true,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
 const p=await b.newPage({offline:true,serviceWorkers:'block',hasTouch:true});p.setDefaultTimeout(4500);
 const btn=(name)=>p.getByRole("button",{name,exact:true});
 const snapshot=async(name)=>{await p.waitForTimeout(270);await p.screenshot({path:"review-"+name+".png"});console.log(name,await p.evaluate(()=>[document.body.scrollWidth,window.innerWidth,document.querySelector('main canvas')?.getBoundingClientRect().bottom]))};
 const entry=pathToFileURL('dist/index.html').href;
 const sizes=[[1440,960],[675,915],[390,850],[1024,768],[1280,800],[320,800],[768,1024]];
 await p.goto(entry);
 await p.getByRole('heading',{name:'Shot Sequences'}).waitFor();
 assert.ok(await p.evaluate(async()=>{
   await document.fonts.ready;
   const fonts=[...document.fonts].filter(font=>font.status==='loaded').map(font=>font.family.toLowerCase());
   return fonts.includes('cinzel')&&fonts.includes('inter');
 }),'offline fonts');
 const dialog=p.getByRole('dialog');
 const preview=btn('Preview Dialogue Montage (6-Panel)');
 const images=p.locator('.sequenceCard img.storySheet');
 assert.equal(await images.count(),10);
 // Scroll lazy images into view before capturing the entire gallery.
 for(const image of await images.all()){
   await image.scrollIntoViewIfNeeded();
   await image.evaluate(img=>img.decode());
 }
 for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>window.scrollTo(0,0));
   await snapshot('start-'+width);
   assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1),'gallery overflow '+width);
   if(width===1440 || width===390)await p.screenshot({path:'review-gallery-'+width+'.png',fullPage:true});
   if(width<=768)await preview.tap();else await preview.click();
   await dialog.locator('img').evaluate(img=>img.decode());
   assert.ok(await dialog.evaluate(el=>{
     const box=el.getBoundingClientRect(), art=el.querySelector('img').getBoundingClientRect();
     return box.left>=-1 && box.right<=innerWidth+1 && el.scrollWidth<=el.clientWidth+1 &&
       art.width>0 && art.height>0 && art.left>=box.left-1 && art.right<=box.right+1 &&
       document.documentElement.scrollWidth<=innerWidth+1;
   }),'expanded preview overflow '+width);
   if([320,390,768,1440].includes(width))await snapshot('preview-'+width);
   if(width<=768)await btn('Close preview').tap();else await p.keyboard.press('Escape');
   await dialog.waitFor({state:'hidden'});
 }
 console.log('PASS gallery and expanded preview at seven screen sizes with touch and keyboard controls');
 await btn('Open Last Train example').click();await btn("Replace image").waitFor();
 for(const [width,height] of [[1440,960],[675,915],[390,850],[1024,768],[1280,800]]){await p.setViewportSize({width,height});await snapshot(width);}
 await btn("Annotate / Direct").click();await snapshot('tools');
 await btn("2. Full Storyboard (Cut List)").click();await snapshot('cuts');
 await btn("3. Wordless Animatic").click();await snapshot('play');
 await btn("1. Page Builder").click();await btn('Show layouts').click();await snapshot('presets');
 await btn('Build Your Own').click();await snapshot('own');
 await btn('Tutorial').click();for(let i=1;i<6;i++){await btn("Next").click();}await btn("Finish").click();await btn('Play').waitFor();console.log('PASS Tutorial');
 await p.goto(entry+'#dark');await p.reload();await btn('Build Your Own').waitFor();await snapshot('dark');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
