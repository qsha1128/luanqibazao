(function(){'use strict';var L=window.HubLogic,$=function(s){return document.querySelector(s)},KEY='family-hub-v13',WK='family-hub-weather-v13',TZ='America/Toronto',state,weather=null,weatherError='',busy=false,page='home',selected,month,day,lastActivity=Date.now(),awakeUntil=0,modal=false,storageOK=true,filter='open',lastFetch=0,lastMinute='',cloud=null,cloudInfo=null;
var weekStart, mealsTab='plan', draft=null, dirty=false, dialog=null;
var tabs=['Home','Weather','Calendar','Meals','Family','Reminders','Settings'];
function now(){return L.parts(new Date(),TZ)}
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){storageOK=false;return false}}
function defaults(){return {version:1,settings:{theme:'auto',clock:'24',sleep:true,sleepStart:'23:00',sleepEnd:'07:00',idle:60,city:'Sheppard West',lat:43.754,lon:-79.448},family:[],items:[],done:{},foods:{},meals:{},coffee:{}}}
function isDate(s){return !!L.parse(s)}
function validTime(t){return typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)}
function normalize(x){if(!x||x.version!==1||!Array.isArray(x.family)||!Array.isArray(x.items)||!x.done||typeof x.done!=='object'||Array.isArray(x.done))throw Error('Invalid Family Hub backup.');var d=defaults(),s=x.settings||{},ids={};d.settings=Object.assign(d.settings,s);
if(!s.customLocation&&s.city==='Toronto'&&+s.lat===43.7615&&+s.lon===-79.4111){
  Object.assign(d.settings,{city:'Sheppard West',lat:43.754,lon:-79.448});
}if(['auto','light','dark'].indexOf(d.settings.theme)<0)d.settings.theme='auto';d.settings.clock=d.settings.clock==='12'?'12':'24';d.settings.sleep=!!d.settings.sleep;d.settings.sleepStart=validTime(d.settings.sleepStart)?d.settings.sleepStart:'23:00';d.settings.sleepEnd=validTime(d.settings.sleepEnd)?d.settings.sleepEnd:'07:00';d.settings.idle=[0,30,60,120,300].indexOf(Number(d.settings.idle))>=0?Number(d.settings.idle):60;d.settings.city=String(d.settings.city||'Toronto').slice(0,50);d.settings.lat=Number(d.settings.lat);d.settings.lon=Number(d.settings.lon);if(!isFinite(d.settings.lat)||Math.abs(d.settings.lat)>90||!isFinite(d.settings.lon)||Math.abs(d.settings.lon)>180)throw Error('Invalid weather coordinates.');function id(v){if(typeof v!=='string'||!/^[-a-zA-Z0-9_]{1,90}$/.test(v)||ids[v])throw Error('Invalid or duplicate record ID.');ids[v]=true;return v}d.family=x.family.map(function(v){if(!v||!isDate(v.date)||['birthday','anniversary','annual','once'].indexOf(v.type)<0||!String(v.name||'').trim())throw Error('Invalid family date.');return {id:id(v.id),name:String(v.name).slice(0,100),date:v.date,type:v.type,growth:!!v.growth}});d.items=x.items.map(function(v){if(!v||!isDate(v.date)||['event','task'].indexOf(v.kind)<0||['none','daily','weekly','biweekly','monthly','yearly','custom','after'].indexOf(v.repeat)<0||!String(v.title||'').trim())throw Error('Invalid schedule record.');return {id:id(v.id),title:String(v.title).slice(0,160),date:v.date,time:validTime(v.time)?v.time:'',kind:v.kind,repeat:v.repeat,interval:Math.max(1,Math.min(3650,Math.floor(Number(v.interval)||1))),owner:String(v.owner||'Family').slice(0,60),notes:String(v.notes||'').slice(0,1000)}});Object.keys(x.done).forEach(function(k){if(!/^[\w-]+\|\d{4}-\d{2}-\d{2}$/.test(k)||!L.parse(k.split('|')[1]))return;var v=x.done[k];if(v===true)d.done[k]=true;else if(v&&L.parse(v.date)&&typeof v.at==='string'&&v.at.length<=40&&isFinite(Date.parse(v.at)))d.done[k]={date:v.date,at:v.at,by:String(v.by||'Unknown').slice(0,60),title:String(v.title||'').slice(0,160)}});
if(x.coffee!==undefined){
  if(!x.coffee||typeof x.coffee!=='object'||Array.isArray(x.coffee))throw Error('Invalid coffee data.');
  Object.keys(x.coffee).forEach(k=>{
    if(!isDate(k)||x.coffee[k]!==true)throw Error('Invalid coffee day.');
    d.coffee[k]=true;
  });
}
for(const g of ['foods','meals']){
  if(x[g]!==undefined&&(!x[g]||Array.isArray(x[g])||typeof x[g]!=='object'))throw Error('Invalid meal data.');
}
Object.keys(x.foods||{}).forEach(k=>{
  const f=x.foods[k];
  if(!f||id(f.id)!==k||typeof f.name!=='string'||!f.name.trim()||
    !['new','testing','introduced','hold'].includes(f.status)||
    !Number.isInteger(f.target)||f.target<0||f.target>7||
    !Number.isInteger(f.observe)||f.observe<1||f.observe>30)throw Error('Invalid food.');
  d.foods[k]={id:k,name:f.name.trim().slice(0,80),status:f.status,target:f.target,observe:f.observe,notes:String(f.notes||'').slice(0,500)};
});
Object.keys(x.meals||{}).forEach(k=>{
  const m=x.meals[k];
  if(!/^\d{4}-\d{2}-\d{2}_(am|pm)$/.test(k)||!isDate(k.slice(0,10))||!m||
     !Array.isArray(m.ids)||!m.ids.length||!m.ids.every(i=>typeof i==='string'&&/^[-a-zA-Z0-9_]{1,90}$/.test(i)&&!(i in Object.prototype))||
     !(m.served===null||Array.isArray(m.served)&&m.served.every(i=>m.ids.includes(i))))throw Error('Invalid meal.');
  d.meals[k]={ids:Array.from(new Set(m.ids)),served:m.served===null?null:Array.from(new Set(m.served))};
});

return d}try{state=normalize(read(KEY))}catch(e){
  if(localStorageSafe(KEY))write('family-hub-unreadable-'+Date.now(),localStorageSafe(KEY));
  state=defaults()
}try{var test='fh-storage-test';localStorage.setItem(test,'1');localStorage.removeItem(test)}catch(e){storageOK=false}var cached=read(WK);if(cached&&cached.data&&validWeather(cached.data)&&cached.lat===state.settings.lat&&cached.lon===state.settings.lon)weather=cached;day=now().date;selected=day;month=day.slice(0,7)+'-01';function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function uid(){return 'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
function textTime(t){if(!t)return 'All day';if(state.settings.clock==='24')return t;var h=Number(t.slice(0,2));return (h%12||12)+t.slice(2)+(h<12?' AM':' PM')}
function count(n){return n===0?'Today':n===1?'1 day':n+' days'}
function holidayList(y){return L.holidays(y)}
function familyNext(f){if(f.type==='once')return f.date>=day?f.date:null;if(f.date>day)return f.date;return L.nextAnnual(f.date,day)}
function specials(){return state.family.map(function(f){var d=familyNext(f);return {f:f,date:d,n:d?L.diff(day,d):Infinity}}).filter(function(x){return x.date}).sort(function(a,b){return a.n-b.n})}
function familyOn(d){return state.family.filter(function(f){return f.type==='once'?f.date===d:f.date<=d&&L.annual(f.date,Number(d.slice(0,4)))===d})}
function taskRows(){var r=[];state.items.filter(function(i){return i.kind==='task'}).forEach(function(i){var d=i.repeat==='after'?L.afterDue(i,state.done):L.latest(i,day);if(d)r.push({item:i,date:d,done:!!state.done[i.id+'|'+d]});else r.push({item:i,date:i.date,done:false})});return r.sort(function(a,b){return Number(a.done)-Number(b.done)||a.date.localeCompare(b.date)||(a.item.time||'').localeCompare(b.item.time||'')})}
function code(c,night){return [weatherIcon(c,night),condition(c,night)]}
function condition(c,night){return description(c,night)[1]}
function description(c,night){if(c===0&&night)return ['','Clear'];if(c===0)return [night?'☾':'☀','Clear'];if(c===1||c===2)return [night?'☾':'⛅','Partly cloudy'];if(c===3)return ['☁','Overcast'];if(c===45||c===48)return ['≋','Fog'];if(c>=71&&c<=77||c===85||c===86)return ['❄','Snow'];if(c>=95)return ['ϟ','Thunderstorm'];if(c===56||c===57||c===66||c===67)return ['','Freezing rain'];if(c>=51&&c<=82)return ['☂','Rain'];return ['—','Unknown']}
function val(n){return typeof n==='number'&&isFinite(n)?Math.round(n)+'°':'—'}
function number(n,s){return typeof n==='number'&&isFinite(n)?Math.round(n)+(s||''):'—'}
function weatherData(){return weather&&weather.data}
function todayIndex(w){return w&&w.daily?w.daily.time.indexOf(day):-1}
function hourly(w){var h=w.hourly,out=[];h.time.forEach(function(t,i){if(t.slice(0,10)===day)out.push({time:t.slice(11,16),temp:h.temperature_2m[i],feel:h.apparent_temperature[i],p:h.precipitation_probability[i],code:h.weather_code[i],night:h.is_day? !h.is_day[i]:false})});return out}
function chart(h){var values=[];h.forEach(function(x){[x.temp,x.feel].forEach(function(v){if(typeof v==='number'&&isFinite(v))values.push(v)})});if(!values.length)return '';var lo=Math.floor(Math.min.apply(null,values))-1,hi=Math.ceil(Math.max.apply(null,values))+1;function X(i){return 35+i*465/Math.max(1,h.length-1)}
function Y(v){return 10+(hi-v)*100/(hi-lo)}
function path(k){var p='',start=true;h.forEach(function(x,i){if(typeof x[k]!=='number'||!isFinite(x[k])){start=true;return}p+=(start?'M':'L')+X(i).toFixed(1)+' '+Y(x[k]).toFixed(1)+' ';start=false});return p}var s='<svg class="chart" viewBox="0 0 515 135" role="img" aria-label="Hourly temperature and feels-like chart">';for(var j=0;j<3;j++){var v=lo+(hi-lo)*j/2,y=Y(v);s+='<line x1="35" y1="'+y+'" x2="500" y2="'+y+'" stroke="var(--line)"/><text x="29" y="'+(y+4)+'" text-anchor="end" font-size="10" fill="var(--muted)">'+Math.round(v)+'°</text>'}s+='<path d="'+path('temp')+'" fill="none" stroke="var(--accent)" stroke-width="2.5"/><path d="'+path('feel')+'" fill="none" stroke="#c38b52" stroke-dasharray="5 3" stroke-width="2"/>';h.forEach(function(x,i){if(i%4===0||i===h.length-1)s+='<text x="'+X(i)+'" y="130" font-size="10" fill="var(--muted)" text-anchor="middle">'+x.time+'</text>'});return s+'</svg><div class="legend"><span><i></i>Temperature</span><span><i class="feels"></i>Feels like</span></div>'}
function week(w){var d=w.daily,k=todayIndex(w);if(k<0)return '<p class="empty">No forecast for today.</p>';var lows=d.temperature_2m_min.slice(k,k+7).filter(function(n){return typeof n==='number'}),highs=d.temperature_2m_max.slice(k,k+7).filter(function(n){return typeof n==='number'}),lo=Math.min.apply(null,lows),hi=Math.max.apply(null,highs),span=Math.max(1,hi-lo);return d.time.slice(k,k+7).map(function(t,j){var i=k+j,a=d.temperature_2m_min[i],b=d.temperature_2m_max[i],valid=typeof a==='number'&&typeof b==='number'&&isFinite(span);return '<div class="week-row"><b>'+(j?' '+L.pretty(t,{weekday:'short',month:undefined,day:undefined}):'Today')+'</b><span class="weather-icon" style="font-size:19px">'+code(d.weather_code[i])[0]+'</span><span class="muted">'+number(d.precipitation_probability_max[i],'%')+'</span><span class="muted">'+val(a)+'</span><div class="range">'+(valid?'<i style="left:'+((a-lo)/span*100)+'%;width:'+((b-a)/span*100)+'%"></i>':'')+'</div><b>'+val(b)+'</b></div>'}).join('')}
function weatherPage(){var w=weatherData(),s='<div class="page"><div class="page-head"><h1>Weather <span class="muted">· '+esc(state.settings.city)+'</span></h1><button data-action="refresh" '+(busy?'disabled':'')+'>Refresh</button></div>';if(!w)return s+'<section class="card"><h2>Weather unavailable</h2><p class="empty">'+esc(weatherError||'Fetching weather data. Check Wi-Fi if this persists.')+'</p><a href="https://open-meteo.com/">Open-Meteo</a></section></div>';var c=w.current,h=hourly(w),di=todayIndex(w),d=w.daily;return s+'<section class="card"><div class="row wrap"><div class="row wrap"><span class="weather-icon">'+code(c.weather_code,!c.is_day)[0]+'</span><div><div class="temperature">'+val(c.temperature_2m)+'</div><b>Feels like '+val(c.apparent_temperature)+'</b></div><div><h2>'+code(c.weather_code,!c.is_day)[1]+'</h2><p class="small-note">Wind '+number(c.wind_speed_10m,' km/h')+' · Humidity '+number(c.relative_humidity_2m,'%')+'</p><p class="small-note">'+(di>=0?'Sunrise '+textTime((d.sunrise[di]||'').slice(11,16))+' · Sunset '+textTime((d.sunset[di]||'').slice(11,16)):'')+'</p></div></div><div class="small-note">'+(weatherError||Date.now()-weather.at>60*60*1000?'Cached / stale · ':'Model forecast · ')+'Updated '+L.pretty(L.parts(new Date(weather.at),TZ).date)+' '+textTime(L.parts(new Date(weather.at),TZ).time)+'</div></div></section><div class="weather-page-grid"><section class="card"><h2>Today · Hourly forecast</h2><p class="small-note">00:00–23:00 local forecast (not recorded observations)</p>'+chart(h)+'<div class="hour-grid">'+h.map(function(x){return '<div class="'+(x.time.slice(0,2)===now().time.slice(0,2)?'current':'')+'"><span>'+textTime(x.time)+'</span><div class="weather-icon" style="font-size:20px">'+code(x.code,x.night)[0]+'</div><b>'+val(x.temp)+'</b><small>Feels '+val(x.feel)+'</small><small>'+number(x.p,'%')+'</small></div>'}).join('')+'</div>'+(!h.length?'<p class="empty">Today’s data is not available.</p>':'')+'</section><section class="card"><h2>7-day forecast</h2><p class="small-note">Precipitation · low · high</p>'+week(w)+'<p class="small-note" style="margin-top:12px">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>. Forecasts may change.</p></section></div></div>'}
function options(arr,cur){return arr.map(function(a){return '<option value="'+esc(a[0])+'" '+(String(a[0])===String(cur)?'selected':'')+'>'+esc(a[1])+'</option>'}).join('')}
function field(n,label,v,type,extra){return '<label class="field"><span>'+label+'</span><input name="'+n+'" type="'+(type||'text')+'" value="'+esc(v)+'" '+(extra||'')+'></label>'}
function select(n,label,arr,v){return '<label class="field"><span>'+label+'</span><select name="'+n+'">'+options(arr,v)+'</select></label>'}
function exportData(){var b=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download='family-hub-backup-'+day+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},30000)}
function fetchWeather(force){if(busy||(!force&&Date.now()-lastFetch<30*60*1000))return;if(force&&Date.now()-lastFetch<15000)return toast('Weather was just checked.');var s=state.settings,lat=s.lat,lon=s.lon;busy=true;lastFetch=Date.now();status();var q='https://api.open-meteo.com/v1/forecast?latitude='+encodeURIComponent(lat)+'&longitude='+encodeURIComponent(lon)+'&timezone=America%2FToronto&forecast_days=7&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset';var controller=typeof AbortController!=='undefined'?new AbortController():null,timer=setTimeout(function(){if(controller)controller.abort()},15000);fetch(q,controller?{signal:controller.signal}:{ }).then(function(r){if(!r.ok)throw Error('Weather service returned '+r.status);return r.json()}).then(function(w){if(!w||!w.current||!w.hourly||!w.daily||!Array.isArray(w.hourly.time)||!Array.isArray(w.daily.time)||!validWeather(w))throw Error('Invalid weather response');if(state.settings.lat!==lat||state.settings.lon!==lon)return;weather={at:Date.now(),lat:lat,lon:lon,data:w};write(WK,weather);weatherError=''}).catch(function(){weatherError='Could not reach weather service. Check Wi-Fi.'}).then(function(){clearTimeout(timer);busy=false;if(state.settings.lat!==lat||state.settings.lon!==lon){lastFetch=0;fetchWeather(false);return}if(!modal&&(page==='home'||page==='weather'))render();status();tick()})}

