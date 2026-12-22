'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const segment=(start,end)=>{
 const a=source.indexOf(start),b=source.indexOf(end,a);
 assert.ok(a>=0&&b>a,'Expected app.js section '+start);
 return source.slice(a,b);
};
// Exercise the actual production functions, not a second implementation.
// Stub browser/Google APIs; no network or user calendar access.
const code=[
 segment('const LEVELS=','const WRITE_SCOPE='),
 segment('function today()','const AWARD_DATA='),
 segment('const AWARD_DATA=','const MUTANT_ART='),
 segment('function workoutMessage(','function showUnlocks('),
 segment('const PENDING_WORKOUT_KEY=','\nasync function sync('),
 segment('async function sync(','\nrender();setSyncUI();')
].join('\n');
const now=Date.parse('2026-12-22T00:10:00+03:00');
class Clock extends Date{
 constructor(...args){super(...(args.length?args:[now]));}
 static now(){return now;}
}
function form(date,time,weights){return {get:k=>({date,time}[k]),getAll:()=>weights};}
const response=(status,data)=>({status,ok:status>=200&&status<300,json:async()=>structuredClone(data)});
function fixture(){
 const storage=new Map(),events=new Map(),posts=[],messages=[],errors=[];
 const rewards=[];
 const controls={losePost:false,conflict:false,storageFail:false,confirm:true};
 const fetch=async(url,options={})=>{
  const u=new URL(url),id=u.pathname.split('/events/')[1];
  if(options.method==='POST'){
   const payload=JSON.parse(options.body);posts.push(payload);
   if(events.has(payload.id))return response(409,{});
   events.set(payload.id,payload);
   if(controls.losePost){controls.losePost=false;throw Error('Connection lost after commit');}
   if(controls.conflict){controls.conflict=false;return response(409,{});}
   return response(200,payload);
  }
  if(id)return events.has(id)?response(200,events.get(id)):response(404,{});
  return response(200,{items:[...events.values()]});
 };
 function boot(){
  const localStorage={
   getItem:k=>storage.get(k)??null,
   setItem(k,v){if(controls.storageFail&&k==='km.pendingWorkout.v1')throw Error('Quota exceeded');storage.set(k,String(v));},
   removeItem:k=>storage.delete(k)
  };
  const ctx=vm.createContext({
   demo:null,localStorage,crypto,Date:Clock,Intl,URLSearchParams,console,
   navigator:{onLine:true},document:{visibilityState:'visible'},window:{},fetch,console:{warn:()=>{},error:(...args)=>errors.push(args)},
   confirm:()=>controls.confirm,alert:m=>errors.push(m),clearTimeout:()=>{},
   $:()=>({classList:{add(){}}}),notify:m=>messages.push(m),
   render(){},refreshWeightPicker(){},setSyncUI(){},showUnlocks(list,gained){rewards.push({list:JSON.parse(JSON.stringify(list)),gained});},
   validToken:()=>true,authorize:async()=>{},
   calendarRequest:fetch,
   validWeight:k=>Number.isFinite(k)&&k>=1&&k<=100&&Number.isInteger(k*2),
   START:'2026-11-18',tab:'home',config:{calendar:'primary'},busy:false,
   connectionVersion:0,lastAttempt:0,accessToken:'test',
   load:(k,d)=>storage.has(k)?JSON.parse(storage.get(k)):d,
   save:(k,v)=>localStorage.setItem(k,JSON.stringify(v)),
   rows:JSON.parse(storage.get('iq.rows')??'[]'),status:''
  });
  vm.runInContext(code,ctx);
  return {discard:()=>ctx.discardPendingWorkout(),record:async f=>{await ctx.recordWorkout(f);assert.deepEqual(errors,[]);},sync:async()=>{await ctx.sync();assert.deepEqual(errors,[]);},stats:()=>JSON.parse(JSON.stringify(ctx.stats())),goals:()=>JSON.parse(JSON.stringify(vm.runInContext("nearestGoals(stats())",ctx))),award:()=>vm.runInContext("awards(stats()).find(a=>a[1]==='Двойная доза чугуна')[2]",ctx)};
 }
 return {boot,controls,events,posts,messages,rewards,storage,pending:()=>JSON.parse(storage.get('km.pendingWorkout.v1')??'null')};
}
test('normal write keeps XP, one session and both weights',async()=>{
 const f=fixture(),app=f.boot();
 await app.record(form('2026-12-21','23:40',[12,16]));
 assert.equal(f.posts.length,1);assert.match(f.posts[0].id,/^km[0-9a-f]{32}$/);
 assert.equal(f.posts[0].extendedProperties.private.kmCompleted,'true');
 assert.equal(Date.parse(f.posts[0].end.dateTime)-Date.parse(f.posts[0].start.dateTime),3600000);
 const s=app.stats();assert.equal(s.n*100,100);assert.equal(s.sessions,1);
 assert.deepEqual(s.weights,[12,16]);assert.equal(s.master,1);
 assert.equal(s.rs.length,2);assert.equal(app.award(),1);
 assert.equal(f.pending(),null);
});
test('lost response + reload + changed time preserves the original operation',async()=>{
 const f=fixture();f.controls.losePost=true;
 await f.boot().record(form('2026-12-21','23:40',[16]));
 const pending=f.pending();assert.ok(pending);assert.equal(f.events.size,1);
 const reopened=f.boot();await reopened.sync(); // read-only sync cannot erase retry intent
 assert.equal(f.pending().id,pending.id);
 await reopened.record(form('2026-12-21','23:41',[12]));
 assert.equal(f.posts.length,1);assert.equal(f.pending(),null);
 assert.equal(reopened.stats().sessions,1);assert.deepEqual(reopened.stats().weights,[16]);
 assert.equal(reopened.award(),1);
});
test('404 recovery posts with the same ID and exact original payload',async()=>{
 const f=fixture();f.controls.losePost=true;
 await f.boot().record(form('2026-12-21','23:40',[12,16]));
 const original=f.posts[0];f.events.clear(); // model an uncommitted POST
 await f.boot().record(form('2026-12-21','23:50',[20]));
 assert.equal(f.posts.length,2);assert.deepEqual(f.posts[1],original);
 assert.equal(f.events.size,1);assert.equal(f.pending(),null);
});
test('409 is verified by GET, not treated as automatic success',async()=>{
 const f=fixture();f.controls.conflict=true;
 const app=f.boot();await app.record(form('2026-12-21','23:40',[16]));
 assert.equal(f.pending(),null);assert.equal(app.stats().sessions,1);
});
test('two actual sessions on one Moscow date count twice but grant XP once',async()=>{
 const f=fixture(),app=f.boot();
 await app.record(form('2026-12-21','12:00',[16]));
 await app.record(form('2026-12-21','23:50',[16]));
 assert.equal(f.events.size,2);assert.notEqual(f.posts[0].id,f.posts[1].id);
 const s=app.stats();assert.equal(s.sessions,2);assert.equal(s.n*100,100);
 assert.equal(s.master,1);assert.equal(app.award(),2);
 assert.deepEqual(s.ds,['2026-12-21']);
 for(let i=0;i<5;i++)await app.sync();
 assert.deepEqual(app.stats(),s);
});
test('storage failure blocks POST; exact duplicate check remains active',async()=>{
 const f=fixture(),app=f.boot();f.controls.storageFail=true;
 await app.record(form('2026-12-21','23:40',[16]));assert.equal(f.posts.length,0);
 f.controls.storageFail=false;
 await app.record(form('2026-12-21','23:40',[16]));
 await app.record(form('2026-12-21','23:40',[16]));
 assert.equal(f.posts.length,1);assert.equal(f.pending(),null);
});
test('cancelled or mismatched events cannot confirm an uncertain operation',async()=>{
 const f=fixture();f.controls.losePost=true;
 await f.boot().record(form('2026-12-21','23:40',[16]));
 const id=f.pending().id;f.events.get(id).status='cancelled';
 await f.boot().record(form('2026-12-21','23:41',[16]));
 assert.equal(f.pending().id,id);assert.equal(f.posts.length,1);
 delete f.events.get(id).status;f.events.get(id).extendedProperties.private.kmOperationId='wrong';
 await f.boot().record(form('2026-12-21','23:41',[16]));
 assert.equal(f.pending().id,id);assert.equal(f.posts.length,1);
});
test('declining recovery preserves the pending operation without a new write',async()=>{
 const f=fixture();f.controls.losePost=true;
 await f.boot().record(form('2026-12-21','23:40',[16]));
 const id=f.pending().id;f.controls.confirm=false;
 await f.boot().record(form('2026-12-21','23:41',[16]));
 assert.equal(f.pending().id,id);assert.equal(f.posts.length,1);
});

