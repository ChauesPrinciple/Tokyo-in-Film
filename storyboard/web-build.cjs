'use strict';
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// The link card reuses the three Last Train panels from the gallery banner.
async function images(logo,sheet){
  const png=await sharp(Buffer.from(logo)).resize(64,64).png().toBuffer();
  const header=Buffer.alloc(22);
  header.writeUInt16LE(1,2);
  header.writeUInt16LE(1,4);
  header[6]=header[7]=64;
  header.writeUInt16LE(1,10);
  header.writeUInt16LE(32,12);
  header.writeUInt32LE(png.length,14);
  header.writeUInt32LE(header.length,18);
  const ico=Buffer.concat([header,png]);
  const frames=await Promise.all([0,1,3].map(async(i,n)=>({
    input:await sharp(sheet).extract({left:8+627*(i%2),top:8+627*Math.floor(i/2),width:610,height:610})
      .resize(390,450,{fit:'cover'}).png().toBuffer(),
    left:7+n*398,top:7
  })));
  const type=Buffer.from('<svg width="1200" height="170" xmlns="http://www.w3.org/2000/svg">'+
    '<text x="156" y="56" font-family="serif" font-size="30" font-weight="bold" letter-spacing="6" fill="#ff8395">TOKYO IN FILM</text>'+
    '<text x="153" y="126" font-family="sans-serif" font-size="59" font-weight="bold" fill="white">Manga Storyboard Builder</text></svg>');
  const mark=await sharp(Buffer.from(logo)).resize(102,102).png().toBuffer();
  const preview=await sharp({create:{width:1200,height:630,channels:3,background:'#141317'}})
    .composite([...frames,{input:mark,top:494,left:30},{input:type,top:460,left:0}])
    .jpeg({quality:88,mozjpeg:true}).toBuffer();
  return {ico,preview};
}

module.exports = async function webBuild({logo,title,description,css,bundle,example,sequenceArt,render}){
  const base='https://storyboard.tokyoinfilm.com/';
  const site=path.join(__dirname,'site');
  const files=new Map();
  const immutable=[];
  function asset(name,ext,bytes){
    const hash=crypto.createHash('sha256').update(bytes).digest('hex').slice(0,16);
    const file=name+'-'+hash+'.'+ext;
    files.set(file,bytes);
    immutable.push('/'+file+'\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable');
    return '/'+file;
  }
  const art=fs.readFileSync(path.join(__dirname,'crossing.webp'));
  // Only the banner needs a thumbnail. The editor still crops the four
  // 610px panels from the original sheet when someone opens the example.
  const thumb=await sharp(art).resize({width:800,withoutEnlargement:true})
    .sharpen({sigma:0.65,m1:1,m2:1.4,x1:2,y2:16,y3:24})
    .webp({quality:72,effort:6,smartSubsample:true}).toBuffer();
  css+='\n.stripArt{--preview-art:url("'+asset('banner','webp',thumb)+'")}\n';
  const {ico,preview}=await images(logo,art);
  const picture=base+asset('last-train','jpg',preview).slice(1);
  if(!bundle.includes(example))throw Error('Missing example artwork in editor');
  bundle=bundle.replaceAll(example,asset('crossing','webp',art));
  for(const [id,data] of Object.entries(sequenceArt)){
    if(!bundle.includes(data))throw Error('Missing sequence artwork in editor: '+id);
    const bytes=Buffer.from(data.split(',')[1],'base64');
    bundle=bundle.replaceAll(data,asset('panel-'+id,'webp',bytes));
  }
  const script=asset('editor','js',bundle);
  const style=asset('studio','css',css);
  const meta={
    'og:type':'website','og:site_name':'Tokyo in Film','og:url':base,'og:title':title,
    'og:description':description,'og:image':picture,'og:image:type':'image/jpeg',
    'og:image:width':'1200','og:image:height':'630',
    'og:image:alt':'Last Train in three manga panels, from a railway crossing to a close-up of an eye.',
    'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,
    'twitter:image':picture
  };
  meta['twitter:image:alt']=meta['og:image:alt'];
  const share=['<link rel="canonical" href="'+base+'">',...Object.entries(meta).map(([key,value])=>
    '<meta '+(key.startsWith('twitter:')?'name':'property')+'="'+key+'" content="'+value+'">')].join('\n');
  const page=render('<link rel="stylesheet" href="'+style+'">','<script src="'+script+'"></script>',share);
  files.set('index.html',page);
  files.set('favicon.ico',ico);
  // Cloudflare also applies wildcard rules to 404s. Override no-store
  // only for the content hashes this build will actually publish.
  const defaults=fs.readFileSync(path.join(__dirname,'headers.txt'),'utf8').replaceAll('\r\n','\n').trimEnd();
  const headers=[defaults,...immutable.sort()].join('\n\n')+'\n';
  if(headers.split('\n\n').length>100)throw Error('Too many Cloudflare header rules');
  files.set('_headers',headers);
  fs.mkdirSync(site,{recursive:true});
  for(const file of fs.readdirSync(site)){
    if(!files.has(file)){
      if(!/^(?:editor|studio|banner|crossing|last-train|panel-[a-z]+)-[a-f0-9]{16}\.(?:js|css|webp|jpg)$/.test(file))
        throw Error('Unexpected file in site/: '+file);
      fs.unlinkSync(path.join(site,file));
    }
  }
  for(const [file,bytes] of files)fs.writeFileSync(path.join(site,file),bytes);
  console.log('Built site/index.html ('+Buffer.byteLength(page)+' bytes) and versioned assets');
};
