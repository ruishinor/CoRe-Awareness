import {test} from 'bun:test';
import assert from 'node:assert/strict';
import {emptyWorkspace,observation,change,validateWorkspace} from '../src/domain/workspace';
import {makePackage,parsePackage,applyPackage} from '../src/domain/portableWorkspace';
import {parseMapGeoJson} from '../src/utils/sectorGeoJson';
const meta=observation('manual',100,100,'Synthetic creator');
const contact={id:'c1',name:'Associated',role:'Coordinator',phone:'1234',email:'',notes:'private contact note'};
const other={...contact,id:'c2',name:'Unrelated'};
const marker={id:'m1',type:'INFORMATION',latitude:59,longitude:10,createdBy:'Synthetic creator',timestamp:100,remarks:'Equipment\nprivate note',noteSuggestions:['Equipment'],freeNotes:'private note',contactIds:['c1'],supportingPurposes:['WATER'],priority:'ROUTINE',savedName:'Checkpoint',observation:meta};
const a={...parseMapGeoJson({type:'FeatureCollection',features:[{type:'Feature',properties:{kind:'area',name:'Exercise',visible:false,fillOpacity:0},geometry:{type:'Polygon',coordinates:[[[10,59],[10.01,59],[10.01,59.01],[10,59.01]]]}}]},'test','a',100,true).areas[0],observation:meta};
const view={lat:59,lng:10,zoom:14,basemap:'osm'};
const selection={markerIds:['m1'],areaIds:[a.id],sectorIds:[],contactIds:[],contactMode:'none',includeNotes:true,includeMetadata:true,includeView:true};
const workspace=()=>({...emptyWorkspace(),markers:[marker,{...marker,id:'m2',savedName:'Unrelated marker',contactIds:['c2']}],contacts:[contact,other],areas:[a],view,manualPosition:{lat:59,lng:10,altitude:null,accuracy:null,source:'manual',observedAt:100},messages:[{id:'msg',senderUid:'local',callsign:'local',message:'private message',timestamp:100,isEmergency:false,observation:meta}],changes:[change('marker','create',null,marker,100)]});
test('selected sharing defaults to no contacts and excludes unrelated records and private workspace fields',()=>{
 const w=workspace();
 const p=makePackage(w,selection,view,'selection',200);
 assert.equal(p.records.markers.length,1);assert.deepEqual(p.records.contacts,[]);assert.deepEqual(p.records.markers[0].contactIds,[]);
 const raw=JSON.stringify(p);
 for(const secret of ['Unrelated marker','Unrelated','private message','manualPosition','changes'])assert.ok(!raw.includes(secret));
 const q=makePackage(w,{...selection,contactMode:'associated'},view,'selection',200);
 assert.deepEqual(q.records.contacts,[contact]);assert.deepEqual(q.records.markers[0].contactIds,['c1']);
 const redacted=makePackage(w,{...selection,contactMode:'associated',includeNotes:false,includeMetadata:false},view,'selection',200);
 assert.equal(redacted.records.markers[0].remarks,'');assert.equal(redacted.records.markers[0].observation.observedAt,null);assert.equal(redacted.records.contacts[0].notes,'');
});
test('portable import preserves IDs, separates provenance, prevents duplicates and rejects conflicts without mutation',()=>{
 const p=makePackage(workspace(),{...selection,contactMode:'associated'},view,'selection',200);
 const initial=emptyWorkspace();const imported=applyPackage(initial,p,'add',true,300);
 assert.equal(imported.markers[0].id,'m1');assert.equal(imported.markers[0].observation.source,'import');assert.equal(imported.markers[0].observation.observedAt,100);
 assert.deepEqual(imported.markers[0].contactIds,['c1']);assert.deepEqual(imported.view,view);
 assert.equal(imported.areas[0].visible,false);assert.equal(imported.areas[0].fillOpacity,0);assert.equal(imported.changes.length,2);
 const repeated=applyPackage(imported,p,'add',true,400);assert.deepEqual(repeated,imported);
 const conflicting={...initial,contacts:[{...contact,name:'Different person'}]};
 const before=JSON.stringify(conflicting);assert.throws(()=>applyPackage(conflicting,p,'add',true),/Contact ID conflicts/);assert.equal(JSON.stringify(conflicting),before);
 assert.equal(p.version,1);assert.throws(()=>parsePackage({...p,version:99}));
 assert.throws(()=>parsePackage({...p,records:{...p.records,contacts:[]}}),/contact reference/);
 assert.throws(()=>parsePackage({...p,view:{...view,zoom:99}}));
 assert.throws(()=>parsePackage({...p,records:{...p.records,areas:[{...a,areaKm2:999}]}}));
});
test('view-only package reconstructs matching display state without transferring or replacing records',()=>{
 const w=workspace(),p=makePackage(w,selection,view,'view',200);
 assert.equal(p.records.markers.length,0);assert.equal(p.records.contacts.length,0);assert.equal(p.records.areas.length,0);
 const current={...w,view:null,areas:[{...a,visible:true,fillOpacity:.8}]};
 const next=applyPackage(current,p,'view',true,300);
 assert.deepEqual(next.markers,current.markers);assert.deepEqual(next.contacts,current.contacts);assert.deepEqual(next.messages,current.messages);assert.deepEqual(next.manualPosition,current.manualPosition);
 assert.deepEqual(next.view,view);assert.equal(next.areas[0].visible,false);assert.equal(next.areas[0].fillOpacity,0);
 assert.throws(()=>applyPackage(current,p,'replace',true));
 assert.deepEqual(validateWorkspace(next),next);
});

