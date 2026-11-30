import {readdir, readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const root='dist';
async function walk(dir) {
  const entries=await readdir(dir,{withFileTypes:true});
  return (await Promise.all(entries.map(e=>e.isDirectory()?walk(path.join(dir,e.name)):path.join(dir,e.name)))).flat();
}
const paths=(await walk(root)).filter(p=>!p.endsWith('/sw.js')&&!p.endsWith('.map')).sort();
const hash=createHash('sha256');
const assets=[],digests={};
for(const p of paths){
  const url='/'+path.relative(root,p).split(path.sep).join('/');
  const bytes=await readFile(p);
  hash.update(url).update(bytes);
  assets.push(url);digests[url]=createHash('sha256').update(bytes).digest('hex');
}
if(!assets.includes('/index.html'))throw Error('Missing built application shell');
const template=await readFile('scripts/offline-worker.js','utf8');
const version=hash.update(template).digest('hex').slice(0,24);
await writeFile(path.join(root,'sw.js'), 'const VERSION='+JSON.stringify(version)+';\nconst ASSETS='+JSON.stringify(assets)+';\nconst DIGESTS='+JSON.stringify(digests)+';\n'+template);
console.log('Offline shell: '+version+' ('+assets.length+' assets)');
