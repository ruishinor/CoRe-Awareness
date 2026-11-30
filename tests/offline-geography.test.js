import {test,expect} from 'bun:test';
import {PILOT,convertOverpass,validatePackage,readBounded} from '../src/domain/offlineGeography';
const fixture={osm3s:{timestamp_osm_base:'2026-01-01T00:00:00Z'},elements:[{type:'way',id:1,tags:{highway:'footway'},geometry:[{lon:10.71,lat:59.95},{lon:10.77,lat:59.95}]}]};
test('clips real-coordinate source geometry and preserves source timestamp',()=>{
 const p=convertOverpass(fixture);
 expect(p.bounds).toEqual([...PILOT.bounds]);
 expect(p.features[0].geometry.coordinates).toEqual([[10.72,59.95],[10.76,59.95]]);
 expect(p.features[0].properties.kind).toBe('path');
 expect(p.snapshot).toBe('2026-01-01T00:00:00.000Z');
 expect(validatePackage(p)).toEqual(p);
});
test('rejects partial source, invalid imports, outside geometry and unknown license',()=>{
 const p=convertOverpass(fixture);
 expect(()=>convertOverpass({...fixture,remark:'timeout'})).toThrow();
 expect(()=>validatePackage({...p,license:'unknown'})).toThrow();
 expect(()=>validatePackage({...p,features:[]})).toThrow();
 expect(()=>validatePackage({...p,bounds:[0,0,1,1]})).toThrow();
 const invalid=structuredClone(p);invalid.features[0].geometry.coordinates[0]=[0,0];
 expect(()=>validatePackage(invalid)).toThrow();
});
test('bounded reader reports actual bytes and rejects over-limit streams',async()=>{
 let count=0;
 expect(await readBounded(new Response('abcd'),4,undefined,n=>count=n)).toBe('abcd');
 expect(count).toBe(4);
 await expect(readBounded(new Response('abcde'),4)).rejects.toThrow();
});
