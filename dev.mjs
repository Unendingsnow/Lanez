import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve,extname,sep } from 'node:path';
import handler from './api/schedule.js';
const dir=resolve('public');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/api/schedule'){
    res.status=n=>{res.statusCode=n;return res;};
    res.json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));};
    return handler(req,res);
  }
  try{
    const file=resolve(dir,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(dir+sep))throw Error();
    const body=await readFile(file);res.setHeader('Content-Type',mime[extname(file)]??'application/octet-stream');res.end(body);
  }catch{res.writeHead(404).end('Not Found');}
}).listen(Number(process.env.PORT??4173),'127.0.0.1',()=>console.log('Lanez: http://127.0.0.1:'+(process.env.PORT??4173)));
