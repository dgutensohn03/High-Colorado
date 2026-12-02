import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile, rm } from 'node:fs/promises';
const base=process.env.AUDIT_URL||'http://127.0.0.1:4173/High-Colorado/';
const out=process.env.AUDIT_OUTPUT||'audit-results';
await mkdir(out,{recursive:true});
const profiles=[
 [chromium,'desktop',{width:1440,height:1000}],
 [chromium,'tablet',{width:820,height:1180}],
 [webkit,'mobile',{width:390,height:844}]
];
const results=[];
for(const [engine,name,viewport] of profiles){
 const browser=await engine.launch();
 const context=await browser.newContext({viewport,reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'});
 const page=await context.newPage();
 const errors=[];
 let failAlerts=false;
 page.on('pageerror',e=>errors.push(e.message));
 // Make external dependency failures repeatable; no live weather or map traffic.
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin===new URL(base).origin)return route.continue();
  if(url.hostname==='api.weather.gov'){
   const headers={'access-control-allow-origin':'*','content-type':'application/geo+json'};
   let status=200,body;
   if(url.pathname.startsWith('/points/'))body={properties:{forecast:'https://api.weather.gov/test-daily',forecastHourly:'https://api.weather.gov/test-hourly'}};
   else if(url.pathname.startsWith('/alerts/')){status=failAlerts?503:200;body=failAlerts?{title:'fixture failure'}:{features:[]};}
   else body={properties:{periods:[{name:'Test day',isDaytime:true,temperature:36,temperatureUnit:'F',shortForecast:'Fixture clear',windSpeed:'10 mph',windDirection:'W',startTime:'2026-12-02T15:00:00Z',probabilityOfPrecipitation:{value:20}}]}};
   return route.fulfill({status,headers,body:JSON.stringify(body)});
  }
  if(url.hostname==='commons.wikimedia.org')return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:'{"query":{"pages":{}}}'});
  return route.abort();
 });
 const go=async(path)=>{const r=await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'});assert.ok(r?.ok(),path+' HTTP status');await page.locator('h1').first().waitFor({state:'visible'});};
 const capture=async(label)=>{
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:out+'/'+name+'-'+label+'.png',animations:'disabled'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' '+label+' document overflow');
 };
 try{
  await go('index.html');await capture('home');
  if(viewport.width<=900){
   const nav=page.getByRole('navigation',{name:'Mobile navigation'});
   await nav.waitFor({state:'visible'});
   const box=await nav.boundingBox();assert.ok(box&&box.x>=0&&box.x+box.width<=viewport.width+1);
   await nav.getByRole('link',{name:/Explore/}).click();
  }else await go('explore.html');
  // Map dependency is intentionally unavailable. Discovery must remain usable.
  await page.locator('#listView').waitFor({state:'visible'});
  assert.ok(await page.locator('[data-view="map"]').isDisabled());
  await page.getByLabel('Search peaks').fill('Mount Elbert');
  const peak=page.locator('[data-open="mount-elbert"]');
  await peak.waitFor({state:'visible'});
  assert.equal(await page.locator('#peakGrid [data-open]').count(),1);
  await capture('explore');
  await peak.click();
  await page.locator('#heroName').waitFor({state:'visible'});
  assert.equal(await page.locator('#heroName').textContent(),'Mount Elbert');
  await page.locator('#weather').getByText('Fixture clear',{exact:true}).first().waitFor();
  assert.match(await page.locator('#trailMapNote').textContent(),/unavailable/i);
  await capture('peak-detail');
  // Select a trip from the fallback list, edit its time, and persist through reload.
  await go('planner.html');
  await page.locator('#plannerBrowseList').waitFor({state:'visible'});
  await page.locator('#clearTrip').click();
  await page.locator('[data-pcard-toggle="mount-elbert"]').click();
  await page.locator('[data-pcard-toggle="mount-massive"]').click();
  await page.waitForFunction(()=>document.getElementById('daysLabel').textContent==='2 climb days');
  await page.locator('[data-time="mount-elbert"]').fill('05:15');
  await page.locator('[data-time="mount-elbert"]').dispatchEvent('change');
  await page.locator('#saveBtn').click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('high-colorado-demo-v1')).peakIds),['mount-elbert','mount-massive']);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('daysLabel').textContent==='2 climb days');
  assert.equal(await page.locator('[data-time="mount-elbert"]').inputValue(),'05:15');
  await page.locator('#weatherBody').getByText('Fixture clear',{exact:true}).first().waitFor();
  await capture('planner');
  // Weather errors must not masquerade as a successful alert check.
  await go('conditions.html');
  await page.waitForFunction(()=>document.getElementById('fresh').textContent.startsWith('Updated'));
  assert.match(await page.locator('#alerts').textContent(),/No active alerts returned/);
  await capture('conditions');
  failAlerts=true;
  await page.locator('#refresh').click();
  await page.waitForFunction(()=>document.getElementById('fresh').textContent==='Unavailable');
  assert.match(await page.locator('#weather').textContent(),/Live data unavailable/);
  assert.doesNotMatch(await page.locator('#alerts').textContent(),/No active alerts/);
  await capture('weather-failure');
  failAlerts=false;
  await page.locator('#refresh').click();
  await page.waitForFunction(()=>document.getElementById('fresh').textContent.startsWith('Updated'));
  await go('learn.html');await capture('learn');
  if(name==='desktop'){
   // Use a separate context with a real service worker, and no request routing.
   const saved=await page.evaluate(()=>localStorage.getItem('high-colorado-demo-v1'));
   const offlineContext=await browser.newContext({viewport,reducedMotion:'reduce'});
   try{
    const offlinePage=await offlineContext.newPage();
    offlinePage.on('pageerror',e=>errors.push(e.message));
    await offlinePage.goto(new URL('learn.html',base).href,{waitUntil:'domcontentloaded'});
    await offlinePage.evaluate(async(saved)=>{localStorage.setItem('high-colorado-demo-v1',saved);await navigator.serviceWorker.ready;},saved);
    await offlinePage.waitForFunction(()=>!!navigator.serviceWorker.controller);
    // Network emulation may not cover a service worker's own fetches.
    // The local server also drops TCP connections while this marker exists.
    await writeFile(process.env.AUDIT_OFFLINE_MARKER||'/tmp/hc-offline','offline');
    await offlineContext.setOffline(true);
    await offlinePage.goto(new URL('planner.html',base).href,{waitUntil:'domcontentloaded'});
    await offlinePage.waitForFunction(()=>document.getElementById('daysLabel').textContent==='2 climb days');
    await offlinePage.locator('#plannerBrowseList').waitFor({state:'visible'});
    await offlinePage.screenshot({path:out+'/'+name+'-offline-planner.png'});
    await offlinePage.goto(new URL('missing-offline-page.html',base).href,{waitUntil:'domcontentloaded'});
    await offlinePage.getByRole('heading',{name:'High Colorado is offline.'}).waitFor();
    await offlinePage.screenshot({path:out+'/'+name+'-offline-fallback.png'});
    await rm(process.env.AUDIT_OFFLINE_MARKER||'/tmp/hc-offline',{force:true});
    await offlineContext.setOffline(false);
    const response=await offlinePage.goto(new URL('index.html',base).href,{waitUntil:'domcontentloaded'});
    assert.ok(response?.ok(),'online recovery');
   }finally{await rm(process.env.AUDIT_OFFLINE_MARKER||'/tmp/hc-offline',{force:true});await offlineContext.close();}
  }
  assert.deepEqual(errors,[],name+' uncaught page errors');
  results.push({name,status:'passed'});console.log(name+' passed');
 }catch(e){
  results.push({name,status:'failed',error:String(e),pageErrors:errors});
  await page.screenshot({path:out+'/'+name+'-failure.png'}).catch(()=>{});
  console.error(name,e,errors);
 }finally{await browser.close();}
}
await writeFile(out+'/results.json',JSON.stringify(results,null,2));
assert.ok(results.every(r=>r.status==='passed'),'One or more browser profiles failed');
