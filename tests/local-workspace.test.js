import {test} from 'bun:test';
import assert from 'node:assert/strict';
import {emptyWorkspace, observation, change, readWorkspace, writeWorkspace, deleteWorkspace, validateWorkspace, restoreWorkspaceSnapshot, locationStatus, unavailable, STORAGE_KEY} from '../src/domain/workspace';
import {parseMapGeoJson} from '../src/utils/sectorGeoJson';
class Store {
  raw=null;
  fail=false;
  getItem(k){assert.equal(k,STORAGE_KEY);return this.raw;}
  setItem(k,v){assert.equal(k,STORAGE_KEY);if(this.fail)throw Error('quota');this.raw=v;}
  removeItem(k){assert.equal(k,STORAGE_KEY);if(this.fail)throw Error('denied');this.raw=null;}
}
const meta=observation('manual',100,100);
const marker={id:'m1',type:'WATER',latitude:59,longitude:10,createdBy:'local',timestamp:100,remarks:'water',observation:meta};
const sector={...parseMapGeoJson({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[10,59],[10.01,59],[10.01,59.01],[10,59.01]]]}}]},'test','a',100).sectors[0],observation:observation('import',null,100)};
test('initializes empty; restores objects, stable IDs, messages, provenance and audit history',()=>{
  const storage=new Store();
  const {workspace,raw}=readWorkspace(storage);
  assert.equal(raw,null);assert.deepEqual(workspace.markers,[]);
  const updated={...sector,status:'cleared',observation:{...sector.observation,modifiedAt:200}};
  const next={...workspace,revision:1,markers:[marker],sectors:[updated],messages:[{id:'c1',senderUid:'local',callsign:'local',message:'test',timestamp:100,isEmergency:false,observation:observation('local',100,100)}],changes:[change('marker','create',null,marker,100),change('sector','import',null,sector,100),change('sector','status',sector,updated,200)],manualPosition:{lat:59,lng:10,altitude:null,accuracy:null,source:'manual',observedAt:100}};
  const saved=writeWorkspace(storage,raw,next);
  assert.deepEqual(readWorkspace(storage).workspace,next);
  assert.deepEqual(validateWorkspace(JSON.parse(JSON.stringify(next))),next);
  const deleted={...next,revision:2,markers:[],changes:[...next.changes,change('marker','delete',marker,null,300)]};
  writeWorkspace(storage,saved,deleted);
  assert.deepEqual(readWorkspace(storage).workspace,deleted);
  deleteWorkspace(storage,storage.raw);assert.equal(storage.raw,null);
  assert.deepEqual(readWorkspace(storage).workspace.markers,[]);
});
test('invalid data, future schema, demo, duplicate IDs and corrupt storage rejected without overwrite',()=>{
  const w=emptyWorkspace();
  for(const x of [{...w,schemaVersion:7},{...w,kind:'demo'},{...w,markers:[marker,marker]},{...w,markers:[{...marker,latitude:999}]},{...w,sectors:[{...sector,status:'complete'}]},{...w,markers:[{...marker,observation:undefined}]}])assert.throws(()=>validateWorkspace(x));
  const storage=new Store();storage.raw='{broken';assert.throws(()=>readWorkspace(storage));assert.equal(storage.raw,'{broken');
});
test('failed writes and deletes retain original; stale writer is rejected',()=>{
  const storage=new Store(),w=emptyWorkspace(),raw=writeWorkspace(storage,null,w);
  storage.fail=true;
  assert.throws(()=>writeWorkspace(storage,raw,{...w,revision:1}),/quota/);
  assert.throws(()=>deleteWorkspace(storage,raw),/denied/);
  assert.equal(storage.raw,raw);
  storage.fail=false;writeWorkspace(storage,raw,{...w,revision:1});
  assert.throws(()=>writeWorkspace(storage,raw,w),/another tab/);
});
test('oversize snapshot is rejected without overwriting the previous recoverable backup',()=>{
  const storage=new Store(),w=emptyWorkspace(),raw=writeWorkspace(storage,null,w);
  assert.throws(()=>writeWorkspace(storage,raw,{...w,markers:[{...marker,remarks:'x'.repeat(5*1024*1024)}]}),/backup limit/);
  assert.equal(storage.raw,raw);
});
test('explicit unknown, manual, demo and stale telemetry states',()=>{
  assert.equal(locationStatus(unavailable,100),'unavailable');
  const p={lat:59,lng:10,altitude:null,accuracy:null,source:'device',observedAt:100};
  assert.equal(locationStatus(p,60099),'device');assert.equal(locationStatus(p,60100),'stale');
  assert.equal(locationStatus({...p,source:'manual'},60100),'manual');
  assert.equal(locationStatus({...p,source:'demo'},60100),'simulated');
});