// Shared controls. No native script dialogs or delayed focus on touch devices.
const paths={
coffee:'M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 1 1 0 6h-2M6 3v2m4-2v2m4-2v2',
home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-3v6m10-6v6M3 10h18M8 15h2m4 0h2',
weather:'M11 2v2M3 5l2 2M1 12h2m15-7-2 2M6 14a5.5 5.5 0 1 1 10-4M7 21a4 4 0 1 1 1.5-7.7A6 6 0 0 1 20 16a2.6 2.6 0 0 1 0 5Z',
meals:'M2 12h20a10 10 0 0 1-20 0Zm6 10h8M13 12l6-9M5 8q3 0 4 3M6 4q4 0 6 5',
family:'M12 21C9 18 2 14 2 8a5.4 5.4 0 0 1 10-2A5.4 5.4 0 0 1 22 8c0 6-7 10-10 13Z',
reminders:'M10 5h11M10 12h11M10 19h11M2 5l1.5 1.5L6.5 3M2 12l1.5 1.5L6.5 10M2 19l1.5 1.5L6.5 17',
settings:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
plus:'M12 4v16M4 12h16',check:'M4 12l5 5 11-11',close:'M6 6l12 12M6 18 18 6',
right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
sun:'M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0Z',
moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z'
};
function icon(key){return `<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="${paths[key]}"/></svg>`}
function weatherIcon(c,night){
  if(!Number.isFinite(c))return '–';
  if(c===0)return `<span class="${night?'luna':'sun'}">${icon(night?'moon':'sun')}</span>`;
  const part=c<3, snow=c>=71&&c<=77||c===85||c===86;
  return `<svg aria-hidden="true" class="skyicon" viewBox="0 0 32 32">
  ${part?`<g transform="translate(11 -1) scale(.86)" fill="${night?'#abace7':'#ffb42b'}" stroke="${night?'#abace7':'#ffb42b'}" stroke-width="2.2" stroke-linecap="round"><path d="${paths[night?'moon':'sun']}"/></g>`:''}
  <path fill="${part?'#a6c4e8':'#8eadd0'}" d="M8 22a6 6 0 1 1 0-12 9 9 0 0 1 17 2 5 5 0 0 1 0 10Z"/>
  ${c>=95?'<path fill="#f4a933" d="M17 16l-6 10h5l-1 6 7-10h-5l2-6Z"/>':snow?'<path d="M9 26h.1m6 3h.1m6-3h.1" stroke="#5597d6" stroke-linecap="round" stroke-width="3.7"/>':c>=51?'<path d="M11 25l-2 4m8-4-2 4m8-4-2 4" stroke="#388cdb" stroke-linecap="round" stroke-width="2.5"/>':c>=45?'<path d="M5 25h22M8 29h16" stroke="#91a3b3" stroke-width="2"/>':''}</svg>`
}
function btn(action,body,cl='',value='',aria=''){
  return `<button type="button" data-action="${action}" data-value="${esc(value)}" class="${cl}" ${aria?'aria-label="'+esc(aria)+'"':''}>${body}</button>`
}
const navBtn=(key,body,cl='')=>`<button data-page="${key}" class="${cl}" ${page===key&&cl==='tab'?'aria-current="page"':''}>${body}</button>`;
const addBtn=kind=>btn(kind,icon('plus'),'plus','',kind==='task'?'New reminder':'New event');
const card=body=>'<section class="card">'+body+'</section>';
const row=(left,right)=>`<div class="row">${left}${right}</div>`;
const note=msg=>`<p class="small-note">${msg}</p>`;
const empty=msg=>`<div class="empty">${msg}</div>`;
const heading=(title,actions)=>`<div class="page-head"><h1>${title}</h1>${actions||''}</div>`;
const segmented=(list,current,act)=>`<div class="segments">${Object.keys(list).map(k=>btn(act,list[k],k===current?'active':'',k)).join('')}</div>`;
const findItem=id=>state.items.find(i=>i.id===id);
const child=()=>state.family.find(f=>f.growth&&f.type==='birthday');
const childName=()=>child()?child().name:'Jonas';
const shortDay=d=>L.pretty(d,{weekday:'short',month:undefined,day:undefined});
const dateTitle=d=>L.pretty(d,{weekday:'long',month:'long',day:'numeric'});
const json=JSON.stringify;
function localStorageSafe(k){try{return localStorage.getItem(k)}catch(e){return null}}
function validWeather(w){
 return !!(w&&w.current&&w.daily&&w.hourly&&
   ['time','temperature_2m','apparent_temperature','precipitation_probability','weather_code'].every(k=>Array.isArray(w.hourly[k]))&&
   ['time','sunrise','sunset','weather_code','temperature_2m_max','temperature_2m_min','precipitation_probability_max'].every(k=>Array.isArray(w.daily[k])));
}
let offlineProblem=false,toastTimer,restoreFocus;
function toast(message){
  const t=$('#toast');clearTimeout(toastTimer);t.hidden=false;t.textContent=message;
  toastTimer=setTimeout(()=>{t.hidden=true},3500);
}
function status(){
 const c=cloudInfo,stale=weatherError||weather&&(Date.now()-weather.at>3600000||todayIndex(weather.data)<0);
 const messages=[];
 if(!navigator.onLine)messages.push('Offline');
 if(!storageOK)messages.push('Storage error');
 if(offlineProblem)messages.push('Cache unavailable');
 if(c&&c.configured){
   if(c.pending)messages.push(c.pending+' pending');
   if(c.error)messages.push('Sync error');
   else if(navigator.onLine&&!c.pending)messages.push(c.message);
 }else messages.push('Local only');
 if(stale)messages.push(weather?'Weather cached':'No forecast');
 const s=$('#status');s.textContent=messages.join(' · ');
 s.className=(!navigator.onLine||!storageOK||offlineProblem||stale||c&&(c.pending||c.error))?'warning':'';
}
function save(){
 state=normalize(state);
 if(!write(KEY,state))toast('Storage unavailable. Export a backup now.');
 if(cloud)cloud.localChanged(state);
 status();
}
function render(reset){
 const main=$('#main'),pos=reset?0:main.scrollTop;
 main.className=page==='home'?'home':'';
 main.innerHTML=({home,weather:weatherPage,calendar:calendarPage,meals:mealsPage,family:familyPage,reminders:remindersPage,settings:settingsPage})[page]();
 main.scrollTop=pos;
 $('#nav').innerHTML=tabs.map(t=>navBtn(t.toLowerCase(),icon(t.toLowerCase())+t,'tab')).join('');
 status();
}
function go(to,date){
 if(!tabs.some(t=>t.toLowerCase()===to))return;
 if(page==='settings'&&dirty)return ask('Discard changes?','Your display settings have not been saved.',()=>{dirty=false;closeDialog(false);go(to,date)},'Discard');
 page=to;
 if(page==='calendar'){selected=date||day;month=selected.slice(0,7)+'-01'}
 if(page==='meals'){weekStart=draft?draft.start:L.monday(date||day);mealsTab='plan'}
 if(page==='reminders')filter='open';
 render(true);
}
function openDialog(title,body,submit,label='Save',extra=''){
 if(!modal){restoreFocus=document.activeElement;if(restoreFocus&&restoreFocus.blur)restoreFocus.blur()}
 modal=true;dialog=submit;$('#sleep').hidden=true;$('#toast').hidden=true;
 const m=$('#modal');
 m.innerHTML=`<form novalidate role="dialog" aria-modal="true" aria-labelledby="dialog-title" id="editor">
 <div class="row bar"><h2 id="dialog-title">${esc(title)}</h2>${btn('close',icon('close'),'round','','Close')}</div>
 <div class="fields">${body}</div>
 <footer><div id="form-error" role="alert"></div><div class="actions">${extra}<span></span>${btn('close','Cancel','neutral')}${submit?`<button class="primary" type="submit">${label}</button>`:''}</div></footer></form>`;
 m.hidden=false;$('#app').setAttribute('aria-hidden','true');
 queueFit();
}
function closeDialog(refresh=true){
 modal=false;dialog=null;$('#modal').hidden=true;$('#modal').innerHTML='';$('#app').removeAttribute('aria-hidden');
 lastActivity=Date.now();if(refresh&&!(page==='settings'&&dirty))render();
 if(restoreFocus&&restoreFocus.isConnected&&restoreFocus.tagName==='BUTTON')restoreFocus.focus({preventScroll:true});
 queueFit();
}
function ask(title,msg,action,yes='Continue'){
 openDialog(title,'<p>'+esc(msg)+'</p>',action,yes);
}
function finish(msg){save();closeDialog();if(msg)toast(msg)}
function guard(test,msg){if(!test)throw Error(msg)}
function unchanged(before,nowValue){
 guard(json(before)===json(nowValue),'Changed on another device. Close and reopen to see the latest version.');
}
function uiError(err){
 const e=modal?$('#form-error'):$('#settings-error');
 if(e){e.textContent=err.message;if(!modal)e.scrollIntoView({block:'center'})}else toast(err.message);
}
function stepper(name,title,value,min,max){
 return `<div class="field"><span>${title}</span><div class="stepper">${btn('minus','−','',name,'Decrease '+title)}<input type="number" inputmode="numeric" aria-label="${title}" name="${name}" min="${min}" max="${max}" value="${value}">${btn('plus','+','',name,'Increase '+title)}</div></div>`
}
function check(name,title,checked=false,value='yes'){
 return `<label class="choice"><input type="checkbox" name="${name}" value="${esc(value)}" ${checked?'checked':''}><span>${esc(title)}</span></label>`
}
function removeBtn(act,id){return id?btn(act,'Delete','danger',id):''}
function numberField(v,min,max){
 guard(/^\d+$/.test(v)&&+v>=min&&+v<=max,'Enter a whole number from '+min+' to '+max+'.');return +v;
}


