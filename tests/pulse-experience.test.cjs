'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','pulse-server','Code.gs'),'utf8');
const ctx=vm.createContext({});
vm.runInContext(source,ctx);
const choose=(p,days,weights=[])=>ctx.chooseMessage(p,{days:new Set(days),weights:new Map(weights)},'2026-12-21');
test('PULSE distinguishes rank, mastery, achievement and recovery',()=>{
 assert.match(choose({rank:true},['2026-12-01','2026-12-02','2026-12-03','2026-12-04'])[0],/ДНК/);
 assert.match(choose({master:true},[],[[16,new Set()]])[1],/16 кг/);
 assert.equal(choose({achievement:true},[])[0],'Мутация близка');
 assert.equal(choose({recovery:true},['2026-12-18','2026-12-19','2026-12-20'])[0],'Режим восстановления');
 assert.equal(choose({recovery:false},['2026-12-18','2026-12-19','2026-12-20'])[0],'Напоминание о тренировке');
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
test('scheduler keeps existing one-message daily limit and workout reminder suppression',()=>{
 const now=new Date('2026-12-04T22:45:00+03:00'),sent=[],props=new Map();
 const p={days:[0,1,2,3,4,5,6],time:'22:45',records:true};
 const rows=new Set(['2026-11-18','2026-11-19','2026-12-01','2026-12-02','2026-12-03','2026-12-04']);
 class Clock extends Date{constructor(...a){super(...(a.length?a:[now.getTime()]));}}
 const c=vm.createContext({Date:Clock,LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},Utilities:{formatDate:(d,tz,format)=>format==='HH:mm'?'22:45':'2026-12-04',getUuid:()=> 'stable-id'}});
 vm.runInContext(source,c);
 c.cfg=()=>({p:{getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)},app:'app',user:'user'});
 c.snapshot=()=>({days:rows,weights:new Map()});
 c.api=(config,path,payload)=>{if(!payload)return {properties:{tags:{km_pulse:JSON.stringify(p)}}};sent.push(payload);return {id:'sent'};};
 c.tick();c.tick();assert.equal(sent.length,1);assert.equal(sent[0].headings.ru,'Новая запись в ДНК');assert.equal(props.get('LAST_RECORD_DATE'),'2026-12-03');
 props.clear();sent.length=0;p.records=false;c.tick();assert.equal(sent.length,0);
});