test('v1 snapshots migrate without rewriting storage; v2 preserves audit and resolution; handover restores explicitly',()=>{
  const w=emptyWorkspace(),storage=new Store();
  const legacy={...w,schemaVersion:1,markers:[marker],changes:[change('marker','create',null,marker,100)]};
  storage.raw=JSON.stringify(legacy);const original=storage.raw;
  const migrated=readWorkspace(storage).workspace;
  assert.equal(migrated.schemaVersion,6);assert.equal(storage.raw,original);
  assert.deepEqual(migrated.markers,legacy.markers);assert.deepEqual(migrated.changes,legacy.changes);
  const edited={...marker,resolvedAt:200,observation:{...marker.observation,modifiedAt:200}};
  const next={...migrated,markers:[edited],changes:[...migrated.changes,change('marker','edit',marker,edited,200),change('marker','delete',edited,null,300),change('marker','restore',null,edited,400)]};
  const saved=writeWorkspace(storage,original,next);
  assert.equal(JSON.parse(saved).schemaVersion,6);
  assert.deepEqual(readWorkspace(storage).workspace,next);
  const envelope={kind:'local-handover',exportedAt:new Date(400).toISOString(),shared:false,acknowledged:false,workspace:next};
  assert.deepEqual(restoreWorkspaceSnapshot(envelope),next);
  assert.throws(()=>restoreWorkspaceSnapshot({...envelope,shared:true}));
  assert.throws(()=>restoreWorkspaceSnapshot({...envelope,workspace:{...next,kind:'shared'}}));
  assert.throws(()=>validateWorkspace({...next,markers:[{...edited,resolvedAt:'invalid'}]}));
});

test('v2 migrates; extended local records validate without weakening contact references or legacy priority',()=>{
  const w=emptyWorkspace();const {contacts,...old}=w;
  const legacy={...old,schemaVersion:2,markers:[{...marker,priority:'CRITICAL'}]};
  const migrated=validateWorkspace(legacy);
  assert.equal(migrated.schemaVersion,6);assert.deepEqual(migrated.contacts,[]);assert.equal(migrated.markers[0].priority,'CRITICAL');
  const c={id:'contact-a',name:'Synthetic contact',role:'',phone:'',email:'',notes:''};
  const m={...marker,type:'INFORMATION',priority:'ROUTINE',supportingPurposes:['WATER'],contactIds:[c.id],noteSuggestions:['Equipment','Tools'],freeNotes:'line 1\nline 2',remarks:'Equipment, Tools\nline 1\nline 2',savedName:'Checkpoint'};
  const next={...w,contacts:[c],markers:[m]};
  assert.deepEqual(validateWorkspace(next),next);
  for(const bad of [{...m,contactIds:['missing']},{...m,supportingPurposes:['INFORMATION']},{...m,supportingPurposes:['WATER','WATER']},{...m,remarks:'not the summary'},{...m,referenceState:'historical'}])assert.throws(()=>validateWorkspace({...next,markers:[bad]}));
  assert.throws(()=>validateWorkspace({...next,contacts:[c,c]}));
  const f={type:'FeatureCollection',features:[{type:'Feature',properties:{type:'INFORMATION',remarks:'Board',supportingPurposes:['WATER']},geometry:{type:'Point',coordinates:[10,59]}}]};
  assert.throws(()=>parseMapGeoJson(f,'test','a',100));
  assert.equal(parseMapGeoJson(f,'test','a',100,true).markers[0].type,'INFORMATION');
});

test('general area migration and coverage editing preserve validated topology',()=>{
  const w=emptyWorkspace();const {areas,...old}=w;
  assert.deepEqual(validateWorkspace({...old,schemaVersion:3}).areas,[]);
  const parsed=parseMapGeoJson({type:'FeatureCollection',features:[{type:'Feature',properties:{kind:'area',name:'Event',fillOpacity:0,visible:false,color:'#123456'},geometry:{type:'Polygon',coordinates:[[[10,59],[10.01,59],[10.01,59.01],[10,59.01]]]}}]},'test','a',100,true);
  const a={...parsed.areas[0],observation:meta};
  const next={...w,areas:[a],changes:[change('area','create',null,a,100)]};
  assert.deepEqual(validateWorkspace(next),next);
  assert.throws(()=>validateWorkspace({...next,areas:[{...a,fillOpacity:1.1}]}));
  assert.throws(()=>validateWorkspace({...next,areas:[{...a,coordinates:[a.coordinates[0],a.coordinates[2],a.coordinates[1],a.coordinates[3]]}]}));
  assert.throws(()=>validateWorkspace({...next,areas:[{...a,areaKm2:999}]}));
});

test('v4 snapshot adds explicit saved view without rewriting storage',()=>{
  const w=emptyWorkspace(),storage=new Store();const {view,...old}=w;
  storage.raw=JSON.stringify({...old,schemaVersion:4});const before=storage.raw;
  const next=readWorkspace(storage).workspace;assert.equal(next.schemaVersion,6);assert.equal(next.view,null);assert.equal(storage.raw,before);
  assert.throws(()=>validateWorkspace({...next,view:{lat:59,lng:10,zoom:99,basemap:'osm'}}));
});

test('v5 workspace migrates losslessly and keeps the prior storage until a deliberate write',()=>{
 const w={...emptyWorkspace(),markers:[marker],view:{lat:59,lng:10,zoom:14,basemap:'osm'}};const storage=new Store();storage.raw=JSON.stringify({...w,schemaVersion:5});const original=storage.raw;assert.deepEqual(readWorkspace(storage).workspace,w);assert.equal(storage.raw,original);writeWorkspace(storage,original,w);assert.equal(JSON.parse(storage.raw).schemaVersion,6);
});
