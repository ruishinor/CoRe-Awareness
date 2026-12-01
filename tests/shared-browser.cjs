const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
  const origin='http://127.0.0.1:4174';
  const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
  async function profile(name){
    const context=await browser.newContext({viewport:{width:1100,height:850},geolocation:{latitude:59.91,longitude:10.75,accuracy:15},permissions:['geolocation']});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();page.on('dialog',d=>d.accept());
    await page.goto(origin+'/shared');
    await click(page,'Enroll account');
    await page.getByLabel('Account name').fill(name);
    await page.getByLabel('Password',{exact:true}).fill('synthetic-password-123');
    await page.getByLabel('Pilot enrollment key').fill(process.env.CORE_SHARED_ENROLLMENT_KEY);
    await click(page,'Enroll');
    await page.getByText('Signed in as '+name,{exact:true}).waitFor();
    return {page,context};
  }
  try{
    const a=await profile('browser-alice'),b=await profile('browser-bob');
    await a.page.getByLabel('Create session').fill('Browser exercise');
    await click(a.page,'Create session');
    await a.page.getByText(/Connected · revision/).waitFor();
    await click(a.page,'Create one-time invite');
    const inviteLine=a.page.getByText(/^Invite \(expires in one hour\): /);
    await inviteLine.waitFor();
    await b.page.getByLabel('One-time invitation').fill((await inviteLine.innerText()).split(': ')[1]);
    await click(b.page,'Join session');
    await b.page.getByText(/Connected · revision/).waitFor();
    await click(b.page,'Offline geography');
    const fixture={schema:1,id:'oslo-north',source:'OpenStreetMap',license:'ODbL-1.0',snapshot:'2026-01-01T00:00:00.000Z',bounds:[10.72,59.94,10.76,59.96],features:[{type:'Feature',properties:{kind:'path',osmId:1},geometry:{type:'LineString',coordinates:[[10.73,59.945],[10.75,59.955]]}}]};
    await b.page.getByLabel('Import prepared pilot JSON').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
    await b.page.getByText('Package imported and read back successfully.',{exact:true}).waitFor();
    await click(b.page,'Offline geography');
    await click(b.page,'Show pilot');
    await b.page.locator('.leaflet-offlineGeography-pane canvas').waitFor({state:'visible'});
    await b.context.setOffline(true);
    await b.page.getByRole('button',{name:'Add marker',exact:true}).waitFor({state:'hidden'});
    await b.page.getByText(/Disconnected \/ checking · last view only/).waitFor({timeout:20000});
    await b.page.locator('.leaflet-offlineGeography-pane canvas').waitFor({state:'visible'});
    await b.context.setOffline(false);
    await b.page.getByText(/Connected · revision/).waitFor({timeout:20000});
    await click(b.page,'Add marker');
    await click(b.page,'Use pin location');
    await b.page.getByLabel('Remarks').fill('Synthetic browser marker');
    // Hold one background GET across the deliberate submit; the mutation must not be dropped.
    let releasePoll;const heldPoll=new Promise(resolve=>{releasePoll=resolve;});
    const sessionUrl=url=>/\/api\/shared\/sessions\/[^/]+$/.test(url.pathname);
    await b.page.route(sessionUrl,async route=>{await heldPoll;await route.continue().catch(()=>{});},{times:1});
    try{
      await b.page.waitForRequest(req=>req.method()==='GET'&&sessionUrl(new URL(req.url())),{timeout:15000});
      await click(b.page,'Submit marker');
      await b.page.getByRole('button',{name:'Synthetic browser marker · r1',exact:true}).waitFor({timeout:15000});
    }finally{releasePoll();}
    await a.page.getByRole('button',{name:'Synthetic browser marker · r1',exact:true}).waitFor();
    await b.page.getByLabel('Message',{exact:true}).fill('Synthetic browser message');
    await click(b.page,'Send message');
    await a.page.getByText('browser-bob: Synthetic browser message',{exact:true}).waitFor();
    assert.equal(await a.page.getByRole('button',{name:'Synthetic browser marker · r1',exact:true}).count(),1);
    await click(b.page,'Share current position once');
    await b.page.getByText('Current fix visible to members.',{exact:false}).waitFor();
    await click(b.page,'Revoke position');
    await b.page.getByText('No current shared fix.',{exact:false}).waitFor();
    await click(a.page,'Remove');
    await b.page.getByText(/Access unavailable/).waitFor();
    console.log('PASS: two isolated browser profiles; enrollment, invite, map marker convergence, message, location sharing/revocation and removal');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
