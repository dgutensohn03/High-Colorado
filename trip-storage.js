/* Validate persisted trip fields at the browser boundary. */
(function(root){
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 const validTime=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
 function normalize(raw,defaults,ids){
  const value=object(raw)?raw:{};
  const allowed=new Set(ids);
  const peakIds=Array.isArray(value.peakIds)?[...new Set(value.peakIds.filter(id=>allowed.has(id)))]:[...defaults.peakIds];
  const startTimes=Object.fromEntries(ids.filter(id=>validTime(value.startTimes?.[id])).map(id=>[id,value.startTimes[id]]));
  const gear=Object.fromEntries(Object.entries(defaults.gear).map(([key,checked])=>[key,typeof value.gear?.[key]==='boolean'?value.gear[key]:checked]));
  return {peakIds,startDate:validDate(value.startDate)?value.startDate:defaults.startDate,startTimes,gear};
 }
 function read(storage,key,defaults,ids){try{return normalize(JSON.parse(storage.getItem(key)||'null'),defaults,ids)}catch{return normalize(null,defaults,ids)}}
 function write(storage,key,state){try{storage.setItem(key,JSON.stringify(state));return true}catch{return false}}
 root.HCTripStorage={normalize,read,write,validDate,validTime};if(typeof module!=='undefined')module.exports=root.HCTripStorage;
})(globalThis);
