import {test,expect} from 'bun:test';
import {sources,municipalities,relevantSources,manualReport,incorporationText,parseServiceLibrary,writeServiceLibrary,SERVICE_LIBRARY_KEY} from '../src/domain/serviceAwareness';
test('directory uses unique identifiers and HTTPS; multi-selection preserves regional caveat',()=>{
 expect(new Set(sources.map(s=>s.id)).size).toBe(sources.length);
 expect(municipalities.length).toBe(5);
 expect(sources.every(s=>new URL(s.url).protocol==='https:'&&s.municipalities.every(id=>municipalities.some(m=>m.id===id)))).toBe(true);
 expect(relevantSources(['0301','4601'],'electricity').map(s=>s.id)).toEqual(['elvia','bkk','nve-concession']);
 expect(relevantSources([],'electricity').map(s=>s.id)).toEqual(['nve-concession']);
});
test('manual reports preserve unknown times and location; reject foreign or sensitive URLs',()=>{
 const s=sources.find(s=>s.id==='oslo-stengt'),r=manualReport(s,'Synthetic interruption','Test only','planned interruption',s.url);
 expect(r.geometry).toBeNull();expect(r.observationAt).toBeNull();expect(r.retrievalAt).toBeNull();
 expect(incorporationText(r,s)).toContain('not provider geometry');
 for(const url of ['javascript:alert(1)','https://example.org/','https://user@www.oslo.kommune.no/','https://www.oslo.kommune.no/?account=1'])expect(()=>manualReport(s,'Synthetic','Test','reported outage',url)).toThrow();
});

test('separate service library validates records, preserves unknown provenance, rejects stale writes and directory-only reports',()=>{
 const s=sources.find(s=>s.id==='oslo-stengt'),report=manualReport(s,'Synthetic','Test','reported outage',s.url);
 const next={version:1,bookmarks:[s.id],reports:[{id:'r1',recordedAt:100,modifiedAt:100,report}]};
 const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 const raw=writeServiceLibrary(storage,null,next);expect(parseServiceLibrary(raw)).toEqual(next);
 expect(()=>writeServiceLibrary(storage,null,next)).toThrow();expect(mem.get(SERVICE_LIBRARY_KEY)).toBe(raw);
 expect(()=>parseServiceLibrary(JSON.stringify({...next,reports:[{...next.reports[0],report:{...report,geometry:{type:'Point'}}}]}))).toThrow();
 expect(()=>manualReport(sources.find(s=>s.id==='nkom-mobile'),'Synthetic','','reported outage','https://nkom.no/')).toThrow();
});

test('service library replacement and recovery are validated before writing and do not change workspace data',()=>{
 const s=sources.find(s=>s.id==='oslo-stengt'),report=manualReport(s,'Synthetic','Test','reported outage',s.url);
 const next={version:1,bookmarks:[s.id],reports:[{id:'r1',recordedAt:100,modifiedAt:100,report}]};
 const mem=new Map([['core-awareness.workspace.v1','unchanged'],[SERVICE_LIBRARY_KEY,'{corrupt']]);
 const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 expect(()=>writeServiceLibrary(storage,'{corrupt',{...next,version:2})).toThrow();
 expect(mem.get(SERVICE_LIBRARY_KEY)).toBe('{corrupt');
 const raw=writeServiceLibrary(storage,'{corrupt',next);
 expect(parseServiceLibrary(raw)).toEqual(next);
 expect(()=>writeServiceLibrary(storage,'{corrupt',{version:1,reports:[],bookmarks:[]})).toThrow();
 const cleared=writeServiceLibrary(storage,raw,{version:1,reports:[],bookmarks:[]});
 expect(parseServiceLibrary(cleared).reports).toEqual([]);
 expect(mem.get('core-awareness.workspace.v1')).toBe('unchanged');
 const failing={getItem:storage.getItem,setItem:()=>{throw Error('quota exceeded');}};
 expect(()=>writeServiceLibrary(failing,cleared,next)).toThrow();
 expect(mem.get(SERVICE_LIBRARY_KEY)).toBe(cleared);
});