test('explicit discard removes only the local intent, never the calendar event',async()=>{
 const f=fixture();f.controls.losePost=true;
 await f.boot().record(form('2026-12-21','23:40',[16]));
 f.controls.confirm=false;f.boot().discard();assert.ok(f.pending());
 f.controls.confirm=true;f.boot().discard();assert.equal(f.pending(),null);
 assert.equal(f.events.size,1);assert.equal(f.posts.length,1);
});



test('v1.7 goals and combined reward screen use existing stats; identical sync does not replay',async()=>{
 const f=fixture();
 for(let i=0;i<19;i++){
  const date=new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10),id='seed'+i;
  f.events.set(id,{id,summary:(i<9?'IQ16':'IQ12')+' Тренировка',start:{dateTime:date+'T12:00:00+03:00'},end:{dateTime:date+'T13:00:00+03:00'}});
 }
 const app=f.boot();await app.sync();
 assert.equal(f.rewards.length,0,'initial import does not replay historical awards');
 const goals=app.goals();
 assert.equal(goals.rank.name,'Боец');
 assert.equal(goals.award[1],'Батя в форме');
 assert.equal(goals.master.k,16);
 assert.equal(goals.master.target,10);
 await app.record(form('2026-12-21','23:40',[12,16]));
 assert.equal(f.rewards.length,1);
 assert.equal(f.rewards[0].gained,1);
 assert.equal(f.rewards[0].list.filter(x=>x.kind==='rank')[0].name,'Боец');
 assert.ok(f.rewards[0].list.some(x=>x.kind==='award'&&x.name==='Батя в форме'));
 assert.ok(f.rewards[0].list.some(x=>x.kind==='master'&&x.name==='16 кг · Бронза'));
 assert.equal(app.stats().n*100,2000);
 await app.sync();assert.equal(f.rewards.length,1);
 await app.record(form('2026-12-21','23:45',[16]));
 assert.equal(app.stats().n*100,2000);
 assert.equal(f.rewards.at(-1).gained,0);
 assert.ok(f.rewards.at(-1).list.some(x=>x.name==='Двойная доза чугуна'));
});
test('v1.7 next goal does not expose a secret or unused weight',async()=>{
 const f=fixture(),app=f.boot();
 await app.sync();const goals=app.goals();
 assert.equal(goals.rank.name,'Посвящённый');
 assert.equal(goals.award[1],'Гирю трогал');
 assert.equal(goals.master,undefined);
});
