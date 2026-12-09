import { fetchMountainProfile } from './mountain-profile.js?v=7';
// Val Thorens : prototype indépendant de signalétique, sans affiliation officielle.
const SECTORS=[
 {id:'station',name:'VAL THORENS',altitude:2300,lat:45.298463,lon:6.5821178},
 {id:'chambre',name:'COL DE LA CHAMBRE',altitude:2850,lat:45.31422,lon:6.58109},
 {id:'caron',name:'CIME CARON',altitude:3200,lat:45.26340722,lon:6.56008461}
];
const LIFTS=[
 {name:'Funitel Péclet',aliases:['Funitel Péclet','Péclet','Funitel de Péclet']},
 {name:'TS Plein Sud',aliases:['TS Plein Sud','Plein Sud']},
 {name:'Funitel 3 Vallées',aliases:['Funitel 3 Vallées','3 Vallées','Funitel des 3 Vallées']},
 {name:'TPH Cime Caron',aliases:['TPH Cime Caron','Cime Caron','Téléphérique Cime Caron']}
];
const LOGO_URL='https://saison.valthorens.com/media/image/valthoppu/cms/media/3V_COBRAND_VAL%20THO-vertical.png';
const EN=new URLSearchParams(location.search).get('lang')==='en';
document.documentElement.lang=EN?'en':'fr';
const TRANSLATIONS={
 'TEMPÉRATURE':'TEMPERATURE','RESSENTI':'FEELS LIKE','❄ NEIGE AU SOL':'❄ SNOW DEPTH','MAINTENANT':'NOW','AUJOURD’HUI':'TODAY','DEMAIN':'TOMORROW','VENT':'WIND','RAFALES':'GUSTS','DIRECTION':'DIRECTION','NEIGE FRAÎCHE 24 H':'FRESH SNOW 24 H','RISQUE AVALANCHE':'AVALANCHE RISK','LIMITE PLUIE-NEIGE':'SNOW LINE','ISOTHERME 0 °C':'FREEZING LEVEL','LPN DEMAIN':'SNOW LINE TOMORROW','ATTENTE AUX REMONTÉES':'LIFT WAIT TIMES','ACTUALITÉS':'NEWS','Démo non officielle':'Unofficial demo','NEIGE':'SNOW','PLUIE':'RAIN','ENSOLEILLÉ':'SUNNY','ÉCLAIRCIES':'SUNNY SPELLS','NUAGEUX':'CLOUDY','BROUILLARD':'FOG','ORAGE':'STORM','VARIABLE':'VARIABLE','PRÉVISIONS INDISPONIBLES':'FORECAST UNAVAILABLE','FAIBLE':'LOW','LIMITÉ':'MODERATE','MARQUÉ':'CONSIDERABLE','FORT':'HIGH','TRÈS FORT':'VERY HIGH','Bulletin ↗':'Bulletin ↗'
};
const tr=v=>EN&&typeof v==='string'?(TRANSLATIONS[v]||v):v;
const $=id=>document.getElementById(id);
const n=x=>x===undefined||x===null||x===''||!Number.isFinite(Number(x))?null:Number(x);
const fmt=(v,d=0)=>v===null||!Number.isFinite(v)?'—':v.toLocaleString(EN?'en-GB':'fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
const unit=(v,u,d=0)=>v===null||!Number.isFinite(v)?'—':fmt(v,d)+' '+u;
const tempUnit=v=>{
 if(v===null||!Number.isFinite(v))return '—';
 const rounded=Math.round(v);
 return (rounded<0?'−\u202f'+Math.abs(rounded):String(rounded))+' °C';
};
const clock=()=>new Date().toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'});
const date=()=>new Date().toLocaleDateString(EN?'en-GB':'fr-FR',{timeZone:'Europe/Paris',weekday:'long',day:'numeric',month:'long'});
const DIRECTIONS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'];
// L'état de neige SUR LES PISTES nécessite des relevés du service des pistes.
// Aucune classification « poudreuse/damée/tassée » n'est inventée à partir de la météo.
const PISTE_QUALITIES={
  'poudreuse':'Poudreuse','damee':'Damée','tassee':'Tassée',
  'dure':'Dure','glacee':'Glacée','humide':'Humide',
  'printaniere':'Printanière','fraiche':'Fraîche','mixte':'Variable'
};
function iconType(code){
 const c=n(code);
 if(c===null)return 'unknown';
 if(c===0)return 'sun';
 if(c<=2)return 'partly';
 if(c===3)return 'cloud';
 if(c<=48)return 'fog';
 if([71,73,75,77,85,86].includes(c))return 'snow';
 if(c>=95)return 'storm';
 if(c>=51&&c<=67||c>=80&&c<=82)return 'rain';
 return 'cloud';
}
function weatherSvg(code){
 const type=iconType(code);
 const head='<svg viewBox="0 0 48 48" width="31" height="31" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
 const sun='<circle cx="17" cy="16" r="6" stroke="#efa900" stroke-width="3" fill="#ffc640"/>'+
   '<path d="M17 3v5M17 24v5M4 16h5M25 16h5M8 7l4 4M23 23l4 4M8 25l4-4M23 9l4-4" stroke="#efa900" stroke-width="2.4"/>';
 const cloud='<path d="M15 36H37a8 8 0 0 0 0-16 12 12 0 0 0-23-1A9 9 0 0 0 15 36Z" fill="#dce7ef" stroke="#647988" stroke-width="2.2"/>';
 const sunOnly='<circle cx="24" cy="24" r="9" fill="#ffc640" stroke="#e49a00" stroke-width="2.5"/>'+
   '<path d="M24 4v7M24 37v7M4 24h7M37 24h7M10 10l5 5M33 33l5 5M10 38l5-5M33 15l5-5" stroke="#e49a00" stroke-width="2.4"/>';
 if(type==='sun')return head+sunOnly+'</svg>';
 if(type==='unknown')return '<span aria-hidden="true">—</span>';
 if(type==='partly')return head+'<g transform="translate(-5 -7)">'+sun+'</g>'+cloud+'</svg>';
 let extra='';
 if(type==='rain')extra='<path d="M17 40l-2 5M27 40l-2 5M37 40l-2 5" stroke="#1686c0" stroke-width="3"/>';
 if(type==='snow')extra='<g stroke="#1686c0" stroke-width="2.1"><path d="M17 40v7M13.5 43.5h7M29 40v7M25.5 43.5h7"/></g>';
 if(type==='fog')extra='<path d="M7 40h34M12 45h27" stroke="#87969f" stroke-width="2.4"/>';
 if(type==='storm')extra='<path d="M24 38l-6 7h6l-2 3 11-10h-7" fill="#f2b623" stroke="#d08d00" stroke-width="1.5"/>';
 return head+cloud+extra+'</svg>';
}
function windName(degrees){
 const v=n(degrees);return v===null?'—':DIRECTIONS[Math.round(((v%360)+360)%360/22.5)%16];
}
function weatherLabel(code){
 const c=n(code);
 if(c===null)return 'PRÉVISIONS INDISPONIBLES';
 if(c===0)return 'ENSOLEILLÉ';
 if(c<=2)return 'ÉCLAIRCIES';
 if(c===3)return 'NUAGEUX';
 if(c<=48)return 'BROUILLARD';
 if([71,73,75,77,85,86].includes(c))return 'NEIGE';
 if(c>=95)return 'ORAGE';
 if(c>=51&&c<=67||c>=80&&c<=82)return 'PLUIE';
 return 'VARIABLE';
}
const root=document.createElement('section');root.id='valthorensDemo';root.hidden=false;
root.setAttribute('aria-label','Démo non officielle : informations météo pour Val Thorens');

function sectorHTML(s){
 const k=s.id;
 return [
  '<article class="vd-sector" aria-label="'+s.name+' '+s.altitude+' mètres">',
  '<header class="vd-sector-head"><h2>'+s.name+'</h2><span class="vd-alt">'+fmt(s.altitude)+' m</span></header>',
  '<div class="vd-conditions"><div class="vd-temperature"><span class="vd-key">TEMPÉRATURE</span><strong class="vd-big" id="vdTemp-'+k+'">—</strong></div>',
  '<div class="vd-feels"><span class="vd-key">RESSENTI</span><strong id="vdFeels-'+k+'">—</strong></div></div>',
  '<div class="vd-snow-row"><div><span class="vd-key">❄ NEIGE AU SOL</span><small class="vd-snow-source" id="vdSnowSource-'+k+'"></small><span class="vd-snow-quality" id="vdPiste-'+k+'"></span><small class="vd-snow-source" id="vdLastSnow-'+k+'"></small></div><strong id="vdSnow-'+k+'">—</strong></div>',
  '<div class="vd-now"><span class="vd-key">MAINTENANT</span><span class="vd-weather-icon" id="vdNowIcon-'+k+'"></span><strong id="vdWeather-'+k+'">—</strong></div>',
  '<div class="vd-weather">'+['Today','Tomorrow'].map((day,i)=>'<div class="vd-forecast"><span class="vd-key">'+(i?'DEMAIN':'AUJOURD’HUI')+'</span><div class="vd-forecast-line"><span class="vd-weather-icon" id="vd'+day+'Icon-'+k+'"></span><strong id="vd'+day+'-'+k+'">—</strong></div><strong class="vd-fresh" id="vd'+day+'Snow-'+k+'">—</strong></div>').join('')+'</div>',
  '<div class="vd-wind"><div><span class="vd-key">VENT</span><strong id="vdWind-'+k+'">—</strong></div>',
  '<div><span class="vd-key">RAFALES</span><strong id="vdGust-'+k+'">—</strong></div></div>',
  '<div class="vd-bottom"><div class="vd-direction"><div class="vd-compass" aria-hidden="true"><div class="vd-needle" id="vdCompass-'+k+'"></div></div>',
  '<div><span class="vd-key">DIRECTION</span><strong class="vd-direction-value" id="vdDir-'+k+'">—</strong></div></div>',
  '<div class="vd-precip"><span class="vd-key">NEIGE FRAÎCHE 24 H</span><strong id="vdPrecip-'+k+'">—</strong></div></div>',
  '<div class="vd-status" aria-live="polite"><span class="vd-status-dot" id="vdDot-'+k+'"></span><span id="vdState-'+k+'">Actualisation…</span></div>',
  '</article>'
 ].join('');
}

root.innerHTML=[
 '<header class="vd-top">',
 '<div class="vd-logo"><img id="vdLogo" src="'+LOGO_URL+'" alt="Logo Val Thorens" referrerpolicy="no-referrer">',
 '<span class="vd-logo-fallback">VAL THORENS</span></div>',
 '<a class="vd-news" id="vdNews" href="https://www.valthorens.com/agenda/temps-forts/" target="_blank" rel="noopener" aria-label="Actualités et événements de Val Thorens"><span class="vd-news-label">ACTUALITÉS</span><div class="vd-news-viewport"><div class="vd-news-track" id="vdNewsTrack"></div></div></a>',
 '<div class="vd-clock"><span id="vdDate">—</span><strong id="vdClock">—</strong></div>',
 '</header>',
 '<section class="vd-summary" aria-label="Limite pluie-neige, isotherme et risque d’avalanche">',
 '',
 '<a class="vd-avalanche" id="vdAvalancheCard" data-risk="unknown" href="https://meteofrance.com/meteo-montagne/alpes-du-nord/risques-avalanche" target="_blank" rel="noopener" aria-label="Risque d’avalanche du massif de la Vanoise : bulletin Météo-France"><span class="vd-summary-label">RISQUE AVALANCHE</span><div class="vd-avalanche-main"><strong id="vdAvalanche">—</strong><span id="vdAvalancheLabel">Bulletin ↗</span></div></a>',
 '<div class="vd-summary-item"><span class="vd-summary-label">LIMITE PLUIE-NEIGE</span><strong id="vdLpn">—</strong></div>',
 '<div class="vd-summary-item"><span class="vd-summary-label">ISOTHERME 0 °C</span><strong id="vdZero">—</strong></div>',
 '<div class="vd-summary-item"><span class="vd-summary-label">LPN DEMAIN</span><strong id="vdLpnTomorrow">—</strong></div>',
 '</section>',
 '<main class="vd-main">',SECTORS.map(sectorHTML).join(''),'</main>',
 '<section class="vd-lifts" aria-label="Temps d’attente remontées mécaniques">',
 '<div class="vd-lifts-title"><strong>ATTENTE AUX REMONTÉES</strong><span id="vdLiftsStatus" aria-live="polite"></span></div>',
 '<div class="vd-lifts-grid">',
 LIFTS.map((lift,i)=>'<div class="vd-lift" id="vdLift-'+i+'"><span class="vd-lift-name">'+lift.name+'</span><strong id="vdLiftValue-'+i+'">—</strong></div>').join(''),
 '</div></section>',
 '<footer class="vd-footer"><span id="vdSource">Estimations · Open-Meteo</span>',
 '<span>Démo non officielle</span></footer>'
].join('');
if(EN){
 root.querySelectorAll('.vd-key,.vd-summary-label,.vd-news-label,.vd-lifts-title strong,.vd-footer span').forEach(el=>{el.textContent=tr(el.textContent)});
}
const lang=document.createElement('a');lang.className='vd-lang';lang.href=EN?'./':'?lang=en';lang.textContent=EN?'FR':'EN';lang.setAttribute('aria-label',EN?'Français':'English');root.querySelector('.vd-clock').append(lang);
document.body.append(root);
$('vdLogo').onerror=()=>{
 if(!$('vdLogo').dataset.fallback){$('vdLogo').dataset.fallback='1';$('vdLogo').src='https://www.valthorens.com/app/themes/theme_customer/public/images/logo.86970a371d04ae2b.svg';return;}
 $('vdLogo').style.display='none';
 root.querySelector('.vd-logo-fallback').style.display='block';
};
let active=true,revision=0,controller=null,lastWeatherAt=0,records=new Map();

// Date annoncée par le domaine, pas un état des remontées en temps réel.
// Ne jamais déduire un indice d’avalanche de la météo ou des hauteurs de neige.
const RISK_LABELS={1:'FAIBLE',2:'LIMITÉ',3:'MARQUÉ',4:'FORT',5:'TRÈS FORT'};
const AVALANCHE_BULLETIN={
 massif:'Vanoise',level:2,lowerLevel:1,threshold:2200,
 issued:'2026-12-08T16:00:00+01:00',validUntil:'2026-12-09T18:00:00+01:00',
 url:'https://bulletin-avalanche.fr/massifs/vanoise'
};
function validAvalanche(b,now=Date.now()){
 return b?.massif==='Vanoise'&&Number.isInteger(b.level)&&b.level>=1&&b.level<=5&&
 Number.isFinite(Date.parse(b.issued))&&Number.isFinite(Date.parse(b.validUntil))&&
 now>=Date.parse(b.issued)&&now<Date.parse(b.validUntil);
}
function updateAvalanche(){
 const b=AVALANCHE_BULLETIN,card=$('vdAvalancheCard'),valid=validAvalanche(b);
 card.dataset.risk=valid?String(b.level):'unknown';
 card.href=valid?b.url:'https://meteofrance.com/meteo-montagne/alpes-du-nord/risques-avalanche';
 if(valid){
  put('vdAvalanche',b.level+'/5');put('vdAvalancheLabel',RISK_LABELS[b.level]);
  const detail='Vanoise · '+(b.lowerLevel&&b.threshold?'Au-dessus de '+fmt(b.threshold)+' m · '+b.lowerLevel+'/5 plus bas · ':'')+'Consulter le bulletin complet';
  card.title=detail;
  card.setAttribute('aria-label','Risque maximal d’avalanche '+b.level+' sur 5, '+RISK_LABELS[b.level]+'. '+detail);
 }else{
  put('vdAvalanche','—');put('vdAvalancheLabel','Bulletin ↗');
  card.title='Indice non actualisé · Consulter le bulletin Météo-France';
  card.setAttribute('aria-label','Risque d’avalanche non actualisé. Consulter le bulletin Météo-France.');
 }
}
function put(id,value){$(id).textContent=tr(value)}
// Actualités vérifiées sur les pages officielles de la station.
const NEWS=[
 {text:'10 et 11 décembre · Coupe du monde FIS de ski cross à Val Thorens !',en:'10–11 December · FIS Ski Cross World Cup in Val Thorens!',until:'2026-12-12T00:00:00+01:00',url:'https://www.valthorens.com/temps-fort/fis-coupe-du-monde-de-ski-cross/'},
 {text:'20–25 décembre · Il était une fois Noël à Val Thorens',en:'20–25 December · Once upon a Christmas in Val Thorens',until:'2026-12-26T00:00:00+01:00',url:'https://www.valthorens.com/agenda-manifestation/il-etait-une-fois-noel-a-val-thorens/occ/2/'},
 {text:'27 décembre – 2 janvier · Festivités du Nouvel An',en:'27 December – 2 January · New Year festivities',until:'2027-01-03T00:00:00+01:00',url:'https://www.valthorens.com/temps-fort/festivites-du-nouvel-an/'}
];
let newsSignature='';
function updateNews(){
 const items=NEWS.filter(x=>Date.now()<Date.parse(x.until));
 const list=items.length?items:[{text:'Retrouvez les animations et événements de Val Thorens.',en:'Discover events in Val Thorens',url:'https://www.valthorens.com/'}];
 const signature=list.map(x=>x.text).join('|');if(signature===newsSignature)return;newsSignature=signature;
 const track=$('vdNewsTrack'),link=$('vdNews');
 link.href=list[0].url;
 track.replaceChildren();
 for(let i=0;i<2;i++){
  const group=document.createElement('span');group.className='vd-news-group';
  if(i)group.setAttribute('aria-hidden','true');
  list.forEach(item=>{const line=document.createElement('span');line.textContent=EN?(item.en||'Discover events in Val Thorens'):item.text;group.append(line);});
  track.append(group);
 }
 requestAnimationFrame(()=>{
  const distance=track.firstElementChild?.getBoundingClientRect().width||1000;
  track.style.setProperty('--news-duration',Math.max(18,distance/75)+'s');
 });
}
function tick(){
 updateNews();
 put('vdClock',clock());put('vdDate',date());updateAvalanche();
}
async function loadProfile(rev,signal){
 try{
  const result=await fetchMountainProfile(signal);
  if(rev!==revision)return;
  put('vdLpn',result.lpn===null?'—':unit(result.lpn,'m'));
  put('vdZero',result.iso0===null?'—':unit(result.iso0,'m'));
  const range=result.tomorrowRange;
  put('vdLpnTomorrow',range?(range[0]===range[1]?unit(range[0],'m'):fmt(range[0])+'–'+unit(range[1],'m')):'—');
 }catch(e){
  if(rev!==revision||e.name==='AbortError')return;
  put('vdLpn','—');put('vdZero','—');put('vdLpnTomorrow','—');
  console.warn('Profil météo indisponible',e);
 }
}
function hourIndex(doc){
 const iso=String(doc.current?.time||'').slice(0,13);
 const pos=doc.hourly.time.findIndex(t=>t.slice(0,13)===iso);
 return pos;
}
// Les cumuls journaliers Open-Meteo sont en cm, indépendants du manteau au sol.
function daySnow(doc,offset){
 const dates=doc.daily?.time||[],today=String(doc.current?.time||'').slice(0,10),index=dates.indexOf(today);
 const di=index<0?-1:index+offset,day=dates[di],h=doc.hourly;
 const total=n(doc.daily?.snowfall_sum?.[di]),code=n(doc.daily?.weather_code?.[di]);
 if(!day)return {total:null,code:null,window:'Prévision indisponible'};
 // Les valeurs horaires de précipitations concernent l’heure précédente.
 // Inclure 00 h du lendemain, exclure 00 h du jour.
 const next=new Date(Date.parse(day+'T00:00:00Z')+86400000).toISOString().slice(0,10);
 const periods=[];
 for(let i=0;i<h.time.length;i++){
  const t=h.time[i],hh=Number(t.slice(11,13));
  if(!((t.startsWith(day)&&hh>0)||(t.startsWith(next)&&hh===0)))continue;
  const amount=n(h.snowfall?.[i]);if(amount===null||amount<0.1)continue;
  const end=hh===0?24:hh;
  if(periods.length&&periods[periods.length-1][1]===end-1)periods[periods.length-1][1]=end;
  else periods.push([end-1,end]);
 }
 const hour=x=>String(x).padStart(2,'0')+' h';
 const window=periods.length>2?hour(periods[0][0])+'–'+hour(periods.at(-1)[1])+' · intermittent':periods.length?periods.map(([a,b])=>hour(a)+'–'+hour(b)).join(' · '):total===null?'Horaires indisponibles':total>0?'Flocons possibles':'Pas de neige prévue';
 return {total:total===null||total<0?null:total,code,window,rain:n(doc.daily?.rain_sum?.[di])};
}
// Dernier bulletin tiers vérifié, daté et limité dans le temps. Ne jamais le présenter comme mesure temps réel.
// Aucun relevé local vérifié et suffisamment récent : les hauteurs sont issues du modèle.
function applyReading(s,r){}
function extract(doc){
 const i=hourIndex(doc),h=doc.hourly,c=doc.current||{};
 const v=key=>n(c[key])??n(h[key]?.[i]);
 const snow=n(h.snow_depth?.[i]),previous=i>=23?h.snowfall?.slice(i-23,i+1)||[]:[];
 const recent=i>=0?h.time.slice(0,i+1).map((t,j)=>({t,snow:n(h.snowfall?.[j])})).filter(x=>x.snow!==null&&x.snow>=0.1).at(-1):null;
 return{
  temperature:v('temperature_2m'),feels:v('apparent_temperature'),
  wind:v('wind_speed_10m'),gust:v('wind_gusts_10m'),direction:v('wind_direction_10m'),
  weather:v('weather_code'),days:[daySnow(doc,0),daySnow(doc,1)],snow:snow===null?null:Math.max(0,Math.round(snow*1000)/10),snowSource:'Modèle Open-Meteo',
  fresh24:previous.length===24&&previous.every(x=>n(x)!==null)?previous.reduce((a,b)=>a+Number(b),0):null,
  latestSnow:recent?.t?.slice(0,10)||null,
  fusion:false
 };
}
function render(s,r){
 const k=s.id,yes=Boolean(r);
 put('vdTemp-'+k,yes?tempUnit(r.temperature):'—');
 put('vdFeels-'+k,yes?tempUnit(r.feels):'—');
 put('vdSnow-'+k,yes&&r.snow!==null?unit(r.snow,'cm'):'—');
 put('vdSnowSource-'+k,''); // Signalétique : source du relevé conservée dans l’infobulle, pas sous le chiffre.
 $('vdSnow-'+k).title=yes?r.snowSource:'Donnée indisponible';
 put('vdWind-'+k,yes?unit(r.wind,'km/h'):'—');
 put('vdGust-'+k,yes?unit(r.gust,'km/h'):'—');
 put('vdDir-'+k,yes?windName(r.direction):'—');
 put('vdPrecip-'+k,yes&&r.fresh24!==null?unit(r.fresh24,'cm',r.fresh24>0&&r.fresh24<1?1:0):'—');
 put('vdLastSnow-'+k,'');
 put('vdWeather-'+k,yes?weatherLabel(r.weather):'—');
 $('vdNowIcon-'+k).innerHTML=weatherSvg(yes?r.weather:null);
 ['Today','Tomorrow'].forEach((day,i)=>{
  const d=r?.days?.[i];const snowy=d?.total>0;
  put('vd'+day+'-'+k,d?(snowy?'NEIGE':d.rain>=0.2?'PLUIE':weatherLabel(d.code)):'—');
  $('vd'+day+'Icon-'+k).innerHTML=weatherSvg(d?(snowy?73:d.rain>=0.2?61:d.code):null);
  put('vd'+day+'Snow-'+k,d?.total!=null?unit(d.total,'cm',d.total>0&&d.total<1?1:0):'—');
 });
 put('vdState-'+k,yes?'Prévisions · '+clock()+(r.fusion?' · SnowFusion':''):'Données indisponibles');
 $('vdDot-'+k).className='vd-status-dot '+(yes?'ok':'fail');
 const dir=yes?n(r.direction):null;
 $('vdCompass-'+k).style.transform='rotate('+(dir===null?0:dir)+'deg)';
 $('vdCompass-'+k).style.opacity=dir===null?'.25':'1';
}
async function fetchForecast(s,signal){
 const q=new URLSearchParams({
  latitude:String(s.lat),longitude:String(s.lon),elevation:String(s.altitude),
  timezone:'Europe/Paris',wind_speed_unit:'kmh',
  current:'temperature_2m,apparent_temperature,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code',
  hourly:'temperature_2m,apparent_temperature,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code,precipitation,snowfall,snow_depth,rain,shortwave_radiation',
  daily:'sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum,snowfall_sum,weather_code',
  past_days:'7',forecast_days:'3'
 });
 const res=await fetch('https://api.open-meteo.com/v1/forecast?'+q.toString(),{signal});
 if(!res.ok)throw new Error('Prévision météo '+s.id+' : HTTP '+res.status);
 const data=await res.json();
 if(!data?.current?.time||!Array.isArray(data?.hourly?.time))throw new Error('Prévision incomplète');
 return data;
}
async function loadWeather(){
 if(!active)return;
 const rev=++revision;
 if(controller)controller.abort();controller=new AbortController();
 void loadProfile(rev,controller.signal);
 const settled=await Promise.allSettled(SECTORS.map(s=>fetchForecast(s,controller.signal)));
 if(rev!==revision||!active)return;
 lastWeatherAt=Date.now();records=new Map();
 settled.forEach((item,i)=>{
  if(item.status==='fulfilled'){
   const r=extract(item.value);applyReading(SECTORS[i],r);records.set(SECTORS[i].id,r);render(SECTORS[i],r);
  }else{
   render(SECTORS[i],null);
   if(item.reason?.name!=='AbortError')console.warn('Météo Val Thorens indisponible',item.reason);
  }
 });
 const count=settled.filter(item=>item.status==='fulfilled').length;
 put('vdSource',(EN?'Estimates · Open-Meteo · Météo-France avalanche bulletin':'Estimations · Open-Meteo · BERA Météo-France'));
 void enrichSnow(settled,rev);

}
async function enrichSnow(settled,rev){
 const pairs=settled.map((result,i)=>({result,i})).filter(item=>item.result.status==='fulfilled');
 if(!pairs.length)return;
 try{
  const {applyMyWeatherSnowpack}=await import('./snowpack.js');
  const copies=pairs.map(item=>JSON.parse(JSON.stringify(item.result.value)));
  const points=pairs.map(item=>({a:SECTORS[item.i].altitude,lat:SECTORS[item.i].lat,lon:SECTORS[item.i].lon}));
  await applyMyWeatherSnowpack(copies,points);
  if(!active||rev!==revision)return;
  copies.forEach((doc,i)=>{
   const s=SECTORS[pairs[i].i],depth=n(doc._snowFusionHourly?.[hourIndex(doc)]?.depth),r=records.get(s.id);
   if(r&&!r.reported&&depth!==null&&depth>=0){
    // Un zéro SnowFusion ne doit pas écraser un manteau positif fourni par le modèle.
    if(depth===0&&r.snow>0)return;
    if(r.snow!==null&&Math.abs(depth-r.snow)>Math.max(10,Math.min(depth,r.snow)*0.5)){
     r.snowSource='Modèles divergents · estimé';render(s,r);return;
    }
    r.snow=Math.round(depth*10)/10;r.snowSource='Estimation SnowFusion';r.fusion=true;render(s,r);
   }
  });
  put('vdSource',(EN?'Estimates · Open-Meteo · Météo-France avalanche bulletin':'Estimations · Open-Meteo · BERA Météo-France'));
 }catch(err){console.warn('Neige SnowFusion indisponible',err);}
}
function normalize(s){
 return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
}
function clearLifts(message){
 LIFTS.forEach((lift,i)=>{put('vdLiftValue-'+i,'—');$('vdLift-'+i).classList.remove('available');});
 put('vdLiftsStatus',message==='Flux officiel non connecté'?'':message);
}
function setLifts(data){
 const updated=Date.parse(data?.updated_at||'');
 if(!Number.isFinite(updated)||updated>Date.now()+60000||Date.now()-updated>900000)throw new Error('Remontées : données périmées');
 if(!Array.isArray(data.lifts))throw new Error('Remontées : format invalide');
 clearLifts('Dernière mise à jour '+new Date(updated).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));
 let count=0;
 for(const entry of data.lifts){
  const i=LIFTS.findIndex(lift=>lift.aliases.some(name=>normalize(name)===normalize(entry?.name)));
  const wait=n(entry?.wait_minutes);
  if(i<0||wait===null||wait<0||wait>120)continue;
  put('vdLiftValue-'+i,Math.round(wait)+' min');$('vdLift-'+i).classList.add('available');count++;
 }
 if(!count)clearLifts('Aucun temps disponible');
}
async function loadLifts(){
 // Aucun temps d’attente fictif : seul un endpoint officiel autorisé est accepté.
 const endpoint=window.VALTHORENS_LIFTS_ENDPOINT;
 if(!endpoint){clearLifts('Flux officiel non connecté');return;}
 try{
  const url=new URL(endpoint,location.href);
  if(url.protocol!=='https:')throw new Error('HTTPS requis');
  const res=await fetch(url,{cache:'no-store'});
  if(!res.ok)throw new Error('HTTP '+res.status);
  if(active)setLifts(await res.json());
 }catch(err){
  if(active)clearLifts('Temps d’attente indisponibles');
  console.warn('Remontées non disponibles',err);
 }
}
// Pistes : intégration future d'un flux autorisé du service des pistes.
// Format : {updated_at, conditions:[{sector:'station'|'chambre'|'caron', quality:'damee'|'poudreuse'|...}]}
// Les valeurs absentes, expirées ou non reconnues restent « À confirmer ».
function resetPisteConditions(){
 for(const sector of SECTORS)put('vdPiste-'+sector.id,'');
}
async function loadPisteConditions(){
 const endpoint=window.VALTHORENS_PISTE_CONDITIONS_ENDPOINT;
 if(!endpoint){resetPisteConditions();return;}
 try{
  const url=new URL(endpoint,location.href);
  if(url.protocol!=='https:')throw new Error('HTTPS requis');
  const response=await fetch(url,{cache:'no-store'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const body=await response.json();
  const updated=Date.parse(body?.updated_at||'');
  if(!Number.isFinite(updated)||updated>Date.now()+60000||Date.now()-updated>36*3600000)
   throw new Error('Conditions de piste non actualisées');
  if(!Array.isArray(body.conditions))throw new Error('Format pistes invalide');
  if(!active)return;
  resetPisteConditions();
  for(const entry of body.conditions){
   const sector=SECTORS.find(s=>s.id===entry?.sector);
   const key=normalize(entry?.quality);
   if(sector&&Object.hasOwn(PISTE_QUALITIES,key))put('vdPiste-'+sector.id,'État pistes : '+PISTE_QUALITIES[key]);
  }
 }catch(err){
  if(active)resetPisteConditions();
  console.warn('État pistes indisponible :',err);
 }
}
tick();
void loadWeather();void loadLifts();void loadPisteConditions();
setInterval(()=>{if(active){tick();if(Date.now()-lastWeatherAt>10*60000)void loadWeather();}},30000);
setInterval(()=>{if(active)void loadLifts();},120000);
setInterval(()=>{if(active)void loadPisteConditions();},15*60000);
