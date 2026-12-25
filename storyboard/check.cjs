'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const config = JSON.parse(fs.readFileSync(path.join(__dirname,'wrangler.jsonc'),'utf8'));
assert.equal(config.name,'tokyo-film-storyboard');
assert.deepEqual(config.routes,[{pattern:'storyboard.tokyoinfilm.com',custom_domain:true}]);
assert.equal(config.workers_dev,false);
assert.equal(config.preview_urls,false);
assert.equal(config.assets.directory,'./dist');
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
