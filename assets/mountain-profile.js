// Calcul météo autonome : profil vertical, thermomètre mouillé et isothermie.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const LOCAL_ALTS=[450,700,1000,1300,1700,2000,2300,2600,2850,3200,3600];
const OBSERVATIONS_URL=''; // Endpoint HTTPS JSON accessible en CORS. Jeton Météo-France sur serveur, JAMAIS dans GitHub Pages.
const SNOW_TW_THRESHOLD=1.0; // seuil empirique (°C) du thermomètre mouillé, ajustable après validation
const VALTHORENS={lat:45.298463,lon:6.5821178};
let obsValid=[];
function satPressure(t){return 6.112*Math.exp(17.62*t/(243.12+t))}
function wetBulbC(t,rh,a){
 if(!Number.isFinite(t)||!Number.isFinite(rh))return null;
 const vapor=satPressure(t)*clamp(rh,1,100)/100;
 const pressure=1013.25*Math.pow(1-2.25577e-5*clamp(a,0,5000),5.2559);
 let low=t-35,high=t;
 for(let n=0;n<28;n++){
  const mid=(low+high)/2,psychro=.00066*(1+.00115*mid)*pressure*(t-mid);
  if(satPressure(mid)-psychro>vapor)high=mid;else low=mid;
 }
 return (low+high)/2;
}
function modelValue(doc,key,i,useCurrent=false){
 const cur=useCurrent&&doc&&doc.current&&doc.current[key];
 if(Number.isFinite(cur))return cur;
 const hourly=doc&&doc.hourly&&doc.hourly[key];
 return Array.isArray(hourly)&&Number.isFinite(hourly[i])?hourly[i]:null;
}
function haversineKm(a,b){
 const rad=Math.PI/180,dlat=(b.lat-a.lat)*rad,dlon=(b.lon-a.lon)*rad;
 const h=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2;
 return 12742*Math.asin(Math.min(1,Math.sqrt(h)));
}
// Schéma du proxy facultatif : {stations:[{name,lat,lon,altitude,time,temperature,humidity,precipitation_1h}]}
function cleanObservations(payload,now=Date.now()){
 const candidates=Array.isArray(payload&&payload.stations)?payload.stations:[];
 return candidates.filter(o=>{
  if(typeof o.name!=='string'||!o.name.trim())return false;
  if(![o.lat,o.lon,o.altitude,o.temperature].every(Number.isFinite))return false;
  if(!Number.isFinite(Date.parse(o.time)))return false;
  if(Math.abs(now-Date.parse(o.time))>60*60000)return false;
  if(haversineKm(VALTHORENS,o)>20)return false;
  if(o.altitude<150||o.altitude>3700)return false;
  if(Number.isFinite(o.humidity)&&(o.humidity<0||o.humidity>100))return false;
  if(Number.isFinite(o.precipitation_1h)&&(o.precipitation_1h<0||o.precipitation_1h>100))return false;
  return true;
 }).slice(0,20);
}
async function getLocalObservations(){
 if(!OBSERVATIONS_URL)return [];
 try{
  const u=new URL(OBSERVATIONS_URL,location.href);
  if(u.protocol!=='https:')throw Error('Observations HTTPS requis');
  const r=await fetch(u.toString(),{cache:'no-store'});
  if(!r.ok)throw Error('observations HTTP '+r.status);
  return cleanObservations(await r.json());
 }catch(e){console.warn('Observations locales indisponibles :',e);return []}
}
function observedProfileCorrection(p,modelColumn){
 if(!obsValid.length)return {t:p.t,rh:p.rh,used:false};
 let sum=0,tsum=0,hsum=0,hweights=0;
 for(const obs of obsValid){
  const dz=Math.abs(obs.altitude-p.a),dist=haversineKm(VALTHORENS,obs);
  if(dz>650||dist>20)continue;
  const neigh=modelColumn.filter(x=>Number.isFinite(x.t)).sort((a,b)=>Math.abs(a.a-obs.altitude)-Math.abs(b.a-obs.altitude));
  if(!neigh.length)continue;
  const ref=neigh[0];const modelAtStation=ref.t-6.5*(obs.altitude-ref.a)/1000;
  const w=(1-dz/650)*(1-dist/20);
  if(w<=0)continue;
  tsum+=w*clamp(obs.temperature-modelAtStation,-2,2);
  sum+=w;
  if(Number.isFinite(obs.humidity)&&Number.isFinite(ref.rh)){hsum+=w*clamp(obs.humidity-ref.rh,-20,20);hweights+=w}
 }
 if(!sum)return {t:p.t,rh:p.rh,used:false};
 const effective=Math.min(1,sum);
 return {t:p.t+effective*tsum/sum,rh:Number.isFinite(p.rh)&&hweights?p.rh+Math.min(1,hweights)*hsum/hweights:p.rh,used:true};
}
function verticalTransition(col,key,threshold){
 const points=col.filter(x=>Number.isFinite(x[key])).sort((a,b)=>a.a-b.a);
 if(points.length<2)return null;
 let crossing=null;
 for(let i=1;i<points.length;i++){
  const lo=points[i-1],hi=points[i];
  if(lo[key]>threshold&&hi[key]<=threshold)
   crossing=lo.a+(lo[key]-threshold)*(hi.a-lo.a)/(lo[key]-hi[key]);
 }
 if(crossing!==null)return clamp(crossing,0,5000);
 if(points.every(p=>p[key]<=threshold))return points[0].a;
 const top=points[points.length-1],below=points[points.length-2];
 if(top[key]>threshold){
  const lapse=clamp((below[key]-top[key])*1000/(top.a-below.a),4,9);
  return clamp(top.a+(top[key]-threshold)*1000/lapse,0,5000);
 }
 return points[0].a;
}
function estimateLpn(docs,i,useCurrent=false){
 const raw=LOCAL_ALTS.map(a=>{
  const doc=docs[MODEL_POINTS.findIndex(p=>p.a===a)];
  return {a,t:modelValue(doc,'temperature_2m',i,useCurrent),rh:modelValue(doc,'relative_humidity_2m',i,useCurrent)};
 }).filter(p=>Number.isFinite(p.t));
 if(raw.length<4)return null;
 const observed=useCurrent?raw.map(p=>({...p,...observedProfileCorrection(p,raw)})):raw;
 const column=observed.map(p=>({...p,tw:wetBulbC(p.t,p.rh,p.a)}));
 const iso0=verticalTransition(column,'t',0);
 const wet=column.filter(p=>Number.isFinite(p.tw));
 const humidityOK=wet.length>=Math.max(4,Math.ceil(column.length*.75));
 const tw0=humidityOK?verticalTransition(wet,'tw',0):null;
 const initial=humidityOK?verticalTransition(wet,'tw',SNOW_TW_THRESHOLD):iso0;
 if(!Number.isFinite(initial))return null;
 const base=docs[MODEL_POINTS.findIndex(p=>p.a===1300)];
 const hourly=base&&base.hourly&&base.hourly.precipitation||[];
 const precipitationAt=j=>j>=0&&Number.isFinite(hourly[j])?Math.max(0,hourly[j]):0;
 const rate=useCurrent?modelValue(base,'precipitation',i,true):precipitationAt(i);
 const modelRate=Number.isFinite(rate)?Math.max(0,rate):precipitationAt(i);
 const nearbyWet=obsValid.filter(x=>haversineKm(VALTHORENS,x)<=12&&Math.abs(x.altitude-1300)<=600&&Number.isFinite(x.precipitation_1h));
 // Observations pour l'heure en cours seulement, jamais appliquées au futur.
 const observedRate=useCurrent&&nearbyWet.length?
  nearbyWet.reduce((s,x)=>s+x.precipitation_1h,0)/nearbyWet.length:null;
 const effectiveRate=Number.isFinite(observedRate)?clamp(.5*modelRate+.5*observedRate,0,30):modelRate;
 const past1=precipitationAt(i-1),past2=precipitationAt(i-2);
 const intensity=(2*effectiveRate+past1+.5*precipitationAt(i+1))/3.5;
 const persistence=[past2,past1,effectiveRate].filter(x=>x>=.75).length;
 const wind=modelValue(base,'wind_speed_10m',i,useCurrent);
 const near=column.filter(p=>p.a>=900&&p.a<=1950);
 const canCool=near.some(p=>Number.isFinite(p.tw)&&p.tw>=-.7&&p.tw<=2.8&&p.t<=4.2&&p.rh>=72);
 const wetLevel=Number.isFinite(tw0)?tw0:iso0;
 const inversion=column.some((p,j)=>j>1&&j<column.length-1&&p.t>column[j-1].t+1.5);
 const allowIsothermy=humidityOK&&canCool&&iso0<=2700&&iso0>=750&&
   effectiveRate>=1.5&&persistence>=2&&Number.isFinite(wind)&&wind<=22&&!inversion&&
   initial>=950&&wetLevel<=2700;
 // Intensité et persistance pilotent la correction ; jamais −300 m arbitrairement
 // en l'absence d'un épisode suffisamment intense.
 const strength=clamp((intensity-1)/3,0,1);
 const persist=clamp((persistence-1)/2,0,1);
 const windFactor=clamp((24-wind)/16,0,1);
 const humidFactor=clamp((near.reduce((s,x)=>s+(Number.isFinite(x.rh)?x.rh:0),0)/Math.max(1,near.length)-70)/25,0,1);
 const isoDrop=allowIsothermy?Math.round(270*strength*persist*windFactor*(.4+.6*humidFactor)):0;
 const level=clamp(Math.round((initial-isoDrop)/50)*50,0,5000);
 return {level,iso0,tw0,isoDrop,allowIsothermy,humidityOK,modelRate,
  effectiveRate,persistence,intensity,obsUsed:column.some(p=>p.used)||Number.isFinite(observedRate)};
}

