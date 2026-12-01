const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 const url='http://127.0.0.1:4173',key='core-awareness.workspace.v1';
 const output=process.env.FIELD_SCREENSHOTS||'field-screenshots';fs.mkdirSync(output,{recursive:true});
 const results=[];
 async function run(viewport,label){
  const mobile=label==='mobile';
  const context=await browser.newContext({viewport,reducedMotion:'reduce',hasTouch:mobile,isMobile:mobile});
  await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const page=await context.newPage();
  page.on('dialog',d=>d.accept());
  await page.goto(url);
  const click=name=>{const control=page.getByRole('button',{name,exact:true});return mobile?control.tap():control.click();};
  const snapshot=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),key);
  await page.screenshot({path:path.join(output,label+'-map.png')});
  const fraction=await page.locator('main').evaluate(el=>{const b=el.getBoundingClientRect();return b.width*b.height/(innerWidth*innerHeight);});
  results.push(label+': map container occupies '+(100*fraction).toFixed(1)+'% of viewport; overlays not subtracted');
  const opener=page.getByRole('button',{name:'Field overview',exact:true});
  await opener.focus();await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Field overview'});await dialog.waitFor();
  assert.ok(await dialog.evaluate(d=>d.open&&d.contains(document.activeElement)));
  for(let i=0;i<8;i++){await page.keyboard.press('Tab');assert.ok(await dialog.evaluate(d=>d.contains(document.activeElement)||document.activeElement===document.body),'focus moved into background');}
  await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
  assert.ok(await opener.evaluate(el=>document.activeElement===el),'focus did not return to opener');
  results.push(label+': keyboard modal containment and focus restoration — PASS');
  await page.locator('header summary').click();await page.getByTitle('Local GeoJSON and offline limitations').click();
  const data={type:'FeatureCollection',features:[{type:'Feature',properties:{type:'WATER',remarks:'Synthetic water station',timestamp:Date.now()-3600000},geometry:{type:'Point',coordinates:[10.75,59.91]}},{type:'Feature',properties:{name:'Exercise area',assignedTeam:'Volunteer A'},geometry:{type:'Polygon',coordinates:[[[10.75,59.91],[10.76,59.91],[10.76,59.92],[10.75,59.92],[10.75,59.91]]]}}]};
  await page.locator('input[accept=".geojson,.json"]').setInputFiles({name:'exercise.geojson',mimeType:'application/geo+json',buffer:Buffer.from(JSON.stringify(data))});
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'null')?.sectors.length===1,key);
  await click('Close');
  await click('Field overview');
  await page.getByRole('button',{name:/Water.*Synthetic water station/}).click();
  await page.getByText(/Review needed/).waitFor();
  await page.screenshot({path:path.join(output,label+'-stale-record.png')});
  results.push(label+': locate resource and identify stale observation — PASS');
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(),0);
  await click('Add marker');await click('Use pin location');
  await page.getByRole('group',{name:'Choose a record category'}).waitFor();
  const closeMarker=page.getByRole('button',{name:'Close marker form'});
  const closeBounds=await closeMarker.boundingBox();assert.ok(closeBounds&&closeBounds.width>=44&&closeBounds.height>=44,'close target too small');
  assert.ok(await page.getByRole('textbox',{name:'Notes and details'}).evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=16),'mobile input text too small');
  await page.getByRole('textbox',{name:'Notes and details'}).fill('Synthetic blocked footpath');
  await page.screenshot({path:path.join(output,label+'-marker-form.png')});
  await click('Save local marker');
  assert.equal((await snapshot()).markers.length,2);
  results.push(label+': add observation — PASS');
  await click('Field overview');
  const newRecord=page.getByRole('button',{name:/Hazard.*Synthetic blocked footpath/});
  assert.match(await newRecord.innerText(),/Reported · less than 1 min ago/,'fresh local record should not be future-dated');
  await newRecord.click();
  await page.getByRole('checkbox',{name:'Mark resolved locally'}).check();
  await click('Save local changes');
  assert.ok((await snapshot()).markers.find(m=>m.remarks==='Synthetic blocked footpath').resolvedAt);
  await page.getByRole('button',{name:/Hazard.*Synthetic blocked footpath/}).click();await click('Delete record');
  assert.equal((await snapshot()).markers.length,1);
  await click('Restore last deleted record');assert.equal((await snapshot()).markers.length,2);
  results.push(label+': resolution, deletion and recovery — PASS');
  await page.getByRole('button',{name:/Exercise area/}).click();
  await click('In progress');
  assert.equal((await snapshot()).sectors[0].status,'in_progress');
  await page.screenshot({path:path.join(output,label+'-sector.png')});
  await click('Close');await click('Field overview');
  const pending=page.waitForEvent('download');await click('Export local handover');const download=await pending;
  const handover=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.equal(handover.shared,false);assert.equal(handover.acknowledged,false);assert.equal(handover.workspace.schemaVersion,6);assert.equal(handover.workspace.sectors[0].status,'in_progress');
  const recipient=await browser.newContext({viewport});
  await recipient.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const receivingPage=await recipient.newPage();receivingPage.on('dialog',d=>d.accept());await receivingPage.goto(url);
  await receivingPage.locator('header summary').click();await receivingPage.getByTitle('Local GeoJSON and offline limitations').click();
  await receivingPage.locator('input[accept=".json"]').setInputFiles({name:'handover.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(handover))});
  await receivingPage.getByText('Workspace restored.',{exact:true}).waitFor();
  assert.deepEqual(await receivingPage.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),handover.workspace);
  await recipient.close();
  results.push(label+': sector status and handover export/recipient restore — PASS');
  await page.screenshot({path:path.join(output,label+'-field-overview.png')});
  await page.keyboard.press('Escape');await page.reload();assert.equal((await snapshot()).markers.length,2);
  await context.close();
 }
 async function checkOverlays(viewport,label){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'});
  await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const page=await context.newPage();await page.goto(url);
  const settings=page.locator('header').first().locator('summary');
  const search=page.getByRole('textbox',{name:'Search address or saved place'});
  const area=page.getByRole('button',{name:'Areas',exact:true});
  await area.waitFor();
  const mapView=page.getByText('Map view',{exact:true});
  const fraction=async state=>{
   const n=await page.evaluate(()=>{
    const map=document.querySelector('main .leaflet-container');if(!map)return 0;
    const m=map.getBoundingClientRect();
    // Hit testing measures actual map input availability, not rectangles of closed details or transparent wrappers.
    // This is not a measurement of painted/visually unobscured pixels.
    let usable=0,total=0;
    const step=8;
    for(let y=step/2;y<innerHeight;y+=step)for(let x=step/2;x<innerWidth;x+=step){total++;const hit=document.elementFromPoint(x,y);if(x>=m.left&&x<m.right&&y>=m.top&&y<m.bottom&&hit?.closest('.leaflet-container')===map&&!hit.closest('[data-map-overlay],.leaflet-control'))usable++;}
    return usable/total;
   });results.push(label+' '+state+': sampled map input hit-test share '+(n*100).toFixed(1)+'% of viewport');return n;
  };
  await page.screenshot({path:path.join(output,label+'-initial-resting.png')});
  const resting=await fraction('resting');
  console.log(label+' resting '+(100*resting).toFixed(1)+'%; geometry '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('.map-workspace-header, main .leaflet-container,[data-map-overlay],main .leaflet-control')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return {element:e.getAttribute('data-map-overlay')||e.className,x:b.x,y:b.y,width:b.width,height:b.height};}))));
  const floor=label==='landscape'?.36:label==='narrow'?.37:.50;
  assert.ok(resting>floor,'resting map has too little interactive space: '+label+' '+resting);
  assert.equal(await page.locator('[data-map-overlay="map-actions"]').evaluate(e=>getComputedStyle(e).pointerEvents),'none','empty map action spacing must pass through input');
  assert.equal(await page.getByRole('button',{name:'Add marker',exact:true}).evaluate(e=>getComputedStyle(e).pointerEvents),'auto','primary map action remains interactive');
  assert.equal(await page.evaluate(()=>{const a=document.querySelector('[data-map-overlay="map-actions"]').getBoundingClientRect(),b=document.querySelector('[data-map-overlay="orientation"]').getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}),false,'orientation and map action clusters overlap');
  if(label==='landscape')assert.ok(await page.locator('main .leaflet-container').evaluate(e=>e.getBoundingClientRect().top)<90,'short wide viewport should not stack the header and search');
  const noCollision=async()=>assert.equal(await page.evaluate(()=>{const a=document.querySelector('[data-map-overlay="map-actions"]').getBoundingClientRect(),b=document.querySelector('[data-map-overlay="floating-actions"]').getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}),false,'Map actions and positioning controls collide');await noCollision();
  await search.fill('Synthetic');await page.getByRole('button',{name:'Close search'}).waitFor();await fraction('search expanded');
  await settings.click();assert.equal(await page.getByRole('button',{name:'Close search'}).count(),0);await fraction('settings expanded');
  await search.click();assert.equal(await settings.evaluate(e=>e.parentElement.open),false);
  await page.keyboard.press('Escape');assert.equal(await page.getByRole('button',{name:'Close search'}).count(),0);
  await mapView.click();await page.getByRole('button',{name:'Restore default map view'}).waitFor();await fraction('map view expanded');
  await page.keyboard.press('Escape');assert.equal(await mapView.evaluate(e=>e.parentElement.open),false);
  await area.click();await page.getByRole('button',{name:'Create area'}).waitFor();await fraction('areas expanded');
  await page.keyboard.press('Escape');assert.equal(await area.getAttribute('aria-expanded'),'false');
  await page.getByRole('button',{name:'Add marker',exact:true}).click();assert.ok(await fraction('marker placement')>.2);
  await page.getByRole('button',{name:'Cancel placement'}).click();
  await page.screenshot({path:path.join(output,label+'-overlay-resting.png')});
  await context.close();
 }
 try{await checkOverlays({width:320,height:568},'narrow');await checkOverlays({width:844,height:390},'landscape');await checkOverlays({width:768,height:1024},'tablet');await run({width:1280,height:800},'desktop');await run({width:390,height:844},'mobile');console.log(results.join('\n'));fs.writeFileSync(path.join(output,'results.txt'),results.join('\n')+'\nSynthetic automation only; not human/device validation.\n');}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
