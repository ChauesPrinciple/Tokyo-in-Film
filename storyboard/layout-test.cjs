const { chromium }=require('playwright');
const { pathToFileURL }=require("url");
const assert=require("node:assert/strict");
(async()=>{const b=await chromium.launch({channel:"chrome",headless:true,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
try{
 const p=await b.newPage({offline:true,serviceWorkers:'block'});p.setDefaultTimeout(4500);
 const btn=(name)=>p.getByRole("button",{name,exact:true});
 const snapshot=async(name)=>{await p.waitForTimeout(270);await p.screenshot({path:"review-"+name+".png"});console.log(name,await p.evaluate(()=>[document.body.scrollWidth,window.innerWidth,document.querySelector('main canvas')?.getBoundingClientRect().bottom]))};
 await p.goto(pathToFileURL('dist/index.html').href);await btn("Replace image").waitFor();
 for(const [width,height] of [[1440,960],[675,915],[390,850],[1024,768],[1280,800]]){await p.setViewportSize({width,height});await snapshot(width);}
 await btn("Annotate / Direct").click();await snapshot('tools');
 await btn("2. Full Storyboard (Cut List)").click();await snapshot('cuts');
 await btn("3. Wordless Animatic").click();await snapshot('play');
 await btn("1. Page Builder").click();await btn('Show layouts').click();await snapshot('presets');
 await btn('Build Your Own').click();await snapshot('own');
 await btn('Tutorial').click();for(let i=1;i<6;i++){await btn("Next").click();}await btn("Finish").click();await btn('Play').waitFor();console.log('PASS Tutorial');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
