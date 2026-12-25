const { chromium }=require('playwright');
const { pathToFileURL }=require("url");
const assert=require("node:assert/strict");
(async()=>{const b=await chromium.launch({channel:"chrome",headless:true,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
 const p=await b.newPage({offline:true,serviceWorkers:'block'});p.setDefaultTimeout(4500);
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
 for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await snapshot('start-'+width);
   assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1),'gallery overflow '+width);
 }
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