test('public service source survives metadata and note redaction and repeated portable sharing',()=>{
 const ref='https://www.oslo.kommune.no/vann-og-avlop/stengt-vann/';
 const w={...emptyWorkspace(),markers:[{...marker,contactIds:[],observation:observation('import',null,100,'Private creator',ref)}]};
 const select={...selection,areaIds:[],includeNotes:false,includeMetadata:false,includeView:false};
 const p=makePackage(w,select,null,'selection',200);assert.equal(p.records.markers[0].observation.reference,ref);
 assert.equal(p.records.markers[0].observation.creator,'Exported record');assert.equal(p.records.markers[0].remarks,'');
 const imported=applyPackage(emptyWorkspace(),p,'add',false,300);
 assert.equal(imported.markers[0].observation.reference,ref);
 assert.equal(makePackage(imported,select,null,'selection',400).records.markers[0].observation.reference,ref);
 const privateRef={...w,markers:[{...w.markers[0],observation:observation('import',null,100,'Private creator',ref+'?account=123')}]};
 assert.equal(makePackage(privateRef,select,null,'selection',200).records.markers[0].observation.reference,undefined);
 const privatePath={...w,markers:[{...w.markers[0],observation:observation('import',null,100,'Private creator','https://www.oslo.kommune.no/private/account/123')}]};
 assert.equal(makePackage(privatePath,select,null,'selection',200).records.markers[0].observation.reference,undefined);
});

test('explicit service identity retains directory attribution without exporting incident-specific paths',()=>{
 const ref='https://www.oslo.kommune.no/vann-og-avlop/stengt-vann/';
 const incident=ref+'synthetic-notice';
 const m={...marker,contactIds:[],observation:{...observation('import',null,100,'Private creator',incident),serviceSourceId:'oslo-stengt'}};
 const w={...emptyWorkspace(),markers:[m]};
 const select={...selection,areaIds:[],includeNotes:false,includeMetadata:false,includeView:false};
 const p=makePackage(w,select,null,'selection',200);
 assert.equal(p.records.markers[0].observation.reference,ref);
 assert.equal(p.records.markers[0].observation.serviceSourceId,'oslo-stengt');
 assert.ok(!JSON.stringify(p).includes('synthetic-notice'));
 const imported=applyPackage(emptyWorkspace(),p,'add',false,300);
 assert.equal(makePackage(imported,select,null,'selection',400).records.markers[0].observation.reference,ref);
 assert.equal(makePackage(w,{...select,includeMetadata:true},null,'selection',200).records.markers[0].observation.reference,incident);
 const mismatch={...w,markers:[{...m,observation:{...m.observation,serviceSourceId:'elvia'}}]};
 assert.equal(makePackage(mismatch,select,null,'selection',200).records.markers[0].observation.reference,undefined);
});

test('attached service snapshots preserve record provenance; redaction excludes report content and private paths',()=>{
 const directory='https://www.oslo.kommune.no/vann-og-avlop/stengt-vann/';
 const link={id:'attachment-1',sourceId:'oslo-stengt',recordedAt:200,report:{sourceId:'oslo-stengt',title:'Synthetic private title',summary:'Synthetic private summary',originalUrl:directory+'private-path',status:'reported outage',publicationAt:null,observationAt:null,retrievalAt:null,geometry:null,precision:'not supplied',origin:'user transcription'}};
 const m={...marker,contactIds:[],serviceAttachments:[link]};
 const w={...emptyWorkspace(),markers:[m],areas:[{...a,serviceAttachments:[link]}]};
 const select={...selection,includeView:false,includeNotes:true,includeMetadata:true};
 const full=makePackage(w,select,null,'selection',300);
 assert.equal(full.version,2);assert.throws(()=>parsePackage({...full,version:1}));
 assert.deepEqual(full.records.markers[0].serviceAttachments,[link]);
 assert.deepEqual(full.records.areas[0].serviceAttachments,[link]);
 assert.equal(full.records.markers[0].observation.source,'manual');
 for(const mode of [{includeNotes:false},{includeMetadata:false}]){
  const redacted=makePackage(w,{...select,...mode},null,'selection',300);
  assert.deepEqual(redacted.records.markers[0].serviceAttachments,[{id:'attachment-1',sourceId:'oslo-stengt'}]);
  assert.ok(!JSON.stringify(redacted).includes('private-path'));assert.ok(!JSON.stringify(redacted).includes('Synthetic private summary'));
  const imported=applyPackage(emptyWorkspace(),redacted,'add',false,400);
  assert.deepEqual(imported.markers[0].serviceAttachments,[{id:'attachment-1',sourceId:'oslo-stengt'}]);
 }
 const malformed={...w,markers:[{...m,serviceAttachments:[{...link,report:{...link.report,geometry:{type:'Point'}}}]}]};
 assert.throws(()=>validateWorkspace(malformed));
});