function weatherHome(){
 const w=weatherData(),k=todayIndex(w),c=w&&w.current;
 const periods=L.summary(w?hourly(w):[]);
 const cold=periods.filter(x=>Number.isFinite(x.feel)).sort((a,b)=>a.feel-b.feel)[0];
 const hour=+now().time.slice(0,2);
 const wet=periods.filter(x=>x.p>=40&&x.to>hour).sort((a,b)=>b.p-a.p)[0];
 const headline=wet?wet.name+' · Precip. up to '+wet.p+'%':cold?'Coldest feel · '+cold.name.toLowerCase()+' '+val(cold.feel):'Forecast unavailable';
 const clock=`<div class="clock ${state.settings.clock==='12'?'ampm':''}" id="clock">${textTime(now().time)}</div><div class="date-line">${dateTitle(day)}</div>`;
 const current=c?`<div class="temp-line">${weatherIcon(c.weather_code,!c.is_day)}<strong>${val(c.temperature_2m)}</strong><div><b>Feels like ${val(c.apparent_temperature)}</b><small>${condition(c.weather_code,!c.is_day)}</small></div></div>
 <div class="location"><span>${icon('pin')} ${esc(state.settings.city)}</span><b>${k>=0?'H '+val(w.daily.temperature_2m_max[k])+'  L '+val(w.daily.temperature_2m_min[k]):'Cached'}</b></div>`:note(weatherError||'Fetching local weather…');
 const rows=periods.map(x=>`<div class="period"><div>${weatherIcon(x.code,x.night)}</div><div><b>${x.name}</b><small>${condition(x.code,x.night)}${x.p>0?' · '+number(x.p,'%'):''}</small></div><b>${val(x.temp)}</b><b>${val(x.feel)}</b></div>`).join('');
 return navBtn('weather',clock+current,'card hero')+navBtn('weather',
    row('<h2>Today’s weather</h2>',icon('right'))+
    '<div class="period labels"><span></span><span>Period</span><span>Temp</span><span>Feels</span></div>'+rows+
    '<div class="insight">'+esc(headline)+'</div>','card periods');
}
function monthGrid(m,compact){
 const y=+m.slice(0,4),n=+m.slice(5,7),start=L.parse(m).getUTCDay(),hs=L.holidays(y);
 const days=L.monthDays(y,n),events=state.items.filter(i=>i.kind==='event');
 let s=`<div class="month" style="--weeks:${Math.ceil((start+days)/7)}">`+'SMTWTFS'.split('').map(c=>'<span>'+c+'</span>').join('')+'<i></i>'.repeat(start);
 for(let j=1;j<=days;j++){
   const d=L.iso(y,n,j),holiday=hs.find(h=>h.date===d),marked=events.some(i=>L.eventOn(i,d));
   const coffee=state.coffee[d]===true;
   const classes=[d===day&&'today',holiday&&'holiday',marked&&'marked',!compact&&d===selected&&'selected',coffee&&'coffee-day'];
   const label=d+(holiday?' '+holiday.name:'')+(marked?' with event':'')+(coffee?', coffee logged':'');
   s+=btn('date','<span>'+j+'</span>'+(coffee?icon('coffee'):''),classes.filter(Boolean).join(' '),d,label);
 }
 return s+'</div>';
}
function agenda(){
 const year=+day.slice(0,4);
 return state.items.filter(i=>i.kind==='event').map(i=>({title:i.title,date:L.eventDate(i),time:i.time,id:i.id,type:'event'}))
   .concat(specials().map(s=>({title:s.f.name,date:s.date,time:'',type:'family'})),
    L.holidays(year).concat(L.holidays(year+1)).map(h=>({title:h.name,date:h.date,time:'',type:'holiday'})))
   .filter(i=>i.date>=day).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.title.localeCompare(b.title));
}
function eventRow(e){
 const when=e.date===day?'Today':e.date===L.add(day,1)?'Tomorrow':L.pretty(e.date);
 return btn(e.id?'edit':'date',`<span>${when}</span><strong>${esc(e.title)}</strong><small>${textTime(e.time)}</small>`,'agenda '+e.type,e.id||e.date);
}
function taskRow(r,compact=false){
 const i=r.item,over=r.date<day&&!r.done,isDue=r.date<=day,key=i.id+'|'+r.date;
 const meta=[over?'Overdue '+L.pretty(r.date):compact?'':r.date===day?'Today':L.pretty(r.date),i.time?textTime(i.time):'',i.owner,
    compact?'':repeatText(i)].filter(Boolean).join(' · ');
 return `<div class="taskrow ${r.done?'completed':''}">${r.done||isDue?btn(r.done?'undo':'check','<span>'+(r.done?icon('check'):'')+'</span>','check',key,(r.done?'Undo ':'Complete ')+i.title):'<span class="soon">'+icon('calendar')+'</span>'}
 ${btn('edit',`<strong>${esc(i.title)}</strong><small class="${over?'red':''}">${esc(meta)}</small>`,'tasktitle',i.id)}</div>`
}
function familyStrip(){
 const c=child(),age=c&&L.age(c.date,day),sp=specials().filter(x=>!x.f.growth);
 let cells=`<div><span>${esc(childName())}</span><strong>${age?L.ageText(age):c?'Due soon':'Set birthday'}</strong><small>${age?age.totalDays+' days old':'Family setup'}</small></div>`;
 for(let i=0;i<3;i++){
   const x=sp[i];cells+=x?`<div><span>${esc(x.f.name)}</span><strong>${count(x.n)}</strong><small>${L.pretty(x.date,{year:'numeric'})}</small></div>`:`<div>${i===sp.length?'<span>Family dates</span><b>+ Add date</b>':''}</div>`;
 }
 return navBtn('family',cells,'card strip');
}
function home(){
 const tasks=taskRows().filter(r=>!r.done&&r.date<=day),events=agenda(),h=events.find(x=>x.type==='holiday');
 const m=day.slice(0,7)+'-01',title=L.pretty(m,{month:'long',year:'numeric',day:undefined});
 const week=L.coffeeWeek(state.coffee,day);
 const badge=`<b class="coffee-badge" aria-label="Coffee days this week: ${week.count} of ${week.limit}">${icon('coffee')}${week.count} / ${week.limit}</b>`;
 const cal=`<section class="card mini-cal">${navBtn('calendar','<h2>'+title+'</h2>'+badge+icon('right'),'row')}${monthGrid(m,true)}
 ${h?btn('date','<b>'+L.pretty(h.date)+'</b> · '+esc(h.title),'holiday-line',h.date):''}</section>`;
 const meals=`<section class="card mini-meals">${navBtn('meals','<h2>'+esc(childName())+'’s Meals</h2>'+icon('right'),'row')}
 ${['am','pm'].map(t=>mealCell(day+'_'+t,true)).join('')}</section>`;
 const reminders=`<section class="card tasks">${row(navBtn('reminders','<h2>Today’s Reminders</h2>'+(tasks.length>4?'<em>+'+(tasks.length-4)+'</em>':'')+icon('right'),'section-link'),addBtn('task'))}
 <div class="tasklist">${tasks.length?tasks.slice(0,4).map(r=>taskRow(r,true)).join(''):empty('All caught up for today.')}</div></section>`;
 const up=`<section class="card upcoming">${row(navBtn('calendar','<h2>Up Next</h2>'+icon('right'),'section-link'),addBtn('event'))}
 <div class="agenda-list">${events.slice(0,6).map(eventRow).join('')}</div></section>`;
 return `<div class="dashboard"><div class="col weather-col">${weatherHome()}</div><div class="col middle">${cal+meals}</div><div class="col right">${reminders+up}</div>${familyStrip()}</div>`
}
function line(title,sub,action=''){
 return `<div class="list-row"><div class="content"><b>${esc(title)}</b><small>${esc(sub)}</small></div>${action}</div>`
}
const editBtn=(i,kind='edit')=>btn(kind,'Edit','text',i.id);
function coffeePanel(date){
 const {days,count,limit}=L.coffeeWeek(state.coffee,date);
 const current=days.find(x=>x.date===date);
 const thisWeek=L.monday(date)===L.monday(day);
 const label=thisWeek?'Coffee days this week':'Coffee days';
 const period=L.pretty(days[0].date)+' – '+L.pretty(days[6].date);
 const outside=days.filter(d=>d.logged&&!d.planned).length;
 const status=count>limit?(count-limit)+' over limit':count===limit?'At limit':(limit-count)+' left';
 const strip=days.map((d,i)=>{
   const cl=['coffee-slot',d.logged&&'drank',d.planned&&'planned',d.date===date&&'chosen'].filter(Boolean).join(' ');
   const title=L.pretty(d.date,{weekday:'long'})+(d.planned?', planned':'')+(d.logged?', logged':'');
   return btn('date',`<small>${'MTWTFSS'[i]}</small><b>${d.logged?icon('coffee'):+d.date.slice(8)}</b>`,cl,d.date,title);
 }).join('');
 const dateText=date===day?'Today':L.pretty(date,{weekday:'short'});
 const description=current.planned?'Planned day':'Outside plan';
 const action=current.logged?btn('coffee-undo','Undo','coffee-undo',date,'Undo coffee for '+date):
   date<=day?btn('coffee-log','Log coffee','coffee-log',date,'Log coffee for '+date):'<small>Future date</small>';
 return `<section class="card coffee-panel" aria-label="Coffee tracker">
   <div class="row"><h2>${icon('coffee')} Coffee</h2><small>${period}</small></div>
   <div class="row coffee-total" aria-live="polite"><div><strong>${count} / ${limit}</strong><small>${label}</small></div>
     <b class="${count>limit?'red':''}">${status}</b></div>
   <div class="coffee-strip">${strip}</div>
   <small class="coffee-plan">Plan · Mon, Wed, Fri${outside?' · '+outside+' off plan':''}</small>
   <div class="row coffee-entry"><div><b>${dateText}</b><small>${description}${current.logged?' · Logged':''}</small></div>${action}</div>
 </section>`;
}
function calendarPage(){
 const hs=L.holidays(+selected.slice(0,4)).filter(h=>h.date.slice(0,7)===month.slice(0,7));
 const dated=state.items.filter(i=>i.kind==='event'?L.eventOn(i,selected):i.repeat==='after'?L.afterDue(i,state.done)===selected||state.done[i.id+'|'+selected]:L.occurs(i,selected)).sort((a,b)=>a.time.localeCompare(b.time));
 const cal=card(row(btn('month',icon('left'),'round','-1','Previous month'),'<h2>'+L.pretty(month,{day:undefined,month:'long',year:'numeric'})+'</h2>'+btn('month',icon('right'),'round','1','Next month'))+monthGrid(month,false)+row(note('Blue dot · Event<br>Red · Holiday or observance'),btn('date','Today','text',day)));
 const holidays=hs.length?card('<h2>Holidays & observances</h2>'+hs.map(h=>line(h.name,L.pretty(h.date)+' · '+h.scope,btn('date',icon('right'),'round',h.date,h.name))).join('')):'';
 const info=hs.filter(h=>h.date===selected).map(h=>line(h.name,h.scope)).join('')+familyOn(selected).map(f=>line(f.name,'Family date',editBtn(f,'family-edit'))).join('')+
 dated.map(i=>i.kind==='event'?line(i.title,textTime(i.time)+' · '+i.owner+' · Event',editBtn(i)):taskRow({item:i,date:selected,done:!!state.done[i.id+'|'+selected]})).join('');
 const sub=card(row('<h2>'+dateTitle(selected)+'</h2>',btn('task','+ Task','text'))+(info||empty('Nothing scheduled.')));
 const all=state.items.filter(i=>i.kind==='event').sort((a,b)=>L.eventDate(a).localeCompare(L.eventDate(b)));
 const events=past=>all.filter(i=>(L.eventDate(i)<day)===past).map(i=>line(i.title,L.pretty(L.eventDate(i),{year:'numeric'})+' · '+textTime(i.time)+' · '+i.owner+(i.repeat!=='none'?' · Legacy series ends here':''),editBtn(i))).join('');
 return '<div class="page">'+heading('Calendar',btn('event','+ New event','primary'))+'<div class="two-col calendar-layout"><div class="stack">'+cal+holidays+'</div><div class="stack">'+coffeePanel(selected)+sub+'</div></div>'+card('<h2>Upcoming events</h2>'+(events(false)||empty('No upcoming events.'))+'<details><summary>Past events</summary>'+events(true)+'</details>')+'</div>';
}
function familyPage(){
 const arr=state.family.slice().sort((a,b)=>(familyNext(a)||'z').localeCompare(familyNext(b)||'z'));
 return '<div class="page">'+heading('Family',btn('family-edit','+ Add date','primary'))+
 card(row('<h2>Birthdays & milestones</h2>',btn('setup','Quick setup','text'))+
 (arr.map(f=>{
   const next=familyNext(f),a=f.type==='birthday'&&L.age(f.date,day);
   return line(f.name,(a?L.ageText(a)+' · '+a.totalDays+' days old · ':'')+(next?L.pretty(next,{year:'numeric'})+' · '+count(L.diff(day,next)):'Past · '+L.pretty(f.date,{year:'numeric'})),editBtn(f,'family-edit'));
 }).join('')||empty('Add family dates to see countdowns here.')))+'</div>';
}

