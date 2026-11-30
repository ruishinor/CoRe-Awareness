import {test} from 'bun:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createSharedService} from '../server/shared-service.js';

test('disabled by default; no storage required',async()=>{
  const s=createSharedService({});
  assert.equal((await s.fetch(new Request('http://127.0.0.1:1/api/shared/config'))).status,404);
});

test('bounded synthetic coordination: real isolated HTTP clients, authorization, revisions, recovery, location and retention',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'core-shared-test-'));
  const dbPath=join(dir,'state.sqlite'),enrollmentKey='synthetic-enrollment-key-only-for-test-123';
  let now=Date.now(),service,server,origin;
  const start=()=>{
    // Use an ephemeral port; bind only to loopback.
    server=Bun.serve({hostname:'127.0.0.1',port:0,fetch:req=>service.fetch(req)});
    origin='http://127.0.0.1:'+server.port;
    service=createSharedService({dbPath,enrollmentKey,enabled:true,origin,now:()=>now});
  };
  function client(){
    let cookie='';
    return async(method,path,payload,expected=200,sendOrigin=true)=>{
      const headers={...(sendOrigin?{origin}:{}),...(cookie?{cookie}:{}),...(payload===undefined?{}:{'content-type':'application/json'})};
      const res=await fetch(origin+'/api/shared'+path,{method,headers,...(payload===undefined?{}:{body:JSON.stringify(payload)})});
      const set=res.headers.get('set-cookie');if(set)cookie=set.split(';')[0];
      const data=await res.json();
      assert.equal(res.status,expected,method+' '+path+' '+JSON.stringify(data));
      return data;
    };
  }
  const a=client(),b=client(),c=client();
  const enroll=(cl,name)=>cl('POST','/enroll',{name,password:'synthetic-password-123',enrollmentKey});
  try{
    start();
    await a('GET','/sessions',undefined,401);
    await a('POST','/enroll',{name:'alice',password:'synthetic-password-123',enrollmentKey:'wrong'},403);
    const A=(await enroll(a,'alice')).actor;
    const B=(await enroll(b,'bob')).actor;
    await enroll(c,'charlie');
    await a('POST','/sessions',{title:'Cross-origin'},403,false);
    const s=(await a('POST','/sessions',{title:'Synthetic exercise'},201)).session.id;
    const other=(await c('POST','/sessions',{title:'Separate exercise'},201)).session.id;
    const base='/sessions/'+s;
    const invite=(await a('POST',base+'/invites',{},201)).invite;
    await b('POST','/join',{invite});
    await c('POST','/join',{invite},404);
    await c('GET',base,undefined,404);
    await b('GET','/sessions/'+other,undefined,404);
    await b('POST',base+'/invites',{},403);
    const cmd={commandId:randomUUID(),objectId:randomUUID(),expectedRevision:0,kind:'marker',operation:'create',observedAt:now,payload:{type:'WATER',latitude:59.91,longitude:10.75,remarks:'Synthetic water point',priority:'ROUTINE'}};
    await c('POST',base+'/commands',cmd,404);
    await b('POST',base+'/commands',{...cmd,payload:{...cmd.payload,latitude:999}},400);
    await b('POST',base+'/commands',{...cmd,payload:{...cmd.payload,createdBy:A.id}},400);
    const receipt=await b('POST',base+'/commands',cmd);
    assert.equal(receipt.committed,true);
    assert.deepEqual(await b('POST',base+'/commands',cmd),receipt);
    await b('POST',base+'/commands',{...cmd,payload:{...cmd.payload,remarks:'different'}},409);
    const view=await a('GET',base);
    assert.equal(view.objects.length,1);
    assert.equal(view.objects[0].actor,B.id);
    assert.equal(view.objects[0].observedAt,now);
    assert.equal(view.objects[0].receivedAt,now);
    const edit={...cmd,commandId:randomUUID(),expectedRevision:1,operation:'update',payload:{...cmd.payload,remarks:'Updated point'}};
    await a('POST',base+'/commands',edit);
    await b('POST',base+'/commands',{...edit,commandId:randomUUID()},409);
    const sector={commandId:randomUUID(),objectId:randomUUID(),expectedRevision:0,kind:'sector',operation:'create',observedAt:null,payload:{name:'Exercise sector',status:'unsearched',coordinates:[[10.75,59.91],[10.76,59.91],[10.76,59.92],[10.75,59.92]],assignedTeam:'Team A',priority:'MEDIUM',notes:'Synthetic'}};
    await b('POST',base+'/commands',sector,403);
    await a('POST',base+'/commands',sector);
    const msg={commandId:randomUUID(),objectId:randomUUID(),expectedRevision:0,kind:'message',operation:'create',observedAt:now,payload:{message:'Exercise message'}};
    const msgReceipt=await b('POST',base+'/commands',msg);
    // Simulate loss of response, then restart server with same durable file and retry.
    server.stop(true);service.close();start();
    assert.deepEqual(await b('POST',base+'/commands',msg),msgReceipt);
    assert.equal((await a('GET',base)).objects.length,3);
    assert.deepEqual((await a('GET',base)).objects,(await b('GET',base)).objects);
    const del={commandId:randomUUID(),objectId:cmd.objectId,expectedRevision:2,kind:'marker',operation:'delete',observedAt:null,payload:null};
    await b('POST',base+'/commands',del,403);
    await a('POST',base+'/commands',del);
    await b('POST',base+'/commands',{...cmd,commandId:randomUUID()},409);
    const before=await b('GET',base);
    assert.equal(before.locations.length,0);
    const loc={version:before.locationVersion,latitude:59.9,longitude:10.7,accuracy:15,observedAt:now};
    await b('POST',base+'/location',loc);
    assert.equal((await a('GET',base)).locations[0].actor,B.id);
    await b('DELETE',base+'/location');
    assert.equal((await a('GET',base)).locations.length,0);
    await b('POST',base+'/location',loc,409);
    const fresh=await b('GET',base);
    await b('POST',base+'/location',{...loc,version:fresh.locationVersion});
    now+=61000;
    assert.equal((await a('GET',base)).locations.length,0);
    const expiredInvite=(await a('POST',base+'/invites',{},201)).invite;
    now+=3600001;
    await c('POST','/join',{invite:expiredInvite},404);
    await a('DELETE',base+'/members/'+B.id);
    await b('GET',base,undefined,404);
    await b('POST',base+'/commands',msg,404);
    const rejoin=(await a('POST',base+'/invites',{},201)).invite;
    const rejoined=await b('POST','/join',{invite:rejoin});
    assert.notEqual(rejoined.locationVersion,before.locationVersion);
    await b('POST',base+'/location',{...loc,observedAt:now},409);
    await a('DELETE',base);
    await a('GET',base,undefined,404);
    now+=8*86400000;
    const login=await c('POST','/login',{name:'charlie',password:'synthetic-password-123'});
    assert.ok(login.actor.id);
    await c('GET','/sessions/'+other,undefined,404);
    assert.equal((await c('GET','/sessions')).sessions.length,0);
    console.log('PASS: isolated two-client synthetic exercise; membership, server attribution, duplicate commands, conflicts, restart, tombstones, location revocation and expiry, removal, deletion, retention');
  }finally{server?.stop(true);service?.close();rmSync(dir,{recursive:true,force:true});}
},30000);
