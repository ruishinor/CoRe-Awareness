import { createSharedService } from './shared-service.js';
import { resolve, sep } from 'node:path';
import { realpathSync, mkdirSync, chmodSync, existsSync } from 'node:fs';

if(process.env.CORE_SHARED_ENABLED!=='1')throw Error('Shared sessions disabled. Set CORE_SHARED_ENABLED=1 explicitly.');
const key=process.env.CORE_SHARED_ENROLLMENT_KEY;
const dbPath=process.env.CORE_SHARED_DB;
if(!key||key.length<32||!dbPath||dbPath===':memory:')throw Error('Explicit enrollment key (32+ characters) and persistent database path required.');
const port=Number(process.env.CORE_SHARED_PORT??4174);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid loopback port');
const root=realpathSync('dist');
const db=resolve(dbPath);
if(db===root||db.startsWith(root+sep))throw Error('Database must not be inside the served dist directory.');
process.umask(0o077);
mkdirSync(resolve(db,'..'),{recursive:true,mode:0o700});
if(existsSync(db))chmodSync(db,0o600);
const origin='http://127.0.0.1:'+port;
const service=createSharedService({dbPath:db,enrollmentKey:key,origin,enabled:true});
const server=Bun.serve({hostname:'127.0.0.1',port,fetch:async req=>{
  const url=new URL(req.url);
  if(url.origin!==origin)return new Response('Untrusted host',{status:403});
  if(url.pathname.startsWith('/api/shared/'))return service.fetch(req);
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Not allowed',{status:405});
  const path=url.pathname==='/'||url.pathname==='/shared'?'index.html':url.pathname.slice(1);
  // Serve only built frontend artifacts. Never arbitrary project files.
  if(!['index.html','sw.js','manifest.webmanifest','icon.svg'].includes(path)&&!path.startsWith('assets/'))return new Response('Not found',{status:404});
  try{
    const actual=realpathSync(resolve(root,path));
    if(!actual.startsWith(root+sep))return new Response('Not found',{status:404});
    const file=Bun.file(actual);
    if(!await file.exists())return new Response('Not found',{status:404});
    return new Response(req.method==='HEAD'?null:file,{headers:{'Content-Type':file.type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'}});
  }catch{return new Response('Not found',{status:404});}
}});
console.log('Synthetic loopback pilot: '+origin+'/shared');
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{server.stop(true);service.close();process.exit(0);});
