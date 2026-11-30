import {municipalities} from '../src/domain/serviceAwareness';
import {acquireBoundary,resolveMunicipalities} from '../src/domain/municipalityBoundaries';
const known={'0301':[10.7522,59.9139],'3205':[11.049,59.956],'4619':[7.071,60.468],'3101':[11.388,59.122],'4601':[5.322,60.393]};
let failures=0;
for(const m of municipalities){
 try{const b=await acquireBoundary(m.id,AbortSignal.timeout(20000));const count=b.polygons.flat().reduce((n,r)=>n+r.length,0);
 const matches=resolveMunicipalities([b],{kind:'point',position:known[m.id]});
 if(!matches.includes(m.id))throw Error('Independent town-centre check did not match');
 console.log(JSON.stringify({id:m.id,source:'Kartverket',license:b.license,retrievedAt:new Date(b.retrievedAt).toISOString(),polygons:b.polygons.length,vertices:count,knownPointMatch:true}));
 }catch(e){failures++;console.error(m.id,String(e));}
}
if(failures)process.exitCode=1;