const repeats={none:'Never',daily:'Daily',weekly:'Weekly',biweekly:'Every 2 weeks',monthly:'Monthly',yearly:'Yearly',custom:'Every N days · fixed',after:'Every N days · after completion'};
function repeatText(i){
 return i.repeat==='none'?'':i.repeat==='custom'||i.repeat==='after'?'Every '+i.interval+(i.interval===1?' day':' days')+(i.repeat==='after'?' after completion':' · fixed'):repeats[i.repeat];
}
function remindersPage(){
 const rows=taskRows().filter(r=>filter==='all'||(filter==='done'?r.done:!r.done));
 const done=Object.keys(state.done).sort((a,b)=>String(state.done[b].at||b.split('|')[1]).localeCompare(String(state.done[a].at||a.split('|')[1])));
 const history=done.map(k=>{
   const [id,occ]=k.split('|'),i=findItem(id),v=state.done[k];
   return line(v.title||(i?i.title:'Removed task'),v===true?occ+' · Legacy':v.date+' · '+textTime(L.parts(new Date(v.at),TZ).time)+' · '+v.by,btn('undo','Undo','text',k));
 });
 return '<div class="page">'+heading('Reminders',btn('task','+ New reminder','primary'))+card(segmented({open:'Open',done:'Completed',all:'All'},filter,'filter')+
 (rows.map(r=>taskRow(r)).join('')||empty('No reminders here.'))+note('Fixed repeats follow the calendar. Missed dates do not stack. After-completion repeats count from the day you finish.'))+
 card(row('<h2>Completion history</h2>',done.length?btn('clear','Clear history','text red'):'')+(history.slice(0,30).join('')||empty('No completions yet.'))+
 (history.length>30?'<details><summary>Earlier completions</summary>'+history.slice(30).join('')+'</details>':''))+'</div>';
}
function startCheck(key){
 const [id,d]=key.split('|'),i=findItem(id);
 guard(i&&i.kind==='task'&&d<=day&&!state.done[key],'This reminder is no longer due.');
 const complete=who=>{
   unchanged(i,findItem(id));
   guard(!state.done[key]&&d<=day&&(i.repeat!=='after'||d===L.afterDue(i,state.done)),'Already completed or rescheduled. Please reopen.');
   state.done[key]={date:day,at:new Date().toISOString(),by:who,title:i.title};finish('Done · '+who);
 };
 const who=cloud.actor();
 if(['Dad','Mom'].includes(who)&&!isPad())return complete(who);
 openDialog('Who completed this?',note(esc(i.title))+'<div class="people">'+['Dad','Mom'].map(n=>btn('actor',`<span>${n[0]}</span>${n}`,'person',n)).join('')+'</div>',null);
 dialog=complete;
}
function undo(key){
 const i=findItem(key.split('|')[0]);
 guard(!i||i.repeat!=='after'||L.lastCompletion(i,state.done)===key,'Undo the latest completion first.');
 delete state.done[key];finish('Completion undone');
}
function itemEditor(kind,id){
 const old=id?findItem(id):null;
 if(old)kind=old.kind;
 const task=kind==='task',i=old||{title:'',date:page==='calendar'?selected:day,time:'',owner:'Family',repeat:'none',interval:1,notes:''};
 const owners=Array.from(new Set(['Family','Dad','Mom','Child','Pets',i.owner]));
 const legacy=!task&&i.repeat!=='none';
 const html=(legacy?note('Legacy repeat · saving keeps just the date below. Cancel to leave earlier occurrences intact.'):'')+
 field('title','Title',i.title,'text','maxlength="160" required')+
 '<div class="pair">'+field('date',task?'Start date':'Date',legacy?L.eventDate(i):i.date,'date','required')+field('time','Time · optional',i.time,'time')+'</div>'+
 select('owner',task?'Assigned to':'For',owners.map(o=>[o,o]),i.owner)+
 (task?select('repeat','Repeat',Object.entries(repeats),i.repeat)+`<div id="interval" ${['custom','after'].includes(i.repeat)?'':'hidden'}>${stepper('interval','Days between repeats',i.interval,1,3650)}</div>`+
 (old&&L.lastCompletion(i,state.done)?note('Changing the schedule starts a new series. Past completions stay in History.'):''):note('One-time event · remains in Calendar after that day.'))+
 `<label class="field"><span>Notes</span><textarea name="notes" maxlength="1000">${esc(i.notes)}</textarea></label>`;
 openDialog((old?'Edit ':'New ')+(task?'reminder':'event'),html,f=>{
   if(id)unchanged(old,findItem(id));
   const title=f.get('title').trim(),date=f.get('date'),time=f.get('time'),repeat=task?f.get('repeat'):'none';
   guard(title&&isDate(date)&&(!time||validTime(time)),'Enter a title, valid date and optional time.');
   const interval=['custom','after'].includes(repeat)?numberField(f.get('interval'),1,3650):1;
   const separate=old&&task&&L.lastCompletion(old,state.done)&&(date!==old.date||repeat!==old.repeat||interval!==old.interval&&['custom','after'].includes(repeat));
   const item={id:separate||!id?uid():id,title,date,time,owner:f.get('owner'),kind,repeat,interval,notes:f.get('notes')};
   state.items=state.items.filter(x=>x.id!==id).concat(item);
   if(task)filter='open';
   if(page==='calendar'){selected=date;month=date.slice(0,7)+'-01'}
   finish(task?'Reminder saved':'Event saved');
 },'Save',removeBtn('delete-item',id));
}
function familyEditor(id){
 const before=state.family.find(f=>f.id===id);
 const i=before||{name:'',type:'birthday',date:day};
 openDialog(id?'Edit family date':'Add family date',field('display','Display name',i.name,'text','maxlength="100"')+
 field('date','Original date',i.date,'date')+select('type','Type',[['birthday','Birthday'],['anniversary','Anniversary'],['annual','Other yearly date'],['once','One-time date']],i.type)+check('growth','Show age on Home for this birthday',i.growth),f=>{
  if(id)unchanged(before,state.family.find(v=>v.id===id));
  const name=f.get('display').trim(),date=f.get('date'),type=f.get('type');
  guard(name&&isDate(date),'Enter a name and date.');
  const growth=type==='birthday'&&f.has('growth');
  state.family=state.family.filter(v=>v.id!==id).map(x=>growth?Object.assign({},x,{growth:false}):x).concat({id:id||uid(),name,date,type,growth});finish();
 },'Save',removeBtn('delete-family',id));
}
function setup(){
 const fields=[['child','Child’s birthday','birthday'],['dad','Dad’s birthday','birthday'],['mom','Mom’s birthday','birthday'],['wedding','Wedding anniversary','anniversary']];
 openDialog('Quick family setup',note('Only fill in new dates. Leave other fields blank.')+field('childName','Child name',childName(),'text','maxlength="60"')+fields.map(a=>field(a[0],a[1],'','date')).join(''),f=>{
   const records=[];
   fields.forEach(([k,name,type])=>{
     const date=f.get(k);if(!date)return;
     guard(isDate(date),'Check your dates.');
     const growth=k==='child';
     if(growth)name=f.get('childName').trim()||'Jonas';
     guard(!state.family.some(x=>x.date===date&&x.name===name),'That date is already in Family.');
     records.push({id:uid(),date,name,growth:growth&&!child(),type});
   });
   state.family=state.family.concat(records);finish();
 });
}


