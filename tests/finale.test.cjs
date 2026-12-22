'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const seg=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const context=vm.createContext({demo:null,START:'2026-11-18',Intl,Date,rows:[]});
vm.runInContext(seg('const LEVELS=','const WRITE_SCOPE=')+'\n'+seg('function today()','const AWARD_DATA=')+'\n'+seg('const AWARD_DATA=','const MUTANT_ART=')+'\n'+seg('function compactAwardCard(','function showAwardDetail('),context);
const awardRows=(count=400,lateFourth=false)=>{
 const rs=[];let day=0;
 for(let i=0;i<count;i++){
  if(i===30)day+=4;if(i===90)day+=8;
  const d=context.addDays('2026-11-18',day++);
  const kg=i===1?16:i===2?20:(!lateFourth&&i===3)||i===400?24:12;
  rs.push({id:'r'+i,date:d,kg});
  if(i===10)rs.push({id:'second',date:d,kg:12});
 }
 return rs;
};
test('final three awards have the agreed identity, thresholds and distinct rarity',()=>{
 const a=context.awards(context.statsAt([], '2026-11-18'));
 assert.equal(a.length,51);
 assert.deepEqual(Array.from(a.slice(-3),x=>[x[1],x[3],x[0].group]),[['Биктор Влуд',366,4],['Гирьевой мутант',400,5],['Ты сделал это.',50,6]]);
 const x=context.compactAwardCard(a[50]);
 assert.match(x,/Секретное достижение/);assert.doesNotMatch(x,/Ты сделал это|50 предыдущих|Достигнуто|Открыть послание|bar\b/);
});
test('completion date is the first historical day with all prerequisites, not the current date',()=>{
 const rs=awardRows(),last=rs.at(-1).date;
 const before=context.statsAt(rs,context.addDays(last,-1)),after=context.statsAt(rs,last);
 assert.equal(context.awards(before)[50][2],49);
 assert.equal(context.awards(after)[50][2],50);
 const c=context.finaleCompletion(after);assert.equal(c.date,last);assert.equal(c.days,context.days('2026-11-18',last)+1);
 const later=context.finaleCompletion(context.statsAt(rs,context.addDays(last,100)));
 assert.equal(later.date,c.date);assert.equal(later.days,c.days);
 assert.match(context.finaleMarkup(c),/Ты сделал это\./);
 assert.match(context.finaleMarkup(c),/Гордись собой/);
 assert.doesNotMatch(context.finaleMarkup(c),/XP|iq-progress/);
});
test('400 days without all other achievements is not the secret; late fourth weight fixes the date',()=>{
 const rs=awardRows(401,true),last=rs.at(-1).date;
 const before=context.statsAt(rs,context.addDays(last,-1)),after=context.statsAt(rs,last);
 assert.equal(context.awards(before)[49][2],400);assert.equal(context.finaleCompletion(before),null);
 assert.equal(context.finaleCompletion(after).date,last);
});
test('finale is its own dialog with separate animation and demo duration',()=>{
 assert.match(source,/className='km-finale-dialog'/);
 assert.match(source,/if\(finale\)\{list=list\.filter/);
 assert.match(source,/completion:\{date:addDays\(START,526\),days:527\}/);
 const css=fs.readFileSync(path.join(__dirname,'..','style.css'),'utf8');
 assert.match(css,/@keyframes km-finale-draw/);assert.match(css,/prefers-reduced-motion:reduce/);
});
