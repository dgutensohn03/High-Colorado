const {test}=require('node:test');
const assert=require('node:assert/strict');
const s=require('../trip-storage.js');
const defaults={peakIds:[],startDate:'2026-12-02',startTimes:{},gear:{Water:true,Layers:false}};
test('deduplicate and validate known trip fields',()=>{const state=s.normalize({peakIds:['a','x','a','b'],startDate:'2026-02-30',startTimes:{a:'04:30',b:'99:10',x:'05:00'},gear:{Water:false,Layers:'yes'},extra:123},defaults,['a','b']);assert.deepEqual(state,{peakIds:['a','b'],startDate:'2026-12-02',startTimes:{a:'04:30'},gear:{Water:false,Layers:false}})});
test('corrupt storage recovers to defaults',()=>assert.deepEqual(s.read({getItem:()=>'{broken'},'trip',defaults,['a']),defaults));
test('denied reads and writes do not interrupt planning',()=>{const storage={getItem(){throw Error('denied')},setItem(){throw Error('quota')}};assert.deepEqual(s.read(storage,'trip',defaults,['a']),defaults);assert.equal(s.write(storage,'trip',defaults),false)});
test('valid data can round trip',()=>{let saved;const storage={getItem:()=>saved,setItem:(key,value)=>saved=value};const state={...defaults,peakIds:['a'],startTimes:{a:'05:00'}};assert.ok(s.write(storage,'trip',state));assert.deepEqual(s.read(storage,'trip',defaults,['a']),state)});
