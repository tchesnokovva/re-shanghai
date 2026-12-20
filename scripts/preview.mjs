import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname,join,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'../dist'),base='/re-shanghai/';
const port=Number(process.env.PORT||4175);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.geojson':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf','.pbf':'application/vnd.mapbox-vector-tile','.glb':'model/gltf-binary','.png':'image/png','.txt':'text/plain'};
http.createServer(async(req,res)=>{try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(path==='/re-shanghai'){res.writeHead(301,{Location:base});res.end();return;}if(!path.startsWith(base)){res.writeHead(404);res.end('Not found');return;}const file=resolve(ROOT,path.slice(base.length)||'index.html');if(!file.startsWith(ROOT+sep)){res.writeHead(403);res.end();return;}const info=await stat(file);if(!info.isFile())throw Error('not a file');const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(body);}catch{res.writeHead(404);res.end('Not found');}}).listen(port,'127.0.0.1',()=>console.log('Production preview: http://127.0.0.1:'+port+base));
