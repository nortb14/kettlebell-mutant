'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','app.js'),'utf8');
const segment=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const context=vm.createContext({demo:null,START:'2026-11-18',Intl,Date});
vm.runInContext(segment('function today()','function stats()')+'\n'+segment('function analyticsMonday(','let activityOffset=0;'),context);
const result=(input,now)=>JSON.parse(JSON.stringify(context.analyticsSummary(input,now)));
test('unique days, not workout sessions or weight, drive all records',()=>{
 const rows=['2026-11-18','2026-11-18','2026-11-19','2026-11-20','2026-11-23','2026-12-01','2026-12-01','2026-12-02','2026-12-04'];
 const a=result(rows,'2026-12-04');
 assert.equal(a.bestMonth.n,4);assert.deepEqual(a.bestMonth.periods,['2026-11']);
 assert.equal(a.bestWeek.n,3);assert.deepEqual(a.bestWeek.periods,['2026-11-16','2026-11-30']);
 assert.equal(a.activeWeeks,3);assert.equal(a.bestStreak.n,3);
 assert.deepEqual(a.recentWeeks.map(w=>w.n),[3,1,3]);
 assert.equal(a.recentMonths.at(-1).n,3);
});
test('ties, inactive periods, future dates and dates before project start',()=>{
 const a=result(['2026-11-17','2026-11-18','2026-12-02','2027-01-03','2027-02-02'],'2027-01-03');
 assert.equal(a.bestMonth.n,1);assert.deepEqual(a.bestMonth.periods,['2026-11','2026-12','2027-01']);
 assert.equal(a.activeWeeks,3);
 assert.deepEqual(a.recentWeeks.map(w=>w.n),[0,0,0,1]);
 assert.equal(a.recentWeeks.at(-1).start,'2026-12-28');
 assert.equal(a.recentWeeks.at(-1).end,'2027-01-03');
 assert.equal(a.recentWeeks.at(-1).current,true);
});
test('empty data and partial current periods remain valid',()=>{
 const a=result([],'2026-11-18');
 assert.equal(a.bestStreak.n,0);assert.equal(a.bestMonth.n,0);assert.equal(a.bestWeek.n,0);
 assert.equal(a.activeWeeks,0);assert.deepEqual(a.recentWeeks.map(w=>w.n),[0]);
 assert.deepEqual(a.recentMonths.map(m=>m.n),[0]);
 const html=context.personalAnalytics({ds:[]});
 assert.match(html,/Личные рекорды/);assert.match(html,/Регулярность по неделям/);
 assert.match(html,/Динамика по месяцам/);
 assert.doesNotMatch(html,/NaN|undefined|Недельная цель|плана/);
});
test('history windows roll across years, include zeros and retain all-time records',()=>{
 const a=result(['2026-11-18','2026-11-19','2026-11-20','2027-08-03'],'2027-08-05');
 assert.equal(a.bestMonth.n,3);
 assert.deepEqual(a.recentMonths.map(m=>m.month),['2027-03','2027-04','2027-05','2027-06','2027-07','2027-08']);
 assert.deepEqual(a.recentMonths.map(m=>m.n),[0,0,0,0,0,1]);
 assert.equal(a.activeWeeks,2);
});
