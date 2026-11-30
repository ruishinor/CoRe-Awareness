import {test,expect} from 'bun:test';
import {boundaryUrl,parseBoundary,validateStoredBoundary,resolveMunicipalities} from '../src/domain/municipalityBoundaries';
const square=(w,s,e,n)=>[[w,s],[e,s],[e,n],[w,n],[w,s]];
const fixture=(id,coordinates,type='Polygon')=>parseBoundary(id,{kommunenummer:id,omrade:{type,coordinates,crs:{properties:{name:'EPSG:4326'}}}},100);
test('authoritative endpoint is restricted to fixed IDs and explicit CRS; no user coordinates',()=>{
 expect(boundaryUrl('0301').href).toBe('https://api.kartverket.no/kommuneinfo/v1/kommuner/0301/omrade?utkoordsys=4326');
 expect(()=>boundaryUrl('1234')).toThrow();
 expect(()=>parseBoundary('0301',{kommunenummer:'3205',omrade:{type:'Polygon',coordinates:[square(10,59,11,60)]}},100)).toThrow();
 expect(()=>parseBoundary('0301',{kommunenummer:'0301',omrade:{type:'Polygon',coordinates:[square(10,59,11,60)],crs:{properties:{name:'EPSG:25833'}}}},100)).toThrow();
});
test('local point and area resolution handles adjoining boundaries, holes and multipart geometry',()=>{
 const oslo=fixture('0301',[square(10,59,11,60),square(10.2,59.2,10.4,59.4)]),lillestrom=fixture('3205',[[square(11,59,12,60)],[square(12.2,59,12.4,60)]],'MultiPolygon');
 expect(validateStoredBoundary('0301',oslo)).toEqual(oslo);
 expect(resolveMunicipalities([oslo,lillestrom],{kind:'point',position:[10.3,59.3]})).toEqual([]);
 expect(resolveMunicipalities([oslo,lillestrom],{kind:'point',position:[11,59.5]})).toEqual(['0301','3205']);
 expect(resolveMunicipalities([oslo,lillestrom],{kind:'point',position:[12.3,59.5]})).toEqual(['3205']);
 expect(resolveMunicipalities([oslo,lillestrom],{kind:'area',ring:square(10.8,59.4,11.2,59.6)})).toEqual(['0301','3205']);
 expect(resolveMunicipalities([oslo,lillestrom],{kind:'area',ring:square(10.25,59.25,10.35,59.35)})).toEqual([]);
 expect(resolveMunicipalities([oslo],{kind:'area',ring:square(9,58,12,61)})).toEqual(['0301']);
 expect(resolveMunicipalities([oslo],{kind:'area',ring:square(9.5,59.45,11.5,59.55)})).toEqual(['0301']);
});
test('unsupported and malformed boundaries fail rather than inventing geometry',()=>{
 expect(()=>fixture('0301',[[[10,59],[11,59],[11,60],[10,60]]])).toThrow();
 expect(()=>fixture('0301',[])).toThrow();
 expect(()=>validateStoredBoundary('0301',{...fixture('0301',[square(10,59,11,60)]),license:'unknown'})).toThrow();
});
