import { Database } from 'bun:sqlite';
import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { isMapLatLng, normalizeSectorRing, sectorAreaKm2 } from '../src/utils/sectorGeoJson.ts';

const DAY=86400000, MAX_BODY=64*1024, MAX_OBJECTS=500, MAX_COMMANDS=5000, MAX_MEMBERS=20;
const TOKEN=()=>randomBytes(32).toString('base64url');
const hash=x=>createHash('sha256').update(x).digest('hex');
const same=(a,b)=>typeof a==='string'&&typeof b==='string'&&timingSafeEqual(Buffer.from(hash(a),'hex'),Buffer.from(hash(b),'hex'));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
const json=(v,status=200,headers={})=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
class Fault extends Error { constructor(status,message,details={}){super(message);this.status=status;this.details=details;} }
function need(ok,status=400,message='Invalid request'){if(!ok)throw new Fault(status,message);}
function record(x,keys){need(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k)));return x;}
function text(x,max=2000){need(typeof x==='string'&&x.trim().length>0&&x.length<=max);return x.trim();}
function choice(x,list){need(list.includes(x));return x;}
function revision(x){need(Number.isSafeInteger(x)&&x>=0);return x;}
function observed(x,now){need(x===null||(Number.isSafeInteger(x)&&x>=0&&x<=now+60000));return x;}
function canonical(x){if(Array.isArray(x))return x.map(canonical);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));return x;}
async function body(req){
  need(req.headers.get('content-type')?.split(';')[0]==='application/json',415,'Expected JSON');
  need(Number(req.headers.get('content-length')||0)<=MAX_BODY,413,'Request too large');
  const reader=req.body?.getReader();need(reader);
  let size=0;const chunks=[];
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;need(size<=MAX_BODY,413,'Request too large');chunks.push(value);}}
  finally{await reader.cancel().catch(()=>{});}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new Fault(400,'Malformed JSON');}
}
const markerTypes=['HAZARD','VICTIM','STAGING_AREA','MEDICAL','WATER','SUPPLY','RALLY'];
export function createSharedService({dbPath, enrollmentKey, now=Date.now, enabled=false, origin}){
  if(!enabled)return {fetch:async()=>json({error:'Shared sessions disabled'},404),close(){}};
  if(typeof enrollmentKey!=='string'||enrollmentKey.length<32||typeof dbPath!=='string'||!dbPath||dbPath===':memory:')throw Error('Pilot requires explicit enrollment key and durable database path');
  const db=new Database(dbPath,{create:true});
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL, password TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS tokens(digest TEXT PRIMARY KEY, actor TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,title TEXT NOT NULL,created INTEGER NOT NULL,active INTEGER NOT NULL,revision INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS members(session TEXT REFERENCES sessions(id) ON DELETE CASCADE,actor TEXT REFERENCES accounts(id) ON DELETE CASCADE,role TEXT NOT NULL CHECK(role IN ('coordinator','participant')),location_version INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(session,actor));
    CREATE TABLE IF NOT EXISTS invites(digest TEXT PRIMARY KEY,session TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS objects(session TEXT REFERENCES sessions(id) ON DELETE CASCADE,id TEXT,kind TEXT NOT NULL,actor TEXT NOT NULL,revision INTEGER NOT NULL,observed INTEGER,received INTEGER NOT NULL,data TEXT,PRIMARY KEY(session,id));
    CREATE TABLE IF NOT EXISTS receipts(session TEXT REFERENCES sessions(id) ON DELETE CASCADE,actor TEXT,command TEXT,digest TEXT NOT NULL,result TEXT NOT NULL,PRIMARY KEY(session,actor,command));
    CREATE TABLE IF NOT EXISTS events(session TEXT REFERENCES sessions(id) ON DELETE CASCADE,revision INTEGER,actor TEXT NOT NULL,kind TEXT NOT NULL,object_id TEXT NOT NULL,operation TEXT NOT NULL,received INTEGER NOT NULL,PRIMARY KEY(session,revision));
    CREATE TABLE IF NOT EXISTS locations(session TEXT,actor TEXT,lat REAL NOT NULL,lng REAL NOT NULL,accuracy REAL NOT NULL,observed INTEGER NOT NULL,received INTEGER NOT NULL,PRIMARY KEY(session,actor),FOREIGN KEY(session,actor) REFERENCES members(session,actor) ON DELETE CASCADE);`);
  const get=(sql,...args)=>db.query(sql).get(...args);
  const all=(sql,...args)=>db.query(sql).all(...args);
  const run=(sql,...args)=>db.query(sql).run(...args);
  const tx=fn=>db.transaction(fn).immediate();
  function cleanup(t){run('DELETE FROM sessions WHERE active<=? OR created<=?',t-7*DAY,t-30*DAY);run('DELETE FROM tokens WHERE expires<=?',t);run('DELETE FROM invites WHERE expires<=?',t);run('DELETE FROM locations WHERE observed<=?',t-60000);}
  function actor(req,t){const token=req.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith('core_shared='))?.slice(12);need(token&&/^[A-Za-z0-9_-]{43}$/.test(token),401,'Sign in required');const a=get('SELECT a.id,a.name FROM tokens t JOIN accounts a ON a.id=t.actor WHERE t.digest=? AND t.expires>?',hash(token),t);need(a,401,'Sign in required');return a;}
  function member(s,a){const m=get('SELECT * FROM members WHERE session=? AND actor=?',s,a);need(m,404,'Session unavailable');return m;}
  function coordinator(m){need(m.role==='coordinator',403,'Coordinator permission required');}
  function bump(s,t){run('UPDATE sessions SET revision=revision+1,active=? WHERE id=?',t,s);return get('SELECT revision FROM sessions WHERE id=?',s).revision;}
  function login(a,t){const token=TOKEN();run('DELETE FROM tokens WHERE actor=?',a.id);run('INSERT INTO tokens VALUES(?,?,?)',hash(token),a.id,t+DAY);return json({actor:a},200,{'Set-Cookie':'core_shared='+token+'; HttpOnly; SameSite=Strict; Path=/api/shared; Max-Age=86400'});}
  let authWindow=0,authCount=0;
  function limitAuth(t){if(t-authWindow>=60000){authWindow=t;authCount=0;}need(++authCount<=30,429,'Too many authentication attempts; retry later');}
  function snapshot(s,a,t){
    const m=member(s,a.id),session=get('SELECT id,title,revision,created,active FROM sessions WHERE id=?',s);
    const objects=all('SELECT id,kind,actor,revision,observed AS observedAt,received AS receivedAt,data FROM objects WHERE session=? AND data IS NOT NULL ORDER BY id',s).map(o=>({...o,data:JSON.parse(o.data)}));
    const members=all('SELECT m.actor AS id,a.name,m.role FROM members m JOIN accounts a ON a.id=m.actor WHERE m.session=? ORDER BY a.name',s);
    const locations=all('SELECT l.actor,a.name,l.lat,l.lng,l.accuracy,l.observed AS observedAt,l.received AS receivedAt FROM locations l JOIN accounts a ON a.id=l.actor WHERE l.session=? AND l.observed>?',s,t-60000);
    const events=all('SELECT revision,actor,kind,object_id AS objectId,operation,received AS receivedAt FROM events WHERE session=? ORDER BY revision DESC LIMIT 50',s);
    return {session,role:m.role,actor:a,objects,members,locations,events,locationVersion:m.location_version};
  }
  function command(s,a,p,t){
    const m=member(s,a.id);
    record(p,['commandId','objectId','expectedRevision','kind','operation','observedAt','payload']);
    need(uuid(p.commandId)&&uuid(p.objectId));revision(p.expectedRevision);
    const kind=choice(p.kind,['marker','sector','message']),op=choice(p.operation,['create','update','delete']);
    const digest=hash(JSON.stringify(canonical(p))),receipt=get('SELECT digest,result FROM receipts WHERE session=? AND actor=? AND command=?',s,a.id,p.commandId);
    if(receipt){need(receipt.digest===digest,409,'Command ID reused with different content');return JSON.parse(receipt.result);}
    need(get('SELECT count(*) AS n FROM receipts WHERE session=?',s).n<MAX_COMMANDS,409,'Session command limit reached');
    const old=get('SELECT * FROM objects WHERE session=? AND id=?',s,p.objectId);
    if(op==='create'){need(!old&&p.expectedRevision===0,409,'Object already exists or was deleted');need(get('SELECT count(*) AS n FROM objects WHERE session=?',s).n<MAX_OBJECTS,409,'Session object limit reached');}
    else{need(old&&old.data!==null&&old.kind===kind,404,'Object unavailable');if(old.revision!==p.expectedRevision)throw new Fault(409,'Object changed; refresh and resolve',{currentRevision:old.revision});}
    if(kind==='sector'||op==='delete')coordinator(m);
    if(op==='update'&&kind==='marker')need(m.role==='coordinator'||old.actor===a.id,403,'Only the author or coordinator may edit');
    need(kind!=='message'||op!=='update',400,'Messages cannot be edited');
    let data=null,at=observed(p.observedAt,t);
    if(op==='delete'){need(p.payload===null&&p.observedAt===null);}
    else if(kind==='marker'){
      const q=record(p.payload,['type','latitude','longitude','remarks','priority']);
      need(typeof q.latitude==='number'&&typeof q.longitude==='number'&&isMapLatLng(q.latitude,q.longitude));
      data={id:p.objectId,type:choice(q.type,markerTypes),latitude:q.latitude,longitude:q.longitude,remarks:text(q.remarks),priority:choice(q.priority,['CRITICAL','HIGH','ROUTINE']),createdBy:old?.actor??a.id,timestamp:at??t};
    }else if(kind==='sector'){
      const q=record(p.payload,['name','status','coordinates','assignedTeam','priority','notes']);
      let coordinates;try{coordinates=normalizeSectorRing(q.coordinates);}catch{throw new Fault(400,'Invalid sector geometry');}
      data={id:p.objectId,name:text(q.name,120),status:choice(q.status,['cleared','in_progress','unsearched']),coordinates,areaKm2:sectorAreaKm2(coordinates),assignedTeam:text(q.assignedTeam,120),priority:choice(q.priority,['HIGH','MEDIUM','LOW']),notes:text(q.notes)};
    }else{
      const q=record(p.payload,['message']);data={id:p.objectId,senderUid:a.id,callsign:a.name,message:text(q.message),timestamp:at??t,isEmergency:false};
    }
    const rev=(old?.revision??0)+1,sessionRevision=bump(s,t);
    run('INSERT INTO objects VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(session,id) DO UPDATE SET revision=excluded.revision,observed=excluded.observed,received=excluded.received,data=excluded.data',s,p.objectId,kind,old?.actor??a.id,rev,at,t,data===null?null:JSON.stringify(data));
    run('INSERT INTO events VALUES(?,?,?,?,?,?,?)',s,sessionRevision,a.id,kind,p.objectId,op,t);
    const result={commandId:p.commandId,objectId:p.objectId,objectRevision:rev,sessionRevision,receivedAt:t,committed:true};
    run('INSERT INTO receipts VALUES(?,?,?,?,?)',s,a.id,p.commandId,digest,JSON.stringify(result));return result;
  }
  async function fetch(req){
    try{
      const url=new URL(req.url),path=url.pathname,method=req.method,t=now();
      // Explicit loopback origin. No wildcard CORS or cross-origin cookie requests.
      need(url.origin===origin,403,'Untrusted host');
      need(method==='GET'||req.headers.get('origin')===origin,403,'Untrusted origin');
      if(path==='/api/shared/config'&&method==='GET')return json({enabled:true,pilot:true});
      const p=['POST','PUT'].includes(method)?await body(req):null;
      return tx(()=>{
        cleanup(t);
        if(path==='/api/shared/enroll'&&method==='POST'){
          limitAuth(t);record(p,['name','password','enrollmentKey']);need(same(p.enrollmentKey,enrollmentKey),403,'Enrollment unavailable');
          const name=text(p.name,40).toLowerCase();need(/^[a-z0-9][a-z0-9_.-]{2,39}$/.test(name));need(typeof p.password==='string'&&p.password.length>=12&&p.password.length<=128);
          need(get('SELECT count(*) AS n FROM accounts').n<100,409,'Pilot account limit reached');need(!get('SELECT id FROM accounts WHERE name=?',name),409,'Account unavailable');
          const a={id:randomUUID(),name};run('INSERT INTO accounts VALUES(?,?,?)',a.id,name,Bun.password.hashSync(p.password));return login(a,t);
        }
        if(path==='/api/shared/login'&&method==='POST'){
          limitAuth(t);record(p,['name','password']);const name=text(p.name,40).toLowerCase();
          need(typeof p.password==='string'&&p.password.length<=128,401,'Invalid credentials');const a=get('SELECT * FROM accounts WHERE name=?',name);
          need(a&&Bun.password.verifySync(p.password,a.password),401,'Invalid credentials');return login({id:a.id,name:a.name},t);
        }
        const a=actor(req,t);
        if(path==='/api/shared/logout'&&method==='POST'){run('DELETE FROM tokens WHERE actor=?',a.id);return json({ok:true},200,{'Set-Cookie':'core_shared=; HttpOnly; SameSite=Strict; Path=/api/shared; Max-Age=0'});}
        if(path==='/api/shared/sessions'&&method==='GET')return json({actor:a,sessions:all('SELECT s.id,s.title,s.revision,m.role FROM sessions s JOIN members m ON s.id=m.session WHERE m.actor=? ORDER BY s.created',a.id)});
        if(path==='/api/shared/sessions'&&method==='POST'){
          record(p,['title']);need(get('SELECT count(*) AS n FROM sessions').n<20,409,'Pilot session limit reached');const s=randomUUID();
          run('INSERT INTO sessions VALUES(?,?,?,?,0)',s,text(p.title,120),t,t);run('INSERT INTO members(session,actor,role,location_version) VALUES(?,?,?,?)',s,a.id,'coordinator',randomInt(1,2**48-1));return json(snapshot(s,a,t),201);
        }
        if(path==='/api/shared/join'&&method==='POST'){
          record(p,['invite']);need(typeof p.invite==='string'&&/^[A-Za-z0-9_-]{43}$/.test(p.invite),404,'Invitation unavailable');
          const i=get('SELECT * FROM invites WHERE digest=? AND expires>?',hash(p.invite),t);need(i,404,'Invitation unavailable');
          need(!get('SELECT 1 FROM members WHERE session=? AND actor=?',i.session,a.id),409,'Already a member');
          need(get('SELECT count(*) AS n FROM members WHERE session=?',i.session).n<MAX_MEMBERS,409,'Session full');
          run('DELETE FROM invites WHERE digest=?',hash(p.invite));run('INSERT INTO members(session,actor,role,location_version) VALUES(?,?,?,?)',i.session,a.id,'participant',randomInt(1,2**48-1));bump(i.session,t);return json(snapshot(i.session,a,t));
        }
        const match=path.match(/^\/api\/shared\/sessions\/([^/]+)(?:\/(commands|invites|members|location)(?:\/([^/]+))?)?$/);
        need(match&&uuid(match[1]),404,'Session unavailable');const [,s,part,target]=match,m=member(s,a.id);
        if(!part&&method==='GET')return json(snapshot(s,a,t));
        if(!part&&method==='DELETE'){coordinator(m);run('DELETE FROM sessions WHERE id=?',s);return json({deleted:true});}
        if(part==='commands'&&!target&&method==='POST')return json(command(s,a,p,t));
        if(part==='invites'&&!target&&method==='POST'){
          coordinator(m);record(p,[]);need(get('SELECT count(*) AS n FROM invites WHERE session=?',s).n<20,409,'Invitation limit reached');
          const invite=TOKEN();run('INSERT INTO invites VALUES(?,?,?)',hash(invite),s,t+3600000);return json({invite,expiresAt:t+3600000},201);
        }
        if(part==='members'&&target&&method==='DELETE'){
          coordinator(m);need(uuid(target)&&target!==a.id);need(get('SELECT 1 FROM members WHERE session=? AND actor=?',s,target),404,'Member unavailable');
          run('DELETE FROM members WHERE session=? AND actor=?',s,target);bump(s,t);return json({removed:true});
        }
        if(part==='location'&&!target&&method==='DELETE'){
          run('DELETE FROM locations WHERE session=? AND actor=?',s,a.id);run('UPDATE members SET location_version=location_version+1 WHERE session=? AND actor=?',s,a.id);bump(s,t);return json({revoked:true});
        }
        if(part==='location'&&!target&&method==='POST'){
          record(p,['version','latitude','longitude','accuracy','observedAt']);need(revision(p.version)===m.location_version,409,'Location permission changed; refresh');
          need(typeof p.latitude==='number'&&typeof p.longitude==='number'&&isMapLatLng(p.latitude,p.longitude)&&typeof p.accuracy==='number'&&Number.isFinite(p.accuracy)&&p.accuracy>=0&&p.accuracy<=100000);
          const at=observed(p.observedAt,t);need(at!==null&&at>t-60000&&at<=t+5000,400,'Current location fix required');
          run('INSERT INTO locations VALUES(?,?,?,?,?,?,?) ON CONFLICT(session,actor) DO UPDATE SET lat=excluded.lat,lng=excluded.lng,accuracy=excluded.accuracy,observed=excluded.observed,received=excluded.received',s,a.id,p.latitude,p.longitude,p.accuracy,at,t);
          run('UPDATE members SET location_version=location_version+1 WHERE session=? AND actor=?',s,a.id);bump(s,t);return json({shared:true,receivedAt:t});
        }
        throw new Fault(404,'Unavailable');
      });
    }catch(e){if(e instanceof Fault)return json({error:e.message,...e.details},e.status);return json({error:'Request could not be completed'},500);}
  }
  const timer=setInterval(()=>{try{tx(()=>cleanup(now()));}catch{/* next request retries cleanup */}},60000);timer.unref?.();
  return {fetch,close(){clearInterval(timer);db.close();}};
}
