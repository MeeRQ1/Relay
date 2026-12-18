import http from 'node:http';
import {readFileSync} from 'node:fs';
import {requestGoogle} from './google.js';

const files = new Map([['/','text/html'],['/app.js','text/javascript'],['/style.css','text/css']].map(([path,type]) =>
  [path,[type,readFileSync(new URL(path==='/'?'./index.html':'.'+path,import.meta.url))]]));
let busy = false;
http.createServer(async (req,res) => {
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cache-Control','no-store');
  const send = (code,body,type='text/plain') => {
    res.writeHead(code,{'Content-Type':type+'; charset=utf-8'});
    res.end(body);
  };
  if(req.method!=='GET') return send(405,'GET only');
  if(!req.url.startsWith('/') || req.url.startsWith('//')) return send(400,'Invalid path');
  let url; try { url = new URL(req.url,'http://localhost'); } catch { return send(400,'Invalid path'); }
  const file = files.get(url.pathname);
  if(file) return send(200,file[1],file[0]);
  if(url.pathname!=='/google') return send(404,'Not found');
  const q = (url.searchParams.get('q') || '').trim();
  if(q.length>300) return send(400,'Query too long');
  if(busy) return send(429,'Proxy busy');
  busy = true;
  try {
    send(200,JSON.stringify(await requestGoogle(q)),'application/json');
  } catch {
    send(502,'Google unavailable');
  } finally { busy = false; }
}).listen(process.env.PORT || 3000,process.env.HOST || '127.0.0.1');
