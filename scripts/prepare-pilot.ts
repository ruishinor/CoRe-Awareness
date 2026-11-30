import {writeFile} from 'node:fs/promises';
import {preparePilot,MAX_PACKAGE_BYTES} from '../src/domain/offlineGeography';
const path=process.argv[2]||'oslo-north-pilot.json';
const data=await preparePilot(AbortSignal.timeout(60000));
const body=JSON.stringify(data);
const bytes=Buffer.byteLength(body);
if(bytes>MAX_PACKAGE_BYTES)throw Error('Package exceeds 8 MiB');
await writeFile(path,body,{flag:'wx'});
console.log(JSON.stringify({path,source:data.source,license:data.license,snapshot:data.snapshot,bounds:data.bounds,features:data.features.length,bytes}));
