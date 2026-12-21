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
