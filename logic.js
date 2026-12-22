/* Pure calendar and recurrence engine. Calendar dates are UTC day numbers, not local elapsed hours. */
(function(root){'use strict';var DAY=86400000;function pad(n){return ('0'+n).slice(-2)}function iso(y,m,d){return String(y)+'-'+pad(m)+'-'+pad(d)}function parse(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;var a=s.split('-').map(Number),t=new Date(Date.UTC(a[0],a[1]-1,a[2]));return t.getUTCFullYear()===a[0]&&t.getUTCMonth()===a[1]-1&&t.getUTCDate()===a[2]?t:null}function str(t){return iso(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate())}function add(s,n){return str(new Date(parse(s).getTime()+n*DAY))}function diff(a,b){return Math.round((parse(b)-parse(a))/DAY)}function monthDays(y,m){return new Date(Date.UTC(y,m,0)).getUTCDate()}function shiftMonth(s,n){var t=parse(s),a=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+n,1));return iso(a.getUTCFullYear(),a.getUTCMonth()+1,Math.min(t.getUTCDate(),monthDays(a.getUTCFullYear(),a.getUTCMonth()+1)))}var clocks={};function parts(now,tz){var f=clocks[tz]||(clocks[tz]=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})),p={};f.formatToParts(now).forEach(function(x){p[x.type]=x.value});return {date:p.year+'-'+p.month+'-'+p.day,time:(p.hour==='24'?'00':p.hour)+':'+p.minute,second:p.second}}function pretty(s,opts){return parse(s).toLocaleDateString('en-US',Object.assign({timeZone:'UTC',month:'short',day:'numeric'},opts||{}))}function age(b,t){if(!parse(b)||!parse(t)||b>t)return null;var x=parse(b),y=parse(t),m=(y.getUTCFullYear()-x.getUTCFullYear())*12+y.getUTCMonth()-x.getUTCMonth();if(shiftMonth(b,m)>t)m--;return {years:Math.floor(m/12),months:m%12,totalMonths:m,days:diff(shiftMonth(b,m),t),totalDays:diff(b,t)}}function ageText(a){if(!a)return 'Not yet born';var list=[];if(a.years)list.push(a.years+' yr'+(a.years===1?'':'s'));if(a.months||a.years)list.push(a.months+' mo');if(!a.years)list.push(a.days+' day'+(a.days===1?'':'s'));return list.join(' ')}function annual(s,y){var t=parse(s),m=t.getUTCMonth()+1;return iso(y,m,Math.min(t.getUTCDate(),monthDays(y,m)))}function nextAnnual(s,t){var y=parse(t).getUTCFullYear(),d=annual(s,y);return d<t?annual(s,y+1):d}function occurs(item,d){if(d<item.date)return false;var n=diff(item.date,d),r=item.repeat||'none',a=parse(item.date),b=parse(d),months=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();if(r==='none')return n===0;if(r==='daily')return true;if(r==='weekly')return n%7===0;if(r==='biweekly')return n%14===0;if(r==='monthly')return shiftMonth(item.date,months)===d;if(r==='yearly')return annual(item.date,b.getUTCFullYear())===d;if(r==='custom')return n%Math.max(1,Number(item.interval)||1)===0;return false}function latest(item,t){if(item.date>t)return null;if((item.repeat||'none')==='none')return item.date;var d=t;for(var i=0;i<Math.min(diff(item.date,t)+1,3660);i++,d=add(d,-1)){if(occurs(item,d))return d}return null}function next(item,t){var d=t<item.date?item.date:t;for(var i=0;i<3660;i++,d=add(d,1)){if(occurs(item,d))return d;if((item.repeat||'none')==='none')return null}return null}function nth(y,m,w,n){var f=parse(iso(y,m,1));return iso(y,m,1+(w-f.getUTCDay()+7)%7+(n-1)*7)}function easter(y){var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return iso(y,Math.floor(n/31),n%31+1)}function holidays(y){var out=[];function h(date,name,scope){out.push({date:date,name:name,scope:scope})}var both='ON & federal',on='Ontario',fed='Federal',obs='Observance';var v=iso(y,5,24);v=add(v,-((parse(v).getUTCDay()+6)%7));h(iso(y,1,1),"New Year's Day",both);h(nth(y,2,1,3),'Family Day',on);h(add(easter(y),-2),'Good Friday',both);h(easter(y),'Easter Sunday',obs);h(add(easter(y),1),'Easter Monday',obs);h(v,'Victoria Day',both);h(iso(y,7,1),'Canada Day',both);h(nth(y,8,1,1),'Civic Holiday',obs);h(nth(y,9,1,1),'Labour Day',both);h(iso(y,9,30),'National Day for Truth and Reconciliation',fed);h(nth(y,10,1,2),'Thanksgiving',both);h(iso(y,11,11),'Remembrance Day',fed);h(iso(y,12,25),'Christmas Day',both);h(iso(y,12,26),'Boxing Day',both);return out.sort(function(a,b){return a.date.localeCompare(b.date)})}function lastCompletion(item,done){var keys=Object.keys(done).filter(function(k){return k.indexOf(item.id+'|')===0&&done[k]});keys.sort(function(a,b){var va=done[a],vb=done[b],aa=va.at||a.split('|')[1],bb=vb.at||b.split('|')[1];return bb.localeCompare(aa)||b.localeCompare(a)});return keys[0]||null}function afterDue(item,done){var k=lastCompletion(item,done);if(!k)return item.date;var v=done[k],d=v.date||k.split('|')[1];return add(d,Math.max(1,Math.min(3650,Number(item.interval)||1)))}
// Old series keep their history and at most one final date at this release.
function eventDate(x){
  if(x.repeat==='none'||!x.repeat||x.repeat==='after')return x.date;
  return next(x,'2026-12-21')||x.date;
}
function eventOn(x,d){
  return x.kind==='event' && d<=eventDate(x) && (x.date===d||occurs(x,d));
}
function monday(date){return add(date,-((parse(date).getUTCDay()+6)%7))}
function daysFor(meals,id,start,end,actual){
  const days=[];
  Object.keys(meals).sort().forEach(function(k){
    const d=k.slice(0,10),m=meals[k],ids=m.served||(actual?[]:m.ids);
    if((!start||start<=d)&&(!end||end>=d)&&ids.includes(id)&&!days.includes(d))days.push(d);
  });
  return days;
}
// Suggest only empty slots. Each target counts distinct days, even after partial servings.
function propose(foods,meals,start,today){
  const result={},end=add(start,6),available=[],meta={};
  const list=Object.keys(foods).map(k=>foods[k]).filter(f=>f.status==='introduced'&&f.target)
    .sort((a,b)=>b.target-a.target||a.name.localeCompare(b.name));
  for(let i=0;i<7;i++){
    const d=add(start,i);
    if(d<today)continue;
    ['am','pm'].forEach(s=>{if(!meals[d+'_'+s])available.push(d+'_'+s)});
  }
  if(!available.length)return result;
  list.forEach(f=>{
    const actual=daysFor(meals,f.id,null,end,true);
    const fixed=daysFor(meals,f.id,start,end,false).filter(d=>d>=today||actual.includes(d));
    meta[f.id]={fixed,prior:actual.filter(d=>d<start).pop()};
  });
  const used=id=>meta[id].fixed.concat(Object.keys(result).filter(k=>result[k].ids[0]===id).map(k=>k.slice(0,10)));
  // A full day may be freed by moving another suggestion. Never move a saved meal.
  function place(id,seen){
    if(seen.has(id))return false;
    seen.add(id);
    const dates=used(id),prior=meta[id].prior,anchors=prior?dates.concat(prior):dates;
    const candidates=available.filter(k=>!dates.includes(k.slice(0,10))).map(k=>{
      const d=k.slice(0,10),gap=anchors.length?Math.min(...anchors.map(a=>Math.abs(diff(a,d)))):7;
      const free=available.filter(key=>!result[key]&&key.startsWith(d)).length;
      const score=(result[k]?0:100)+Math.min(gap,Math.ceil(7/foods[id].target))*4+free*.5-diff(start,d)*.01;
      return {k,score};
    }).sort((a,b)=>b.score-a.score||a.k.localeCompare(b.k));
    for(const x of candidates){
      const key=x.k;
      if(!result[key]||place(result[key].ids[0],seen)){
        result[key]={ids:[id],served:null};return true;
      }
    }
    return false;
  }
  for(let round=0;round<7;round++){
    for(const f of list){
      if(Object.keys(result).length>=available.length)return result;
      if(used(f.id).length<f.target)place(f.id,new Set());
    }
  }
  return result;
}
function summary(hours){
  function mean(h,k){
    const v=h.map(x=>x[k]).filter(Number.isFinite);
    return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
  }
  return [['Morning',6,11],['Noon',11,14],['Afternoon',14,18],['Evening',18,23]].map(a=>{
    const h=hours.filter(x=>+x.time.slice(0,2)>=a[1]&&+x.time.slice(0,2)<a[2]);
    const pop=h.map(x=>x.p).filter(Number.isFinite),codes={};
    h.forEach(x=>{if(Number.isFinite(x.code))codes[x.code]=(codes[x.code]||0)+1});
    const top=Object.keys(codes).sort((a,b)=>codes[b]-codes[a]||b-a)[0];
    return {name:a[0],from:a[1],to:a[2],temp:mean(h,'temp'),feel:mean(h,'feel'),
      code:top===undefined?null:+top,night:!!h.length&&h.filter(x=>x.night).length>h.length/2,p:pop.length?Math.max(...pop):null};
  });
}

// Calendar dates are Toronto-local strings. Use calendar arithmetic even across DST.
function coffeeWeek(records,date){
  const start=monday(date),days=[];
  for(let i=0;i<7;i++){
    const key=add(start,i);
    days.push({date:key,planned:i===0||i===2||i===4,logged:records[key]===true});
  }
  return {days,count:days.filter(d=>d.logged).length,limit:days.filter(d=>d.planned).length};
}
var api={coffeeWeek,eventDate,eventOn,summary,daysFor,propose,monday,lastCompletion:lastCompletion,afterDue:afterDue,parse:parse,iso:iso,str:str,add:add,diff:diff,monthDays:monthDays,shiftMonth:shiftMonth,parts:parts,pretty:pretty,age:age,ageText:ageText,nextAnnual:nextAnnual,annual:annual,occurs:occurs,latest:latest,next:next,holidays:holidays,pad:pad};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HubLogic=api})(this);