let editingMeal;
const foodStatus={new:'Not introduced',testing:'Testing',introduced:'Introduced',hold:'On hold'};
const foods=()=>Object.keys(state.foods).map(k=>state.foods[k]).sort((a,b)=>a.name.localeCompare(b.name));
const names=ids=>ids.map(id=>state.foods[id]?state.foods[id].name:'Unavailable food').join(' + ');
const slotName=k=>k.endsWith('_am')?'Morning':'Afternoon';
const mealTitle=k=>L.pretty(k.slice(0,10),{weekday:'short'})+' · '+slotName(k);
const historyDays=id=>L.daysFor(state.meals,id,null,day,true);
const activeDraft=()=>draft&&draft.start===weekStart?draft.entries:null;
function mealCell(k,mini){
 const proposed=!state.meals[k]&&!mini&&activeDraft()&&activeDraft()[k],m=state.meals[k]||proposed;
 const logged=m&&m.served!==null,canLog=k.slice(0,10)<=day&&!proposed;
 const held=m&&m.ids.some(id=>!state.foods[id]||state.foods[id].status==='hold');
 const tag=logged?(m.served.length?'Served':'Skipped'):held?'Review':proposed?'Draft':'';
 const label=logged&&!m.served.length?'No food served':logged?names(m.served):m?names(m.ids):'Plan meal';
 const title=`<span class="meal-name"><small>${slotName(k)}${tag?' · '+tag:''}</small><b>${esc(label)}</b></span>`;
 return `<div class="mealcell ${logged?'logged':held?'held':proposed?'proposed':''}">
 ${btn(mini&&(!m&&!foods().length)?'meals':logged?'serve':proposed?'edit-draft':'meal', (mini?'<span class="meal-icon">'+icon(k.endsWith('_am')?'sun':'meals')+'</span>':'')+title,'meal-open',k)}
 ${m&&canLog?btn('serve','<span>'+(logged?icon('check'):'')+'</span>','check',k,'Record '+mealTitle(k)):''}</div>`;
}
function mealPlan(){
 const end=L.add(weekStart,6),drafts=activeDraft();
 const range=L.pretty(weekStart)+' – '+L.pretty(end,{year:'numeric'});
 const title=row(btn('week',icon('left'),'round','-7','Previous week'),'<h2>'+range+'</h2>'+btn('week',icon('right'),'round','7','Next week'));
 const bar=drafts?`<div class="draft-bar">${note('Review highlighted meals. Tap a meal to change it before sharing.')}
 <div class="toolbar">${btn('discard-draft','Discard','neutral')}${btn('publish','Publish plan','primary')}</div></div>`:
 row(btn('week','This week','text','0'),end<day?'':btn('generate','Suggest meals','soft'));
 const days=Array.from({length:7},(_,i)=>{
   const d=L.add(weekStart,i);
   return `<div class="plan-day ${day===d?'current':''}"><div><b>${shortDay(d)}</b><small>${L.pretty(d)}</small></div>${mealCell(d+'_am',false)+mealCell(d+'_pm',false)}</div>`;
 }).join('');
 const planned=Object.assign({},drafts||{},state.meals);
 const stats=foods().filter(f=>f.target&&f.status==='introduced').map(f=>{
   const actual=L.daysFor(state.meals,f.id,weekStart,end,true).length;
   const n=L.daysFor(planned,f.id,weekStart,end,false).filter(d=>d>=day||L.daysFor(state.meals,f.id,d,d,true).length).length;
   return line(f.name,actual+' served · '+n+' covered · goal '+f.target+' days',editBtn(f,'food'));
 }).join('');
 return '<div class="meal-grid">'+card(title+bar+days)+card('<h2>Weekly goals</h2>'+note('Each food counts once per day. Coverage includes days served and upcoming plans, including draft meals.')+
 (stats||empty('Set a weekly goal for foods marked Introduced.'))+btn('meal-tab','Food library '+icon('right'),'text','foods')+
 note('Suggestions use your goals and only fill empty slots with introduced foods. Review every meal. Targets may exceed the available slots.'))+'</div>';
}
function mealsPage(){
 const actions=btn('food','+ Add food','primary');
 let html=heading(esc(childName())+'’s Meals',actions)+segmented({plan:'Week',foods:'Food library',history:'History'},mealsTab,'meal-tab');
 if(!foods().length)html+=card('<h2>Start with a food</h2>'+note('Add the foods your family wants to track. Choose their status and set your own weekly goals. You can plan meals manually or review suggestions before publishing.'));
 if(mealsTab==='plan')html+=mealPlan();
 if(mealsTab==='foods')html+=card('<h2>Food library</h2>'+note('Testing counts distinct days actually served. Only you can change a food’s status.')+
 foods().map(f=>{
   const days=historyDays(f.id),last=days[days.length-1];
   return line(f.name,foodStatus[f.status]+(f.status==='testing'?' · '+days.length+'/'+f.observe+' days observed':f.status==='introduced'?' · '+f.target+' days/week':'')+
   (last?' · Last served '+L.pretty(last,{year:'numeric'}):' · Never logged'),editBtn(f,'food'));
 }).join(''));
 if(mealsTab==='history'){
   const list=Object.keys(state.meals).filter(k=>state.meals[k].served!==null).sort().reverse();
   html+=card('<h2>Meal history</h2>'+(list.map(k=>line(names(state.meals[k].served)||'Skipped',mealTitle(k)+' · '+k.slice(0,4),btn('serve','Review','text',k))).join('')||empty('No servings recorded yet.')));
 }
 return '<div class="page">'+html+'</div>';
}
function foodEditor(id){
 const old=state.foods[id],f=old||{name:'',status:'new',target:0,observe:3,notes:''};
 const used=id&&Object.keys(state.meals).some(k=>state.meals[k].ids.includes(id));
 const last=historyDays(id);
 openDialog(id?'Edit food':'Add food',field('foodname','Food',f.name,'text','maxlength="80"')+
 select('status','Status',Object.entries(foodStatus),f.status)+
 '<div class="pair">'+stepper('target','Goal · days per week',f.target,0,7)+stepper('observe','Observation days',f.observe,1,30)+'</div>'+
 note('Your tracking preferences only. A goal of 0 turns off suggestions. On hold keeps past records and stops new plans.')+
 (last.length?note('Served · '+last.slice(-8).map(d=>L.pretty(d)).join(' / ')):'')+
 `<label class="field"><span>Notes</span><textarea name="notes" maxlength="500">${esc(f.notes)}</textarea></label>`+
 (used?note('This food is in a meal. Use On hold to keep its history.'):''),
 fd=>{
    if(id)unchanged(old,state.foods[id]);
    const name=fd.get('foodname').trim(),key=id||uid();
    guard(name&&!foods().some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase()),'Enter a unique food name.');
    state.foods[key]={id:key,name,status:fd.get('status'),target:numberField(fd.get('target'),0,7),observe:numberField(fd.get('observe'),1,30),notes:fd.get('notes')};
    if(!id)mealsTab='foods';
    finish('Food saved');
 },'Save',used?'':removeBtn('delete-food',id));
}
function mealEditor(k,proposed){
 editingMeal=state.meals[k];
 const m=state.meals[k],slot=proposed&&activeDraft()?activeDraft()[k]:m;
 if(m&&m.served!==null)return serve(k);
 const list=foods().filter(f=>f.status!=='hold'&&(!proposed||f.status==='introduced'));
 if(!list.length&&m)return ask('No available foods','Remove this planned meal? Your food library will be kept.',()=>{unchanged(m,state.meals[k]);delete state.meals[k];finish()},'Remove');
 if(!list.length)return ask('No available foods','Add a food or change its status in the food library.',()=>{closeDialog(false);go('meals');mealsTab='foods';render()},'Food library');
 openDialog(mealTitle(k),note(proposed?'Select introduced foods for this draft.':'Choose foods for this meal. Log what was served separately.')+
 list.map(f=>check('ids',f.name+' · '+foodStatus[f.status],!!slot&&slot.ids.includes(f.id),f.id)).join(''),fd=>{
   unchanged(m,state.meals[k]);
   const ids=fd.getAll('ids');
   guard(ids.length&&ids.every(id=>state.foods[id]&&state.foods[id].status!=='hold'&&(!proposed||state.foods[id].status==='introduced')),'Choose at least one available food.');
   if(proposed){draft.entries[k]={ids,served:null};closeDialog();return}
   state.meals[k]={ids,served:null};finish('Meal saved');
 },proposed?'Update draft':'Save meal',slot?btn(proposed?'drop-draft':'drop-meal','Remove','danger',k):'');
}
function serve(k){
 const m=state.meals[k];
 guard(m&&k.slice(0,10)<=day,'Only log meals for today or earlier.');
 editingMeal=m;
 const logged=m.served!==null;
 openDialog(mealTitle(k),'<h3>What was served?</h3>'+note('Select only the foods actually eaten. Leave all unchecked to record a skipped meal.')+
 m.ids.map(id=>check('served',names([id]),logged?m.served.includes(id):false,id)).join(''),fd=>{
   unchanged(m,state.meals[k]);state.meals[k]={ids:m.ids,served:fd.getAll('served')};finish('Meal logged');
 },logged?'Update':'Log meal',logged?btn('unserve','Undo log','danger',k):'');
}
function generate(){
 if(draft&&draft.start!==weekStart){
   return ask('Replace unpublished draft?','Only one week can be in review at a time.',()=>{draft=null;closeDialog(false);generate()},'Replace');
 }
 const entries=L.propose(state.foods,state.meals,weekStart,day);
 if(!Object.keys(entries).length)return toast('No suggestions. Check weekly goals and empty slots.');
 draft={start:weekStart,entries};render(true);
}
function publish(){
 const entries=activeDraft();
 guard(entries&&Object.keys(entries).length,'No draft to publish.');
 guard(Object.keys(entries).every(k=>!state.meals[k]&&k.slice(0,10)>=day&&entries[k].ids.every(id=>state.foods[id]&&state.foods[id].status==='introduced')),'Plans or foods have changed. Discard this draft and try again.');
 Object.assign(state.meals,entries);draft=null;finish('Weekly plan saved');
}