const MODEL_POINTS=LOCAL_ALTS.map(a=>({a,lat:VALTHORENS.lat,lon:VALTHORENS.lon}));
export async function fetchMountainProfile(signal){
 const q=new URLSearchParams({
  latitude:MODEL_POINTS.map(p=>p.lat).join(','),
  longitude:MODEL_POINTS.map(p=>p.lon).join(','),
  elevation:MODEL_POINTS.map(p=>p.a).join(','),
  current:'temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation',
  hourly:'temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation',
  past_days:'1',forecast_days:'2',timezone:'Europe/Paris'
 });
 const response=await fetch('https://api.open-meteo.com/v1/forecast?'+q,{signal});
 if(!response.ok)throw Error('Profil météo HTTP '+response.status);
 const docs=await response.json();
 if(!Array.isArray(docs)||docs.length!==MODEL_POINTS.length)throw Error('Profil météo incomplet');
 const base=docs[MODEL_POINTS.findIndex(p=>p.a===1300)];
 const now=String(base?.current?.time||'').slice(0,13);
 const index=base?.hourly?.time?.findIndex(t=>t.slice(0,13)===now)??-1;
 if(index<0)throw Error('Heure du profil indisponible');
 const result=estimateLpn(docs,index,true);
 if(!result)throw Error('Profil météo insuffisant');
 const today=now.slice(0,10);
 const tomorrow=new Date(Date.parse(today+'T00:00:00Z')+86400000).toISOString().slice(0,10);
 const hours=base.hourly.time.map((t,i)=>({t,i})).filter(x=>x.t.startsWith(tomorrow));
 const levels=hours.map(x=>estimateLpn(docs,x.i,false)?.level).filter(Number.isFinite);
 const tomorrowRange=levels.length>=18?[Math.min(...levels),Math.max(...levels)]:null;
 return {lpn:result.level,iso0:Number.isFinite(result.iso0)?Math.round(result.iso0/50)*50:null,tomorrowRange};
}
