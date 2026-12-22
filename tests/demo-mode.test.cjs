'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const segment=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
function fixture(){
 const site={main:'',theme:'mutant',saved:[],dialogs:[],bars:[]},listeners={};
 const document={visibilityState:'visible',body:{classList:{add(){},remove(){}},append(el){site.bars.push(el);}},
 querySelector(sel){if(sel==='#km-demo-bar')return site.bars.find(b=>b.id==='km-demo-bar'&&!b.removed)||null;if(sel==='dialog[data-demo-dialog]')return site.dialogs.find(b=>!b.removed)||null;if(sel.includes('.km-demo-modal-controls'))return null;return null;},
 createElement(){return {innerHTML:'',setAttribute(){},remove(){this.removed=true;}};},addEventListener(type,fn){(listeners[type]??=[]).push(fn);}};
 const ctx=vm.createContext({demo:null,START:'2026-11-18',Intl,Date,document,window:{scrollTo(){},MutantPulse:{isBusy:()=>false}},busy:false,foregroundRunning:false,rows:[{date:'2026-12-01',kg:12,id:'real'}],month:'2026-12',tab:'pulse',activityOffset:2,theme:'mutant',expandedMaster:new Set(['12']),notify(){},setSyncUI(){},clearTimeout(){},setTimeout:()=>17,applyTheme(id){ctx.theme=id;},render(){site.main=ctx.tab;},showUnlocks(list,gained){const b={dataset:{}};const d={dataset:{},querySelector:()=>b,append(){},addEventListener(){},close(){},remove(){this.removed=true;},list,gained};site.dialogs.push(d);return d;}});
 vm.runInContext(segment('const LEVELS=','const WRITE_SCOPE=')+'\n'+segment('function today()','const AWARD_DATA=')+'\n'+segment('const AWARD_DATA=','const MUTANT_ART=')+'\n'+source.slice(source.indexOf('/* Presentation mode')),ctx);
 return {ctx,site,listeners};
}
test('demo uses synthetic data; exit restores the original history, theme and view',()=>{
 const {ctx}=fixture();const real=JSON.stringify(ctx.rows);
 ctx.startDemo();assert.ok(ctx.demo);assert.equal(ctx.tab,'home');assert.ok(ctx.stats().n>100);assert.equal(JSON.stringify(ctx.rows),real);
 ctx.demoGo(8);assert.equal(ctx.theme,'mutant-light');
 ctx.stopDemo();assert.equal(ctx.demo,null);assert.equal(ctx.tab,'pulse');assert.equal(ctx.month,'2026-12');assert.equal(ctx.activityOffset,2);assert.equal(ctx.theme,'mutant');assert.equal(JSON.stringify(ctx.rows),real);
});
test('demo has all tabs, actual award previews for all 51 cards and independent reward sequences',()=>{
 const {ctx,site}=fixture();ctx.startDemo();ctx.demoGo(2);assert.equal(site.dialogs.length,0);assert.match(ctx.demoWorkoutResult(ctx.stats()),/\+100 XP/);
 ctx.demoGo(3);assert.equal(ctx.tab,'awards');
 for(let i=1;i<=51;i++){ctx.demoOpenAward(i);const item=site.dialogs.at(-1).list[0];assert.equal(item.award[0].id,i);assert.equal(item.award[2],item.award[3]);ctx.demoClosePreview();}
 ctx.demoGo(4);assert.equal(ctx.tab,'arsenal');ctx.demoGo(5);assert.equal(ctx.tab,'profile');ctx.demoGo(6);assert.equal(ctx.tab,'analytics');ctx.demoGo(15);assert.equal(ctx.demo,null);
});
test('demo activation is blocked during an active write/sync and never persists demo progress',()=>{
 const {ctx}=fixture();ctx.busy=true;ctx.startDemo();assert.equal(ctx.demo,null);
 ctx.busy=false;ctx.startDemo();assert.ok(ctx.demo);
 assert.match(source,/async function recordWorkout\(f\)\{\s*if\(demo\|\|busy\)return/);
 assert.match(source,/async function sync\([^)]*\)\{if\(demo\|\|busy\)return/);
 assert.match(source,/save=\(k,v\)=>\{if\(!demo\)localStorage\.setItem/);
 assert.match(source,/function safeToReload\(\)\{return !demo/);
 ctx.stopDemo();
});

test('demo workout updates synthetic history by exactly one day, even when replayed or using multiple weights',()=>{
 const {ctx,site}=fixture();ctx.startDemo();const before=ctx.stats(),real=JSON.stringify(ctx.rows);
 ctx.demoGo(1);assert.equal(ctx.stats().n,before.n);ctx.demo.workoutWeights=[16,24];ctx.demoGo(2);
 const after=ctx.stats();assert.equal(after.n,before.n+1);assert.equal(after.sessions,before.sessions+1);assert.equal(site.dialogs.length,0);
 assert.equal(after.rs.filter(r=>r.id==='demo-workout').length,2);assert.match(ctx.demoWorkoutResult(after),/\+100 XP/);
 ctx.demoGo(2);assert.equal(ctx.stats().n,after.n);ctx.demoGo(0);assert.equal(ctx.stats().n,before.n);
 ctx.demoGo(2);assert.equal(ctx.stats().n,after.n);ctx.stopDemo();assert.equal(JSON.stringify(ctx.rows),real);
});

test('automatic demo visits all pages first and then exactly six non-repeating animation examples',()=>{
 const {ctx,site}=fixture();ctx.startDemo();
 const views=['home','record','home','awards','arsenal','profile','analytics','appearance','appearance'];
 for(let i=0;i<views.length;i++){
  ctx.demoGo(i);assert.equal(ctx.tab,views[i]);assert.equal(site.dialogs.length,0);
 }
 assert.equal(ctx.theme,'mutant-light');
 const order=[];
 for(let i=9;i<15;i++){
  ctx.demoGo(i);const d=site.dialogs.at(-1);assert.equal(d.list.length,1);assert.equal(d.gained,0);
  const r=d.list[0];order.push(r.kind==='master'?'master:'+r.k+':'+r.i:r.kind==='rank'?'rank:'+r.rank:'award:'+r.award[0].id);
  assert.match(ctx.demoControls(),new RegExp('ПРИМЕРЫ АНИМАЦИЙ · '+(i-8)+' / 6'));
 }
 assert.deepEqual(order,['master:12:0','rank:4','award:42','award:49','award:50','award:51']);
 assert.equal(site.dialogs.length,6);
 assert.equal(site.dialogs.at(-1).list[0].completion.days,527);
 ctx.demoGo(15);assert.equal(ctx.demo,null);
});
