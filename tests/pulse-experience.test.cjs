'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','pulse-server','Code.gs'),'utf8');
const ctx=vm.createContext({});
vm.runInContext(source,ctx);
const choose=(p,days,weights=[])=>ctx.chooseMessage(p,{days:new Set(days),weights:new Map(weights)},'2026-12-21');
test('message variants preserve category, weight and anti-repeat behavior',()=>{
 const sets=['2026-12-01','2026-12-02','2026-12-03','2026-12-04'];
 assert.equal(choose({rank:true},sets)[2],'rank');
 assert.match(choose({master:true},[],[[16,new Set()]])[1],/16 кг/);
 assert.equal(choose({achievement:true},[])[2],'achievement');
 assert.equal(choose({recovery:true},['2026-12-18','2026-12-19','2026-12-20'])[2],'recovery');
 assert.equal(choose({recovery:false},['2026-12-18','2026-12-19','2026-12-20'])[2],'normal');
 const [title]=ctx.pickMessage('humor',()=> '');
 for(let i=0;i<30;i++)assert.notEqual(ctx.pickMessage('humor',()=>title)[0],title);
});

test('record notification requires a strict improvement, not a tie or every extra day',()=>{
 const rows=['2026-11-18','2026-11-19','2026-12-01','2026-12-02','2026-12-03','2026-12-04'];
 const records=date=>JSON.parse(JSON.stringify(ctx.recordsOnDate(rows,date)));
 assert.deepEqual(records('2026-12-02'),[]);
 assert.ok(records('2026-12-03').some(r=>r.label==='Рекорд месяца'&&r.n===3));
 assert.deepEqual(records('2026-12-04'),[]);
});
test('record pushes are opt-in, recent, deduplicated and never count today',()=>{
 const days=new Set(['2026-11-18','2026-11-19','2026-12-01','2026-12-02','2026-12-03']);
 const s={days,weights:new Map()};
 assert.equal(ctx.recentRecordMessage({records:false},s,'2026-12-04',''),null);
 assert.equal(ctx.recentRecordMessage({records:true},s,'2026-12-03',''),null);
 const message=ctx.recentRecordMessage({records:true},s,'2026-12-04','');
 assert.equal(message.date,'2026-12-03');
 assert.equal(ctx.recentRecordMessage({records:true},s,'2026-12-04','2026-12-03'),null);
 assert.equal(ctx.recentRecordMessage({records:true},s,'2026-12-06',''),null);
});
test('first period and first streak are not spammed as records',()=>{
 assert.equal(ctx.recordsOnDate(['2026-11-18','2026-11-19','2026-11-20'],'2026-11-20').length,0);
});
test('daytime reports real progress, prioritizes records; evening is separate',()=>{
 const today='2026-12-04',s={days:new Set(['2026-11-18','2026-11-19','2026-12-01','2026-12-02','2026-12-03']),weights:new Map()};
 assert.equal(ctx.daytimeMessage(s,today).category,'records');
 assert.notEqual(ctx.daytimeMessage(s,today,()=> '', '2026-12-03').category,'records');
 assert.equal(ctx.eveningMessage(s,today).category,'recovery');
 s.days.add(today);assert.equal(ctx.eveningMessage(s,today),null);
 assert.equal(ctx.slotAt('13:00'),'day');assert.equal(ctx.slotAt('22:45'),'evening');assert.equal(ctx.slotAt('18:00'),null);
});
test('two slots have independent ids, exact retry, opt-out and workout suppression',()=>{
 let clock='13:00',raw=JSON.stringify({enabled:true}),seq=0,fail=true;
 const now=new Date('2026-12-04T13:00:00+03:00'),sent=[],props=new Map();
 const rows=new Set(['2026-11-18','2026-11-19','2026-12-01','2026-12-02','2026-12-03']);
 class Clock extends Date{constructor(...a){super(...(a.length?a:[now.getTime()]));}}
 const c=vm.createContext({Date:Clock,LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},Utilities:{formatDate:(d,tz,format)=>format==='HH:mm'?clock:'2026-12-04',getUuid:()=> 'stable-'+(++seq)}});
 vm.runInContext(source,c);
 c.cfg=()=>({p:{getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)},app:'app',user:'user'});
 c.snapshot=()=>({days:rows,weights:new Map()});
 c.api=(config,path,payload)=>{if(!payload)return {properties:{tags:{km_pulse:raw}}};sent.push(payload);if(fail){fail=false;throw Error('simulated');}return {id:'sent'};};
 assert.throws(()=>c.tick(),/simulated/);c.tick();c.tick();assert.equal(sent.length,2);assert.deepEqual(sent[0],sent[1]);
 assert.equal(props.get('LAST_RECORD_DATE'),'2026-12-03');
 clock='22:45';c.tick();c.tick();assert.equal(sent.length,3);assert.notEqual(sent[1].idempotency_key,sent[2].idempotency_key);
 props.clear();sent.length=0;rows.add('2026-12-04');c.tick();assert.equal(sent.length,0);
 clock='13:00';raw=null;c.tick();assert.equal(sent.length,0);
 raw=JSON.stringify({enabled:false});c.tick();assert.equal(sent.length,0);
 raw=JSON.stringify({enabled:true});c.tick();assert.equal(sent.length,1);
 props.clear();sent.length=0;props.set('LAST_SENT','2026-12-04');c.tick();assert.equal(sent.length,0);
});
test('frontend has only push opt-in/out, with automatic fixed settings',()=>{
 const ui=fs.readFileSync(require('node:path').join(__dirname,'..','pulse.js'),'utf8');
 assert.match(ui,/id="pulse-enable"/);assert.doesNotMatch(ui,/id="pulse-settings"|name="humor"|id="pulse-save"/);
 assert.match(ui,/13:00 МСК/);assert.match(ui,/22:45 МСК/);assert.match(ui,/removeTag\('km_pulse'\)/);
});
