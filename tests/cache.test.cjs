const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const scope='https://example.test/High-Colorado/';
function setup(network){
 const handlers={},deleted=[],saved=[],matches=[];
 const cache={addAll:async()=>{},put:async(req)=>saved.push(req.url),match:async(req)=>{matches.push(typeof req==='string'?req:req.url);return undefined}};
 const self={registration:{scope},addEventListener:(n,fn)=>handlers[n]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,URL,Response,fetch:network,caches:{open:async()=>cache,keys:async()=>['other-app','high-colorado-v1','high-colorado-v2.4-resilience'],delete:async k=>deleted.push(k)}});
 return {handlers,deleted,saved,matches};
}
test('activation deletes only obsolete High Colorado caches',async()=>{const x=setup();let pending;x.handlers.activate({waitUntil:p=>pending=p});await pending;assert.deepEqual(x.deleted,['high-colorado-v1'])});
test('external and sibling application requests are untouched',()=>{const x=setup();for(const url of ['https://api.weather.gov/points/1,2','https://example.test/PropertyOps/index.html'])x.handlers.fetch({request:{url,method:'GET',mode:'navigate'},respondWith:()=>assert.fail('intercepted unrelated request')})});
test('HTTP failures are not cached',async()=>{const x=setup(async()=>new Response('missing',{status:404}));let pending;x.handlers.fetch({request:{url:scope+'missing.html',method:'GET',mode:'navigate'},respondWith:p=>pending=p});assert.equal((await pending).status,404);assert.deepEqual(x.saved,[])});
test('successful navigation is cached',async()=>{const x=setup(async()=>new Response('ok'));let pending;x.handlers.fetch({request:{url:scope+'learn.html',method:'GET',mode:'navigate'},respondWith:p=>pending=p});assert.equal((await pending).status,200);assert.deepEqual(x.saved,[scope+'learn.html'])});
test('offline navigation consults only app cache and offline fallback',async()=>{const x=setup(async()=>{throw Error('offline')});let pending;x.handlers.fetch({request:{url:scope+'missing.html',method:'GET',mode:'navigate'},respondWith:p=>pending=p});await pending;assert.deepEqual(x.matches,[scope+'missing.html',scope+'offline.html'])});
