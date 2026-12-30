/* Kitchen OS model. ES5 syntax; no external libraries. */
(function(root){
'use strict';
var M={VERSION:'1.0.0',STORES:['Costco','大统华 T&T','Metro','华泰'],UNITS:['g','kg','lb','oz','ml','L','个','包','盒','份'],KINDS:['recipes','meals','offers','groceries','inventory','tasks','babyFoods','babyLogs','ratings','settings']};
M.copy=function(x){return JSON.parse(JSON.stringify(x));};
M.date=function(d){d=d||new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)};
M.parseDate=function(s){var a=s.split('-');return new Date(+a[0],+a[1]-1,+a[2],12)};
M.shift=function(s,n){var d=M.parseDate(s);d.setDate(d.getDate()+n);return M.date(d)};
M.week=function(s){var d=M.parseDate(s||M.date());return M.shift(M.date(d),-d.getDay())};
M.id=function(){return Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10)};
M.blank=function(){var r={};M.KINDS.forEach(function(k){r[k]={}});return {schema:1,records:r,screen:{cookId:'',step:0,timers:[],done:{}}}};
M.list=function(s,k){return Object.keys(s.records[k]||{}).map(function(id){var x=M.copy(s.records[k][id]);x.id=id;return x})};
M.get=function(s,k,id){return s.records[k]&&s.records[k][id]||null};
M.clean=function(v,n){return String(v==null?'':v).trim().slice(0,n||1000)};
M.num=function(v){return isFinite(+v)&&+v>=0?+v:0};
M.safeURL=function(v){return /^https:\/\/[^\s<>"]+$/i.test(v||'')?v:''};
M.ing=function(s){return M.clean(s,12000).split(/\n/).filter(function(l){return l.trim()}).map(function(l){var a=l.split('|');return {name:M.clean(a[0],80),qty:M.num(a[1]),unit:M.UNITS.indexOf(M.clean(a[2]))>=0?M.clean(a[2]):'份'}}).filter(function(x){return x.name})};
M.ingText=function(a){return (a||[]).map(function(x){return [x.name,x.qty,x.unit].join(' | ')}).join('\n')};
M.steps=function(s){return M.clean(s,16000).split(/\n/).filter(function(l){return l.trim()}).map(function(l){var a=l.split('|');return {text:M.clean(a[0],1000),minutes:Math.min(720,M.num(a[1])),temp:M.clean(a[2],40)}}).filter(function(x){return x.text})};
M.stepsText=function(a){return (a||[]).map(function(x){return [x.text,x.minutes||0,x.temp||''].join(' | ')}).join('\n')};
M.unit=function(u){var a={g:['g',1],kg:['g',1000],lb:['g',453.59237],oz:['g',28.349523125],ml:['ml',1],L:['ml',1000]};return a[u]||[u,1]};
M.key=function(name,unit){return M.clean(name,80).toLowerCase().replace(/\s+/g,'')+'|'+M.unit(unit)[0]};
M.round=function(x){return Math.round(x*100)/100};
M.validOffer=function(o,date){return o.price>0&&o.qty>0&&o.start<=date&&o.end>=date&&!!o.source};
M.best=function(s,name,unit,date){var key=M.key(name,unit),u=M.unit(unit);return M.list(s,'offers').filter(function(o){return M.validOffer(o,date)&&M.key(o.name,o.unit)===key}).map(function(o){o.unitPrice=o.price/(o.qty*M.unit(o.unit)[1])*u[1];return o}).sort(function(a,b){return a.unitPrice-b.unitPrice})};
M.meal=function(s,date,slot){return M.get(s,'meals',date+'_'+slot)};
M.grocery=function(s,week){var sums=Object.create(null);M.list(s,'meals').filter(function(m){return m.date>=week&&m.date<=M.shift(week,6)}).forEach(function(m){var r=M.get(s,'recipes',m.recipeId);if(!r)return;(r.ingredients||[]).forEach(function(i){var k=M.key(i.name,i.unit),u=M.unit(i.unit);if(!sums[k])sums[k]={name:i.name,qty:0,unit:u[0]};sums[k].qty+=i.qty*u[1]*(m.servings||r.servings||2)/(r.servings||2)})});M.list(s,'inventory').filter(function(i){return i.qty>0&&(!i.expiry||i.expiry>=week)}).forEach(function(i){var k=M.key(i.name,i.unit);if(sums[k])sums[k].qty-=i.qty*M.unit(i.unit)[1]});return Object.keys(sums).map(function(k){var o=sums[k];o.qty=M.round(Math.max(0,o.qty));return o}).filter(function(o){return o.qty>0})};
M.tasks=function(s,date){return M.list(s,'tasks').filter(function(t){return t.date===date}).sort(function(a,b){return (a.time||'').localeCompare(b.time||'')})};
M.babyCount=function(s,id,week){return M.list(s,'babyLogs').filter(function(l){return l.foodId===id&&l.date>=week&&l.date<=M.shift(week,6)&&l.status==='已吃'}).length};
M.demo=function(){var s=M.blank(),w=M.week(),today=M.date(),r=s.records;var recipes=[
['番茄牛腩','牛肉 | 500 | g\n番茄 | 3 | 个\n洋葱 | 1 | 个','番茄与洋葱切块，牛肉切块。 | 0 |\n按自己的食谱炖至软烂，确认牛肉熟透。 | 0 |','冷藏解冻牛肉；准备番茄和洋葱'],
['烤三文鱼','三文鱼 | 400 | g\n西兰花 | 300 | g','准备鱼和蔬菜。 | 0 |\n烤箱 400°F 预热；烤至中心达到 158°F／70°C（鱼类），计时仅供参考。 | 12 | 400°F','检查鱼是否已冷藏解冻'],
['鸡肉蔬菜饭','鸡腿 | 500 | g\n米 | 200 | g\n胡萝卜 | 2 | 个','处理鸡肉和蔬菜，注意生熟分开。 | 0 |\n烹调鸡肉至中心 165°F／74°C。 | 0 |','冷藏解冻鸡肉'],
['番茄鸡蛋面','鸡蛋 | 3 | 个\n番茄 | 2 | 个\n面条 | 200 | g','煮面，炒番茄和鸡蛋至全熟。 | 10 |',''],
['豆腐蔬菜饭','豆腐 | 1 | 盒\n西兰花 | 200 | g\n米 | 200 | g','准备食材，煮米饭并炒熟豆腐蔬菜。 | 0 |',''],
['快速牛肉饭','牛肉 | 300 | g\n米 | 200 | g','按食材切法和安全中心温度烹调。 | 0 |','确认是否有已备好的牛肉']];recipes.forEach(function(a,i){r.recipes['demo'+i]={name:a[0],servings:2,ingredients:M.ing(a[1]),steps:M.steps(a[2]),prep:a[3],minutes:i===3?15:30,source:'示例数据',url:'',photo:'',quick:i===3||i===5}});for(var i=0;i<7;i++){['lunch','dinner'].forEach(function(slot,j){var d=M.shift(w,i);r.meals[d+'_'+slot]={date:d,slot:slot,recipeId:'demo'+((i*2+j)%recipes.length),servings:2,note:''}})};r.inventory.a={name:'米',qty:1,unit:'kg',place:'储藏柜',expiry:'',note:'示例库存'};r.inventory.b={name:'鸡腿',qty:500,unit:'g',place:'冷冻',expiry:'',note:'示例库存'};r.groceries.a={name:'番茄',qty:6,unit:'个',store:'未分配',done:false,week:w};r.tasks.a={title:'核对冰箱和冷冻库存',date:today,time:'08:00',owner:'Daniel',note:'示例任务'};r.tasks.b={title:'准备今晚用的蔬菜',date:today,time:'12:00',owner:'April',note:'示例任务'};r.babyFoods.a={name:'燕麦',target:3,status:'已引入',texture:'泥糊',note:'仅为示例，不是 Jonas 的实际记录'};r.babyFoods.b={name:'鸡蛋',target:2,status:'待核对',texture:'软烂',note:'家长核对医嘱与实际引入历史'};return s};
M.encode=function(v){if(v===null)return {nullValue:null};if(typeof v==='string')return {stringValue:v};if(typeof v==='boolean')return {booleanValue:v};if(typeof v==='number')return Math.floor(v)===v?{integerValue:String(v)}:{doubleValue:v};if(Array.isArray(v))return {arrayValue:{values:v.map(M.encode)}};var f={};Object.keys(v).forEach(function(k){if(k!=='__proto__'&&k!=='constructor'&&k!=='prototype')f[k]=M.encode(v[k])});return {mapValue:{fields:f}}};
M.decode=function(v){if('stringValue'in v)return v.stringValue;if('booleanValue'in v)return v.booleanValue;if('integerValue'in v)return +v.integerValue;if('doubleValue'in v)return +v.doubleValue;if('nullValue'in v)return null;if('arrayValue'in v)return (v.arrayValue.values||[]).map(M.decode);var f=v.mapValue&&v.mapValue.fields||{},o={};Object.keys(f).forEach(function(k){if(k!=='__proto__'&&k!=='constructor'&&k!=='prototype')o[k]=M.decode(f[k])});return o};
M.fields=function(s){return M.encode(s).mapValue.fields};
M.fromFields=function(f){return M.decode({mapValue:{fields:f}})};
M.valid=function(s){
function map(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
function str(x){return typeof x==='string'}
function n(x){return typeof x==='number'&&isFinite(x)&&x>=0}
function unit(x){return M.UNITS.indexOf(x)>=0}
function date(x){return str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)}
var limits={recipes:300,meals:1000,offers:500,groceries:500,inventory:500,tasks:1000,babyFoods:300,babyLogs:1000,ratings:600,settings:10};
var checks={recipes:function(x){return str(x.name)&&n(x.servings)&&x.servings>0&&n(x.minutes)&&Array.isArray(x.ingredients)&&x.ingredients.every(function(i){return map(i)&&str(i.name)&&n(i.qty)&&unit(i.unit)})&&Array.isArray(x.steps)&&x.steps.every(function(i){return map(i)&&str(i.text)&&n(i.minutes)&&str(i.temp)})&&str(x.prep)&&str(x.source)&&str(x.url)&&str(x.photo)&&typeof x.quick==='boolean'},meals:function(x){return date(x.date)&&['lunch','dinner'].indexOf(x.slot)>=0&&str(x.recipeId)&&n(x.servings)&&str(x.note)},offers:function(x){return str(x.name)&&M.STORES.indexOf(x.store)>=0&&n(x.price)&&n(x.qty)&&unit(x.unit)&&date(x.start)&&date(x.end)&&str(x.source)},groceries:function(x){return str(x.name)&&n(x.qty)&&unit(x.unit)&&str(x.store)&&typeof x.done==='boolean'&&date(x.week)},inventory:function(x){return str(x.name)&&n(x.qty)&&unit(x.unit)&&str(x.place)&&str(x.expiry)&&str(x.note)},tasks:function(x){return str(x.title)&&date(x.date)&&str(x.time)&&str(x.owner)&&str(x.note)},babyFoods:function(x){return str(x.name)&&n(x.target)&&str(x.status)&&str(x.texture)&&str(x.note)},babyLogs:function(x){return str(x.foodId)&&date(x.date)&&str(x.slot)&&str(x.status)&&str(x.texture)&&str(x.note)},ratings:function(x){return str(x.recipeId)&&str(x.person)&&n(x.score)&&x.score>=1&&x.score<=5&&str(x.note)},settings:function(x){return str(x.prefs)}};
if(!map(s)||s.schema!==1||Object.keys(s).sort().join(',')!=='records,schema,screen'||!map(s.records)||!map(s.screen)||Object.keys(s.records).sort().join(',')!==M.KINDS.slice().sort().join(','))return false;
var c=s.screen;if(Object.keys(c).sort().join(',')!=='cookId,done,step,timers'||!str(c.cookId)||!n(c.step)||c.step>50||Math.floor(c.step)!==c.step||!Array.isArray(c.timers)||c.timers.length>12||!map(c.done)||Object.keys(c.done).length>1000||!c.timers.every(function(t){return map(t)&&str(t.id)&&str(t.name)&&n(t.duration)&&n(t.remaining)&&n(t.deadline)}))return false;
return M.KINDS.every(function(k){var x=s.records[k];return map(x)&&Object.keys(x).length<=limits[k]&&Object.keys(x).every(function(id){return id!=='__proto__'&&id!=='constructor'&&id!=='prototype'&&map(x[id])&&checks[k](x[id])})})};
M.timerLeft=function(t,now){return t.deadline?Math.max(0,Math.ceil((t.deadline-now)/1000)):Math.max(0,t.remaining||0)};
M.fmt=function(n){return ('0'+Math.floor(n/60)).slice(-Math.max(2,String(Math.floor(n/60)).length))+':'+('0'+n%60).slice(-2)};
M.recipe=function(o){return {name:M.clean(o.name,100),servings:Math.max(1,Math.min(20,M.num(o.servings)||2)),minutes:Math.min(720,M.num(o.minutes)),ingredients:Array.isArray(o.ingredients)?o.ingredients.slice(0,60).map(function(i){return {name:M.clean(i.name,80),qty:M.num(i.qty),unit:M.UNITS.indexOf(i.unit)>=0?i.unit:'份'}}).filter(function(i){return i.name}):M.ing(o.ingredients),steps:Array.isArray(o.steps)?o.steps.slice(0,50).map(function(i){return {text:M.clean(i.text,1000),minutes:Math.min(720,M.num(i.minutes)),temp:M.clean(i.temp,40)}}).filter(function(i){return i.text}):M.steps(o.steps),prep:M.clean(o.prep,1000),source:M.clean(o.source,100),url:M.safeURL(o.url),photo:M.safeURL(o.photo),quick:!!o.quick}};
root.KM=M;
})(typeof module!=='undefined'?module.exports:this);
