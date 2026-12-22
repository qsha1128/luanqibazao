// Run with node test-coffee.js. No network, SDK or credentials required.
const assert = require('node:assert/strict');
const L = require('./logic');
const C = require('./cloud');
const empty = {version:1, settings:{}, family:[], items:[], done:{}, meals:{}, foods:{}};
const days = {'2026-12-27':true,'2026-12-28':true,'2027-01-01':true,'2027-01-03':true,'2027-01-04':true};
const week = L.coffeeWeek(days,'2027-01-01');
assert.deepEqual(week.days.filter(d=>d.planned).map(d=>d.date),['2026-12-28','2026-12-30','2027-01-01']);
assert.equal(week.limit,3);
assert.equal(week.count,3);
assert.equal(L.coffeeWeek(days,'2026-12-27').count,1);
assert.equal(L.coffeeWeek(days,'2027-01-04').count,1);
assert.equal(L.coffeeWeek({...days,'2026-12-29':true},'2027-01-03').count,4);
assert.equal(L.coffeeWeek({},'2028-02-29').count,0);
for(const [instant,date] of [
 ['2027-03-15T03:59:59Z','2027-03-14'],['2027-03-15T04:00:00Z','2027-03-15'],
 ['2027-11-08T04:59:59Z','2027-11-07'],['2027-11-08T05:00:00Z','2027-11-08']
]){
 const local=L.parts(new Date(instant),'America/Toronto').date;
 assert.equal(local,date);
 assert.equal(L.coffeeWeek({[date]:true},local).count,1);
}
// Two devices can log different dates or the same date without replacing a whole week.
const base={...empty,items:[{id:'event'}],done:{task:true},meals:{slot:{ids:['food']}},foods:{food:{id:'food'}}};
const old=C.pack(base);
assert.deepEqual(C.unpack(old,empty).coffee,{});
const record=date=>C.diff(old,C.pack({...base,coffee:{[date]:true}}));
const a=record('2026-12-21'), b=record('2026-12-22');
assert.deepEqual(a,{'c_2026-12-21':true});
const both=C.overlay(C.overlay(C.overlay(old,a),b),a);
assert.deepEqual(C.unpack(both,empty).coffee,{'2026-12-21':true,'2026-12-22':true});
assert.deepEqual(C.pack(C.unpack(both,empty)),both);
const undo=C.diff(C.overlay(old,a),old);
assert.deepEqual(undo,{'c_2026-12-21':null});
assert.deepEqual(C.overlay(both,undo),C.overlay(old,b));
assert.deepEqual(C.overlay(C.overlay(both,undo),C.diff(C.overlay(old,b),old)),old);
console.log('Coffee dates, DST, legacy records, shared edits and undo passed');
