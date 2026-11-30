import {test} from 'bun:test';
import assert from 'node:assert/strict';
import {searchUrl,parseSearchResults,savedSearch} from '../src/domain/placeSearch';
test('provider search is bounded, sends only query and supports documented coordinate response shapes',()=>{
 const address=searchUrl('address','Storgata 2 Oslo');
 assert.equal(address.origin,'https://api.kartverket.no');
 assert.equal(address.searchParams.get('sok'),'Storgata 2 Oslo*');
 assert.equal(address.searchParams.get('treffPerSide'),'8');
 assert.equal(address.searchParams.get('utkoordsys'),'4326');
 assert.throws(()=>searchUrl('place','*'));
 const a=parseSearchResults('address',{adresser:[{adressetekst:'Storgata 2',poststed:'OSLO',representasjonspunkt:{lat:59.91,lon:10.75,epsg:'4326'}},{adressetekst:'bad',representasjonspunkt:{lat:59.91,lon:10.75,epsg:'25833'}}]});
 assert.equal(a.length,1);assert.equal(a[0].lat,59.91);
 const p=parseSearchResults('place',{navn:[{skrivemåte:'Oslo',kommuner:[{kommunenavn:'Oslo'}],navneobjekttype:'by',representasjonspunkt:{nord:59.91,øst:10.75,koordsys:4326}}]});
 assert.equal(p[0].label,'Oslo');assert.equal(p[0].lng,10.75);
 assert.throws(()=>parseSearchResults('address',{}));
 assert.equal(savedSearch([{id:'a',savedName:'Oslo checkpoint',address:'Storgata',latitude:59.91,longitude:10.75}], 'CHECK').length,1);
});