function cloudPanel(){
 const c=cloudInfo||{message:'Starting'};
 return '<h2>Family Cloud</h2>'+note(esc(c.message)+(c.user?' · '+esc(c.user)+' · '+esc(c.actor):'')+(c.pending?' · '+c.pending+' unsynced':''))+
 (c.error?'<p class="red">'+esc(c.error)+'</p>':'')+
 (c.configured?'<div class="toolbar">'+
 (!c.user?btn('login','Sign in','primary'):btn('logout','Sign out','neutral'))+
 (c.user&&c.ready&&!c.linked?c.exists?btn('connect','Connect existing','primary'):btn('init','Initialize household','primary'):'')+
 btn('retry','Retry sync','soft')+'</div>'+note('Dates, reminders, history, meals and coffee days are shared. Display and location stay on this device.'):note('Local mode · no Firebase configuration.'));
}
function login(){
 openDialog('Sign in to Family Cloud',field('email','Email','','email','autocomplete="username"')+
 field('password','Password','','password','autocomplete="current-password"')+
 select('actor','This device is used by',[['Dad','Dad'],['Mom','Mom'],['iPad','Shared iPad']],cloud.actor()),f=>{
   guard(f.get('email').trim()&&f.get('password'),'Enter your email and password.');
   return cloud.signIn(f.get('email').trim(),f.get('password'),f.get('actor')).then(()=>closeDialog());
 },'Sign in');
}
function settingsPage(){
 const s=state.settings;
 return '<div class="page">'+heading('Settings')+'<div class="two-col"><form id="preferences" class="card" novalidate><h2>Display</h2><div class="fields">'+
 '<div class="pair">'+select('theme','Appearance',[['auto','Sunrise & sunset'],['light','Light'],['dark','Dark']],s.theme)+select('clock','Clock',[['24','24-hour'],['12','12-hour']],s.clock)+'</div>'+
 select('idle','Return to Home on iPad',[[0,'Never'],[30,'30 seconds'],[60,'1 minute'],[120,'2 minutes'],[300,'5 minutes']],s.idle)+
 check('sleep','Dim to night clock on iPad',s.sleep)+'<div class="pair">'+field('sleepStart','From',s.sleepStart,'time')+field('sleepEnd','Until',s.sleepEnd,'time')+'</div>'+
 row('<h2>Weather</h2>',btn('local','Sheppard West','text'))+field('city','Area name',s.city,'text','maxlength="50"')+'<div class="pair">'+
 field('lat','Latitude',s.lat,'number','step="any"')+field('lon','Longitude',s.lon,'number','step="any"')+'</div>'+
 note('Toronto time · °C · coordinates sent to Open-Meteo.')+'<div id="settings-error" role="alert"></div><button class="primary" type="submit">Save settings</button></div></form>'+
 '<div class="stack"><section class="card" id="cloud-panel">'+cloudPanel()+'</section>'+
 card('<h2>Data & backup</h2>'+note('Backups include personal records and display settings. Keep your JSON file private.')+'<div class="toolbar">'+btn('export','Export JSON','soft')+btn('import','Import JSON','neutral')+
 '<input id="import-file" type="file" accept="application/json,.json" hidden></div>'+(!cloudInfo.linked?btn('reset','Reset local data','text red'):'')+
 note('Family Hub 2.2.0 · Toronto<br>'+('serviceWorker' in navigator&&!offlineProblem?'Offline cache supported':'Offline cache unavailable')+' · <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>'))+'</div></div></div>';
}
function resetWeather(){
 weather=null;lastFetch=0;weatherError='';
 try{localStorage.removeItem(WK)}catch(e){}
 fetchWeather(false);
}
function preferences(f){
 const old=state.settings;
 const s={theme:f.get('theme'),clock:f.get('clock'),sleep:f.has('sleep'),sleepStart:f.get('sleepStart'),sleepEnd:f.get('sleepEnd'),idle:+f.get('idle'),city:f.get('city').trim(),lat:+f.get('lat'),lon:+f.get('lon'),customLocation:true};
 guard(validTime(s.sleepStart)&&validTime(s.sleepEnd),'Select two valid times.');
 guard(s.city&&f.get('lat')&&f.get('lon')&&Math.abs(s.lat)<=90&&Math.abs(s.lon)<=180,'Enter a location and valid coordinates.');
 state.settings=s;dirty=false;save();if(s.lat!==old.lat||s.lon!==old.lon)resetWeather();render();tick();toast('Settings saved');
}
function importBackup(input){
 const file=input.files[0];if(!file)return;input.value='';
 guard(file.size<=5*1024*1024,'Backup too large.');
 const reader=new FileReader();
 reader.onerror=()=>toast('Could not read that file.');
 reader.onload=()=>{
   try{
    const raw=JSON.parse(reader.result),old=!('foods' in raw)&&!('meals' in raw);
    guard(old||('foods' in raw&&'meals' in raw),'Incomplete meal data.');
    const next=normalize(raw),was=json(state),linked=cloud.info().linked;
    const keepCoffee=!('coffee' in raw);
    if(keepCoffee)next.coffee=state.coffee;
    ask('Restore backup?',(linked?'Replace records on ALL connected devices? ':'Replace local data? ')+(old?'Older backup · your current meals will be kept. ':'Meals will also be replaced. ')+(keepCoffee?'Coffee days will be kept. ':'Coffee days will also be replaced. ')+'Export a backup first.',()=>{
      guard(!cloud.info().pending,'Wait for pending changes to sync first.');
      guard(was===json(state)&&linked===cloud.info().linked,'Records changed. Reopen the backup.');
      if(old){next.foods=state.foods;next.meals=state.meals}
      draft=null;dirty=false;state=next;resetWeather();finish('Backup restored');
    },'Restore');
   }catch(e){uiError(e)}
 };
 reader.readAsText(file);
}


