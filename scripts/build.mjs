import {readFile,writeFile,mkdir,readdir,rm,copyFile,lstat,stat} from 'node:fs/promises';
import {resolve,dirname,join,extname,relative,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..'),DIST=resolve(ROOT,'dist');
const arg=process.argv.find(x=>x.startsWith('--base='));
const base=arg?.slice(7)||process.env.BASE_PATH||'/re-shanghai/';
assert(/^\/[a-zA-Z0-9_/-]*\/$/.test(base),'Base must be an absolute slash-terminated path');
assert(dirname(DIST)===ROOT&&basename(DIST)==='dist','Only the generated dist directory may be replaced');
await rm(DIST,{recursive:true,force:true});await mkdir(DIST,{recursive:true});
let files=0,bytes=0;
async function copyTree(from,to){await mkdir(to,{recursive:true});for(const entry of await readdir(from,{withFileTypes:true})){const src=join(from,entry.name),dst=join(to,entry.name);assert(!(await lstat(src)).isSymbolicLink(),'No symlinks in the public artifact');if(entry.isDirectory())await copyTree(src,dst);else{let data=await readFile(src);if(extname(src)==='.pbf'&&data[0]===0x1f&&data[1]===0x8b)data=gunzipSync(data);await writeFile(dst,data);files++;bytes+=data.length;}}}
await copyTree(join(ROOT,'src'),join(DIST,'src'));await copyTree(join(ROOT,'public'),join(DIST,'public'));
let html=await readFile(join(ROOT,'index.html'),'utf8');html=html.replace('<head>','<head><base href="'+base+'">');
const canonical='https://tchesnokovva.github.io'+base;
html=html.replace('</head>','<link rel="canonical" href="'+canonical+'"><meta property="og:url" content="'+canonical+'"></head>');
await writeFile(join(DIST,'index.html'),html);await writeFile(join(DIST,'404.html'),html);await writeFile(join(DIST,'.nojekyll'),'');
// Static Pages cannot supply the local development server's custom empty-tile response.
// Emit every empty tile inside the exact bounds used by the sources. Raw zero-byte MVT is valid.
const manifest=JSON.parse(await readFile(join(ROOT,'public/spatial/v2/manifest.json'),'utf8'));
const tileX=(lon,z)=>Math.floor((lon+180)/360*2**z),tileY=(lat,z)=>Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2**z);
let emptyTiles=0;
for(const [name,bounds,zmin,zmax] of [['buildings',manifest.current.bounds,12,14],['context',[120.3,30.25,123.65,32.4],8,12]]){
 for(let z=zmin;z<=zmax;z++)for(let x=tileX(bounds[0],z);x<=tileX(bounds[2],z);x++)for(let y=tileY(bounds[3],z);y<=tileY(bounds[1],z);y++){
  const file=join(DIST,'public/spatial/v2',name,String(z),String(x),y+'.pbf');
  try{await stat(file);}catch{await mkdir(dirname(file),{recursive:true});await writeFile(file,Buffer.alloc(0));emptyTiles++;}
 }
}
await writeFile(join(DIST,'build-info.json'),JSON.stringify({name:'RE:SHANGHAI',base,files,publicBytes:bytes,emptyTiles,format:'Static MVT payloads are uncompressed; no custom HTTP headers required.'},null,2));
assert(bytes<500*1024*1024,'Review asset size before publishing an unexpectedly large build');
console.log(JSON.stringify({base,files,bytes,emptyTiles,output:relative(ROOT,DIST)},null,2));
