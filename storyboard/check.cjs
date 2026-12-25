'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const config = JSON.parse(fs.readFileSync(path.join(__dirname,'wrangler.jsonc'),'utf8'));
assert.equal(config.name,'tokyo-film-storyboard');
assert.deepEqual(config.routes,[{pattern:'storyboard.tokyoinfilm.com',custom_domain:true}]);
assert.equal(config.workers_dev,false);
assert.equal(config.preview_urls,false);
assert.equal(config.assets.directory,'./site');
const dist = path.join(__dirname,'dist');
assert.deepEqual(fs.readdirSync(dist),['index.html'],'Only the standalone editor belongs in dist/');
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]+?)<\/script>/gi)];
assert.equal(scripts.length,1);
assert.ok(!/<script[^>]*\bsrc=|<link[^>]*rel="stylesheet"|@import\s/i.test(html));
assert.ok(html.includes('<div id="r"></div>'));
assert.equal((html.match(/data:font\/woff2;base64,/g)||[]).length,2);
for(const size of [48,96]){
  const tile=fs.readFileSync(path.join(__dirname,'seigaiha-'+size+'.svg'));
  assert.ok(html.includes('data:image/svg+xml;base64,'+tile.toString('base64')));
}
new (require('node:vm').Script)(scripts[0][1]);
for(const label of ['Shot Sequences','Page Builder','Wordless Animatic','Save JSON','Tutorial','Full Storyboard'])assert.ok(scripts[0][1].includes(label),label);
console.log('Verified standalone bundle, editor, export and playback entry points.');
const site=path.join(__dirname,'site');
const expected=['_headers','favicon.ico','index.html'];
const web=fs.readFileSync(path.join(site,'index.html'),'utf8');
assert.ok(web.length<4096&&!web.includes('<script>')&&!web.includes('<style>'));
const headers=fs.readFileSync(path.join(site,'_headers'),'utf8');
for(const name of ['Strict-Transport-Security','Content-Security-Policy','X-Frame-Options','X-Content-Type-Options','Permissions-Policy','Referrer-Policy'])assert.ok(headers.includes(name+': '),name);
for(const key of ['og:image','og:title','twitter:image','twitter:card'])assert.ok(web.includes('"'+key+'"'));
const paths=fs.readdirSync(site);
for(const [name,ext] of Object.entries({editor:'js',studio:'css',crossing:'webp','last-train':'jpg'})){
  const file=paths.find(f=>f.startsWith(name+'-')&&f.endsWith('.'+ext));
  const bytes=fs.readFileSync(path.join(site,file));
  const hash=require('node:crypto').createHash('sha256').update(bytes).digest('hex').slice(0,16);
  assert.equal(file,name+'-'+hash+'.'+ext);
  assert.ok(headers.includes('/'+name+'-*.'+ext+'\n  Cache-Control: public, max-age=31536000, immutable'));
  if(name==='editor')new (require('node:vm').Script)(bytes.toString());
  if(name==='crossing')assert.ok(fs.readFileSync(path.join(site,paths.find(f=>f.endsWith('.js'))),'utf8').includes('/'+file));
  else assert.ok(web.includes('/'+file));
  expected.push(file);
}
assert.deepEqual(paths.sort(),expected.sort());
assert.equal(fs.readFileSync(path.join(site,'favicon.ico')).readUInt16LE(2),1);
console.log('Verified the production shell, security policy, versioned assets and social preview.');