function isPad(){return /iPad/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)}
function tablet(){return isPad()||window.innerWidth>=700&&!/iPhone|Android.+Mobile/.test(navigator.userAgent)}
// Scroll only the editor content, never refocus or replace the active field.
let keepTimer;
function revealField(){
 const el=document.activeElement;
 if(!el||!el.matches('input:not([type=checkbox]),textarea,select'))return;
 const container=el.closest('#editor .fields')||el.closest('#main');
 if(!container)return;
 const view=container.getBoundingClientRect(),r=el.getBoundingClientRect();
 if(r.bottom>view.bottom-10)container.scrollTop+=r.bottom-view.bottom+10;
 else if(r.top<view.top+8)container.scrollTop-=view.top-r.top+8;
}
function keepVisible(){
 clearTimeout(keepTimer);
 requestAnimationFrame(()=>requestAnimationFrame(revealField));
 keepTimer=setTimeout(revealField,300);
}
if(window.visualViewport)visualViewport.addEventListener('resize',keepVisible);
window.addEventListener('resize',keepVisible);
function act(a,v,b){
 switch(a){
 case 'close':closeDialog();break;
 case 'date':if(page==='calendar'){selected=v;month=v.slice(0,7)+'-01';render()}else go('calendar',v);break;
 case 'coffee-log':case 'coffee-undo':{
   guard(page==='calendar'&&v===selected&&isDate(v),'Select a calendar date.');
   const log=a==='coffee-log';
   guard(!log||v<=now().date,'Future dates cannot be logged.');
   if(log===!!state.coffee[v])break;
   if(log)state.coffee[v]=true;
   else delete state.coffee[v];
   save();render();
   if(storageOK)toast((log?'Coffee logged · ':'Coffee removed · ')+L.pretty(v));
   break;
 }
 case 'month':month=L.shiftMonth(month,+v);selected=month;render();break;
 case 'task':case 'event':itemEditor(a);break;
 case 'edit':itemEditor(null,v);break;
 case 'check':startCheck(v);break;
 case 'actor':dialog(v);break;
 case 'undo':undo(v);break;
 case 'filter':filter=v;render();break;
 case 'family-edit':familyEditor(v);break;
 case 'setup':setup();break;
 case 'clear':{
   const hist=json(state.done);
   ask('Clear completion history?','This reopens completed reminders and resets after-completion dates on all linked devices.',()=>{
     guard(hist===json(state.done),'History changed. Try again.');state.done={};finish()
   },'Clear');break;
 }
 case 'delete-family':case 'delete-item':{
   const group=a==='delete-family'?'family':'items',item=state[group].find(x=>x.id===v);
   guard(item,'Already removed.');
   ask('Delete this record?',(item.title||item.name)+' will be removed. Completion history is kept.',()=>{
     unchanged(item,state[group].find(x=>x.id===v));state[group]=state[group].filter(x=>x.id!==v);finish();
   },'Delete');break;
 }
 case 'minus':case 'plus':{
   const x=b.form.elements.namedItem(v);x.value=Math.max(+x.min,Math.min(+x.max,(+x.value||0)+(a==='minus'?-1:1)));break;
 }
 case 'meals':go('meals');break;
 case 'meal-tab':mealsTab=v;render(true);break;
 case 'food':foodEditor(v);break;
 case 'delete-food':ask('Delete food?',state.foods[v].name+' will be removed.',()=>{
    guard(!Object.keys(state.meals).some(k=>state.meals[k].ids.includes(v)),'Food in use. Set it to On hold.');
    delete state.foods[v];finish();
 },'Delete');break;
 case 'week':{
   const next=+v?L.add(weekStart,+v):L.monday(day);
   const change=()=>{draft=null;weekStart=next;render()};
   if(draft&&draft.start!==next)ask('Discard draft?','Changing weeks clears unpublished suggestions.',()=>{closeDialog(false);change()},'Discard');
   else{weekStart=next;render()}break;
 }
 case 'meal':case 'edit-draft':mealEditor(v,a==='edit-draft');break;
 case 'serve':serve(v);break;
 case 'unserve':unchanged(editingMeal,state.meals[v]);state.meals[v].served=null;finish('Log removed');break;
 case 'drop-meal':{
   const m=state.meals[v];
   unchanged(editingMeal,m);guard(m&&m.served===null,'Meal changed. Reopen the plan.');
   ask('Remove planned meal?',mealTitle(v),()=>{unchanged(m,state.meals[v]);delete state.meals[v];finish()},'Remove');break;
 }
 case 'drop-draft':delete draft.entries[v];if(!Object.keys(draft.entries).length)draft=null;closeDialog();break;
 case 'generate':generate();break;
 case 'discard-draft':draft=null;render();break;
 case 'publish':publish();break;
 case 'refresh':fetchWeather(true);break;
 case 'login':login();break;
 case 'retry':cloud.wake();break;
 case 'init':ask('Initialize household?','Use this device’s records to create the first shared household?',()=>cloud.initialize().then(()=>closeDialog()));break;
 case 'connect':ask('Connect existing?','Replace local records with the shared household? Export your local data first.',()=>cloud.connectExisting().then(()=>closeDialog()));break;
 case 'logout':ask('Sign out?','Linked records will be removed from this device. The cloud copy stays intact.',()=>cloud.signOut().then(()=>{draft=null;closeDialog()}),'Sign out');break;
 case 'local':{
   const prefs=$('#preferences'),s=defaults().settings;
   ['city','lat','lon'].forEach(k=>prefs.elements.namedItem(k).value=s[k]);dirty=true;break;
 }
 case 'export':exportData();break;
 case 'import':$('#import-file').click();break;
 case 'reset':ask('Reset local data?','This removes all local records. Export a backup first.',()=>{
    guard(!cloud.info().linked,'Sign out first.');draft=null;dirty=false;state=defaults();resetWeather();finish('Reset complete');
 },'Reset');break;
 }
}
function activity(){lastActivity=Date.now()}
document.addEventListener('click',e=>{
 activity();
 const b=e.target.closest('button');if(!b||b.disabled||modal&&!b.closest('#modal'))return;
 const d=b.dataset;
 try{if(d.page){$('#toast').hidden=true;go(d.page)}else if(d.action)act(d.action,d.value,b)}catch(err){uiError(err)}
});
document.addEventListener('submit',e=>{
 e.preventDefault();activity();
 const form=e.target,fd=new FormData(form);
 try{
  if(form.getAttribute('id')==='preferences'){preferences(fd);return}
  if(form.getAttribute('id')!=='editor'||!dialog||!form.querySelector('[type=submit]'))return;
  const result=dialog(fd);
  if(result&&typeof result.then==='function'){
    Array.from(form.querySelectorAll('button')).forEach(b=>b.disabled=true);
    result.catch(err=>{Array.from(form.querySelectorAll('button')).forEach(b=>b.disabled=false);uiError(err)});
  }
 }catch(err){uiError(err)}
});
function edited(e){
 activity();if(e.target.closest('#preferences'))dirty=true;
 if(e.target.name==='repeat')$('#interval').hidden=!['after','custom'].includes(e.target.value);
}
document.addEventListener('input',edited);
document.addEventListener('change',e=>{edited(e);if(e.target.id==='import-file')try{importBackup(e.target)}catch(err){uiError(err)}});
document.addEventListener('keydown',e=>{
 activity();
 if(e.key==='Escape'&&modal&&!$('#editor button').disabled)closeDialog();
 if(e.key==='Tab'&&modal){
  const a=Array.from($('#editor').querySelectorAll('input,select,button,textarea')).filter(b=>b.offsetHeight&&!b.disabled);
  const j=a.indexOf(document.activeElement);
  if(a.length&&(j<0||e.shiftKey&&j===0||!e.shiftKey&&j===a.length-1)){e.preventDefault();a[e.shiftKey?a.length-1:0].focus()}
 }
 if(e.target.id==='sleep'&&['Enter',' '].includes(e.key))e.target.click();
});
document.addEventListener('touchstart',activity,{passive:true});
document.addEventListener('focusin',e=>{if(e.target.matches('input,textarea,select')){activity();queueFit();keepVisible()}});
function tick(){
 const n=now(),s=state.settings;
 if(n.date!==day){
    day=n.date;lastFetch=0;fetchWeather(false);
    if(!modal&&!dirty){if(page==='calendar'){selected=day;month=day.slice(0,7)+'-01'}if(page==='meals')weekStart=L.monday(day);render()}
 }
 if(lastMinute!==n.time){
   lastMinute=n.time;
   if($('#clock'))$('#clock').textContent=textTime(n.time);
   $('#sleep-time').textContent=textTime(n.time);$('#sleep-date').textContent=dateTitle(day);
   if(!modal&&(page==='weather'||page==='home'&&n.time.endsWith(':00')))render();status();
 }
 let night=n.time<'07:00'||n.time>='19:00';
 const w=weatherData(),k=todayIndex(w);
 if(k>=0&&w.daily.sunrise[k]&&w.daily.sunset[k])night=n.time<w.daily.sunrise[k].slice(11,16)||n.time>=w.daily.sunset[k].slice(11,16);
 const dark=s.theme==='dark'||s.theme==='auto'&&night;
 document.documentElement.classList.toggle('dark',dark);
 const idle=tablet()&&!modal&&!dirty&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement&&document.activeElement.tagName);
 const sleep=s.sleep&&s.sleepStart!==s.sleepEnd&&(s.sleepStart<s.sleepEnd?n.time>=s.sleepStart&&n.time<s.sleepEnd:n.time>=s.sleepStart||n.time<s.sleepEnd);
 $('#sleep').hidden=!idle||!sleep||Date.now()<awakeUntil;
 if(idle&&page!=='home'&&s.idle&&Date.now()-lastActivity>s.idle*1000)go('home');
}
function boot(){
 weekStart=L.monday(day);$('#gear').innerHTML=icon('settings');
 $('#sleep').onclick=()=>{awakeUntil=Date.now()+600000;$('#sleep').hidden=true;activity();go('home')};
 window.addEventListener('online',()=>{lastFetch=0;fetchWeather(false);status()});
 window.addEventListener('offline',status);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();fetchWeather(false)}});
 cloud=window.HubCloud.create({get:()=>state,apply:v=>{
   const next=normalize(v);state=next;write(KEY,state);
   if(!modal&&page!=='settings')render();else status();
 },notify:c=>{cloudInfo=c;status();const el=$('#cloud-panel');if(el)el.innerHTML=cloudPanel()}});
 cloudInfo=cloud.info();render();tick();
 setInterval(()=>{if(!document.hidden)tick()},1000);
 setInterval(()=>{if(!document.hidden)fetchWeather(false)},60000);
 fetchWeather(false);cloud.start().catch(()=>{});
}

