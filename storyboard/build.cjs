'use strict';
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const src = file => path.resolve(__dirname,file);
// The editor travels as a single file, including the display faces and both
// seigaiha tiles shared with the Tokyo Day Planner.
const faces = ['cinzel','inter'].map(name => {
  const dir = path.dirname(require.resolve('@fontsource-variable/'+name+'/package.json'));
  const bytes = fs.readFileSync(path.join(dir, 'files', name+'-latin-wght-normal.woff2'));
  const license = fs.readFileSync(path.join(dir,'LICENSE'),'utf8');
  return '/* '+license.replaceAll('*/','* /')+' */\n@font-face{font-family:'+name+';font-display:swap;font-weight:'+
    (name==='inter'?'100 900':'400 900')+';src:url(data:font/woff2;base64,'+bytes.toString('base64')+') format("woff2")}';
}).join('\n');
const style = ['studio.css','simulator.css','sketch.css','production.css'].map(file=>fs.readFileSync(src(file),'utf8')).join('\n').replace(/url\((seigaiha-(?:48|96)\.svg)\)/g,
  (_,file) => 'url(data:image/svg+xml;base64,'+fs.readFileSync(src(file)).toString('base64')+')');
const webp = file => 'data:image/webp;base64,'+fs.readFileSync(src(file)).toString('base64');
const example = webp('crossing.webp');
const sequences = ['estab','srs','kule','koma','slash','ozu','match','push','walk','talk'];
const sequenceArt = Object.fromEntries(sequences.map(id=>[id,webp('examples/'+id+'.webp')]));
const bundle = esbuild.buildSync({
  absWorkingDir:__dirname, entryPoints:['main.tsx'], bundle:true,
  jsx:'automatic', platform:'browser',
  define:{'process.env.NODE_ENV':'"production"',
    __CROSSING__:JSON.stringify(example),
    __SEQUENCE_ART__:JSON.stringify(sequenceArt)},
  target:'es2022', write:false, minify:true, legalComments:'inline'
}).outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="7" fill="#18191c"/><path fill="white" d="M6 6H34L30 16H6ZM6 19H19L13 34H6Z"/><path fill="#f02b48" d="M22 19H34V34H16Z"/></svg>';
const title='Manga Storyboard Builder | Tokyo in Film';
const description='Choose a shot sequence, add your images and plan camera moves. Play the cuts as an animatic and save the storyboard on your device.';
const render = (css,js,share='') => [
  '<!doctype html><html lang="en"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
  '<title>'+title+'</title>',
  '<meta name="description" content="'+description+'">',
  share,
  '<link rel="icon" href="data:image/svg+xml,'+encodeURIComponent(logo)+'">',
  css,
  '</head><body><div id="r"></div><noscript>Enable JavaScript to edit this storyboard.</noscript>',
  js+'</body></html>'
].join('\n').replace(/\r?\n/g,'\r\n');
const css=faces+'\n'+style;
const html=render('<style>'+css+'</style>','<script>'+bundle+'</script>');
fs.mkdirSync(src('dist'),{recursive:true});
fs.writeFileSync(src('dist/index.html'),html);
console.log('Built dist/index.html ('+Buffer.byteLength(html)+' bytes)');
require('./web-build.cjs')({logo,title,description,css,bundle,example,sequenceArt,render})
  .catch(e=>{console.error(e);process.exitCode=1});
