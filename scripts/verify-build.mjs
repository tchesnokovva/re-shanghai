import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,dirname,join,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..'),DIST=join(ROOT,'dist');
const html=await readFile(join(DIST,'index.html'),'utf8');assert(html.includes('<base href="/re-shanghai/">'));
for(const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)){if(url.startsWith('http')||url.startsWith('#')||url==='/re-shanghai/')continue;assert((await stat(resolve(DIST,url))).isFile(),'Missing HTML asset '+url);}
let tiles=0,empty=0;async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p);else if(extname(p)==='.pbf'){const b=await readFile(p);assert(!(b[0]===0x1f&&b[1]===0x8b),'Compressed tile would depend on unavailable custom headers');tiles++;if(!b.length)empty++;}}}await walk(DIST);
for(const name of ['src/fonts.css','src/app.js','src/city-scene.js','src/architecture-study.js']){const text=await readFile(join(DIST,name),'utf8');assert(!/["'`(]\/public\//.test(text),'Root-absolute asset path in '+name);}
assert(tiles>2000&&empty>0);console.log('PASS production base, HTML resources, raw MVT headers and '+tiles+' total tiles ('+empty+' empty)');
