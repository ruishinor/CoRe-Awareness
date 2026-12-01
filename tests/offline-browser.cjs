const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url='http://127.0.0.1:4173/';
const key='core-awareness.workspace.v1';
const data={schema:1,id:'oslo-north',source:'OpenStreetMap',license:'ODbL-1.0',snapshot:'2026-01-01T00:00:00.000Z',bounds:[10.72,59.94,10.76,59.96],features:[{type:'Feature',properties:{kind:'path',osmId:1},geometry:{type:'LineString',coordinates:[[10.73,59.945],[10.75,59.955]]}}]};
const raw={osm3s:{timestamp_osm_base:'2026-01-01T00:00:00Z'},elements:[{type:'way',id:1,tags:{highway:'footway'},geometry:[{lon:10.73,lat:59.945},{lon:10.75,lat:59.955}]}]};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 console.log('Browser: Chrome '+browser.version()+' · '+process.platform+' · 390×844 emulated mobile viewport');
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,serviceWorkers:'allow'});
  let hold=false, pending=null, release=null;
  let requested=0;
  await context.route('**/*',async route=>{
   const u=route.request().url();
   if(u.startsWith(url))return route.continue();
   if(u.startsWith('https://overpass-api.de/api/interpreter')){
    requested++;
    if(hold){pending=new Promise(resolve=>release=resolve);await pending;return route.abort().catch(()=>{});}
    return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(raw)});
   }
   return route.abort();
  });
  const open=async()=>{const p=await context.newPage();p.on('dialog',d=>d.accept());await p.goto(url);return p;};
  const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
  const tools=p=>p.locator('header summary').click();
  const modal=async p=>{await tools(p);await p.getByTitle('Local GeoJSON and offline limitations').click();};
  const status=async(p,pattern,options)=>{await tools(p);const disclosure=p.getByRole('button',{name:'System status',exact:true});if(await disclosure.getAttribute('aria-expanded')!=='true')await disclosure.click();await p.getByText(pattern).waitFor(options);await disclosure.click();await tools(p);};
  const snap=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),key);
  const packageBytes=p=>p.evaluate(async()=>{const c=await caches.open('ca-geography-v1');const response=await c.match(location.origin+'/__ca_offline_geography__/oslo-north.json');return response?await response.text():null;});
  let page=await open();
  await status(page,/App offline: prepared/,{timeout:30000});
  await click(page,'Add marker');await click(page,'Use pin location');
  await page.getByRole('textbox',{name:'Notes and details'}).fill('Synthetic offline observation');
  await click(page,'Save local marker');const first=await snap(page);assert.equal(first.markers.length,1);
  await modal(page);
  // Real source is optional for this deterministic run. Fixture is explicitly synthetic.
  const input=page.getByLabel('Import prepared pilot JSON');
  const payload=process.env.CA_REAL_PILOT?fs.readFileSync(process.env.CA_REAL_PILOT):Buffer.from(JSON.stringify(data));
  await input.setInputFiles({name:'pilot.json',mimeType:'application/json',buffer:payload});
  await page.getByText('Package imported and read back successfully.',{exact:true}).waitFor();
  const committed=await packageBytes(page);assert.ok(committed);
  await page.getByText(process.env.CA_REAL_PILOT?'Package matches trusted release fingerprint':'Source claim unverified — structurally valid only',{exact:true}).waitFor();
  if(process.env.CA_REAL_PILOT){
    const tampered=JSON.parse(payload.toString());tampered.features[0].properties.kind=tampered.features[0].properties.kind==='road'?'path':'road';
    await input.setInputFiles({name:'tampered.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(tampered))});
    await page.getByText('Source claim unverified — structurally valid only',{exact:true}).waitFor();
    await input.setInputFiles({name:'pilot.json',mimeType:'application/json',buffer:payload});
    await page.getByText('Package matches trusted release fingerprint',{exact:true}).waitFor();
    assert.equal(await packageBytes(page),committed);
  }
  await input.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.getByText('Unsupported package format or source',{exact:true}).waitFor();
  assert.equal(await packageBytes(page),committed);
  hold=true;await click(page,'Prepare pilot');
  await page.getByRole('button',{name:'Cancel preparation',exact:true}).waitFor();
  for(let i=0;i<100&&!release;i++)await new Promise(resolve=>setTimeout(resolve,50));
  assert.ok(release);await click(page,'Cancel preparation');release();
  await page.getByText('Preparation cancelled; previous package retained.',{exact:true}).waitFor();
  assert.equal(await packageBytes(page),committed);hold=false;
  await click(page,'Close');await click(page,'Show pilot');
  await context.setOffline(true);
  await page.close();
  page=await open(); // new document, same persisted browser profile, no network
  await status(page,/App offline: prepared/);
  await status(page,/Map: local pilot/);
  await click(page,'Show pilot');
  await page.getByText(/Offline pilot · selected features only|Partial coverage · outside pilot is blank/).waitFor();
  await page.locator('.leaflet-offlineGeography-pane canvas').waitFor({state:'visible'});
  assert.deepEqual(await snap(page),first);
  await click(page,'Field overview');
  await page.getByText('Developer and demonstration tools',{exact:true}).click();
  const noticeOpened = page.waitForEvent('popup');
  await page.getByRole('link',{name:'Browser notices',exact:true}).click();
  const notices = await noticeOpened;
  const noticeUrl = new URL('/third-party-notices.txt',url).href;
  await notices.waitForURL(noticeUrl,{waitUntil:'domcontentloaded'});
  assert.equal(await notices.evaluate(()=>navigator.onLine),false);
  const noticeText = await notices.locator('body').innerText();
  for (const entry of ['react-dom','tailwindcss','JSZip browser distribution','Jean-loup Gailly and Mark Adler']) {
    assert.ok(noticeText.includes(entry),'Missing browser notice: '+entry);
  }
  await notices.close();
  await click(page,'Close');
  await click(page,'Add marker');await click(page,'Use pin location');
  await page.getByRole('textbox',{name:'Notes and details'}).fill('Second synthetic observation offline');
  await click(page,'Save local marker');const second=await snap(page);assert.equal(second.markers.length,2);
  await page.reload();assert.deepEqual(await snap(page),second);
  await context.setOffline(false);
  await modal(page);
  await page.getByText(/Browser reports connected/).waitFor();
  await click(page,'Prepare pilot');await page.getByText('Package saved and read back successfully.',{exact:true}).waitFor();
  assert.ok(requested>=2);assert.ok(await packageBytes(page));
  await click(page,'Remove coverage');await page.getByText('Removal verified.',{exact:true}).waitFor();
  assert.equal(await packageBytes(page),null);assert.deepEqual(await snap(page),second);
  await click(page,'Close');await page.getByText('No offline geographical coverage',{exact:true}).waitFor();
  // Browser storage removal via DevTools protocol models cache eviction without clearing operational localStorage.
  await modal(page);await click(page,'Prepare pilot');await page.getByText('Package saved and read back successfully.',{exact:true}).waitFor();await click(page,'Close');
  const cdp=await context.newCDPSession(page);
  await context.setOffline(true);
  await page.waitForFunction(()=>!navigator.onLine);
  await cdp.send('Storage.clearDataForOrigin',{origin:new URL(url).origin,storageTypes:'cache_storage'});
  // CDP clears actual origin cache storage; verify before triggering the readiness check.
  const cacheEntries=await page.evaluate(async()=>{const keys=await caches.keys();return (await Promise.all(keys.map(async k=>(await (await caches.open(k)).keys()).length))).reduce((a,b)=>a+b,0);});
  assert.equal(cacheEntries,0,'CacheStorage entries remain after browser clear');
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await status(page,/App offline: not verified/);
  await page.getByText('No offline geographical coverage',{exact:true}).waitFor();
  assert.deepEqual(await snap(page),second);
  await context.setOffline(false);
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await status(page,/App offline: prepared/,{timeout:30000});
  await modal(page);await click(page,'Prepare pilot');await page.getByText('Package saved and read back successfully.',{exact:true}).waitFor();
  await click(page,'Close');await context.setOffline(true);await page.reload();
  await status(page,/App offline: prepared/);assert.deepEqual(await snap(page),second);
  await context.close();
  console.log('PASS: controlled browser CacheStorage eviction, missing-state detection, online shell repair, geographical re-preparation and offline reload');
  console.log('PASS: '+(process.env.CA_REAL_PILOT?'real imported pilot':'synthetic pilot fixture')+'; cold offline page, refresh, local writes, invalid import, interrupted preparation, recovery, verified removal.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