var viewportFrame=0,lastHeight=0;
function fitViewport(){viewportFrame=0;var root=document.documentElement,v=window.visualViewport,h=window.innerHeight||root.clientHeight; if(root.clientHeight>0)h=Math.min(h,root.clientHeight);if(v&&v.height>0&&Math.abs(v.scale-1)<0.02)h=Math.min(h,v.height);root.style.setProperty('--offset',(v?Math.max(0,v.offsetTop):0)+'px');h=Math.floor(h);if(h>0&&h!==lastHeight){lastHeight=h;root.style.setProperty('--hub-height',h+'px');root.classList.toggle('hub-compact',h<700);root.classList.toggle('hub-short',h<610);}}
function queueFit(){if(!viewportFrame)viewportFrame=window.requestAnimationFrame(fitViewport);}
fitViewport();window.addEventListener('resize',queueFit);window.addEventListener('orientationchange',function(){queueFit();setTimeout(queueFit,250);setTimeout(queueFit,700)});window.addEventListener('pageshow',queueFit);document.addEventListener('visibilitychange',function(){if(!document.hidden)queueFit()});if(window.visualViewport)window.visualViewport.addEventListener('resize',queueFit);setTimeout(queueFit,250);setTimeout(queueFit,1000);

if(window.visualViewport)window.visualViewport.addEventListener('scroll',queueFit);
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(function(){offlineProblem=true;status()});
boot();
})();
