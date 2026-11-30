import {test,expect} from 'bun:test';
import {sources,municipalities,relevantSources,manualReport,incorporationText} from '../src/domain/serviceAwareness';
test('directory uses unique identifiers and HTTPS; multi-selection preserves regional caveat',()=>{
 expect(new Set(sources.map(s=>s.id)).size).toBe(sources.length);
 expect(municipalities.length).toBe(5);
 expect(sources.every(s=>new URL(s.url).protocol==='https:'&&s.municipalities.every(id=>municipalities.some(m=>m.id===id)))).toBe(true);
 expect(relevantSources(['0301','4601'],'electricity').map(s=>s.id)).toEqual(['elvia','bkk']);
 expect(relevantSources([],'electricity')).toEqual([]);
});
test('manual reports preserve unknown times and location; reject foreign or sensitive URLs',()=>{
 const s=sources[0],r=manualReport(s,'Synthetic interruption','Test only','planned interruption',s.url);
 expect(r.geometry).toBeNull();expect(r.observationAt).toBeNull();expect(r.retrievalAt).toBeNull();
 expect(incorporationText(r,s)).toContain('not provider geometry');
 for(const url of ['javascript:alert(1)','https://example.org/','https://user@www.oslo.kommune.no/','https://www.oslo.kommune.no/?account=1'])expect(()=>manualReport(s,'Synthetic','Test','reported outage',url)).toThrow();
});
