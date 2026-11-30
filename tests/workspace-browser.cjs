const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
  const key='core-awareness.workspace.v1';
  const url='http://127.0.0.1:4173';
  async function profile(){
    const context=await browser.newContext({viewport:{width:390,height:844}});
    await context.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
    const page=await context.newPage();
    page.on('dialog',d=>d.accept());
    await page.goto(url);
    return {context,page};
  }
  const snapshot=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),key);
  const click=(page,name)=>page.getByRole('button',{name,exact:true}).click();
  try{
    const {context,page}=await profile();
    await click(page,'Add marker');
    await click(page,'Cancel placement');
    assert.equal(await snapshot(page),null);
    await click(page,'Add marker');
    await click(page,'Use pin location');
    await page.getByPlaceholder('e.g. 2 adults stranded, requires winch extraction...').fill('Synthetic water observation');
    await click(page,'Save local marker');
    const first=await snapshot(page);
    assert.equal(first.markers.length,1);
    assert.equal(first.changes.length,1);
    await page.reload();
    await click(page,'View fictional demo');
    assert.deepEqual(await snapshot(page),first);
    await click(page,'Open local workspace');
    await click(page,'Set manual position');
    await click(page,'Use pin location');
    const saved=await snapshot(page);
    assert.equal(saved.manualPosition.source,'manual');
    await page.reload();
    assert.deepEqual(await snapshot(page),saved);
    await page.getByTitle('Local GeoJSON and offline limitations').click();
    const downloaded=page.waitForEvent('download');
    await click(page,'Export complete workspace JSON');
    const download=await downloaded;
    const path=await download.path();
    const fs=require('node:fs');
    const contents=fs.readFileSync(path);
    assert.deepEqual(JSON.parse(contents),saved);
    const other=await profile();
    await other.page.getByTitle('Local GeoJSON and offline limitations').click();
    await other.page.locator('input[accept=".json"]').setInputFiles({name:'workspace.json',mimeType:'application/json',buffer:contents});
    await other.page.getByText('Workspace restored.',{exact:true}).waitFor();
    assert.deepEqual(await snapshot(other.page),saved);
    await click(other.page,'Delete saved workspace');
    assert.equal(await snapshot(other.page),null);
    await other.context.close();
    await context.close();
    console.log('PASS: browser placement cancellation, creation, reload, demo isolation, manual position, export, clean-profile restore and deletion');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
