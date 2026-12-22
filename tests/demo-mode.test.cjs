'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const segment=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
function fixture(){
 const site={main:'',theme:'mutant',saved:[],dialogs:[],bars:[]},listeners={};
 function attach(parent,child){if(child.parentNode?.children){const old=child.parentNode.children;const i=old.indexOf(child);if(i>=0)old.splice(i,1);}child.parentNode=parent;parent.children.push(child);}
 function el(tag='div'){return {tagName:tag.toUpperCase(),innerHTML:'',children:[],dataset:{},parentNode:null,hidden:false,append(...items){for(const item of items)attach(this,item);},setAttribute(){},remove(){if(this.parentNode?.children){const old=this.parentNode.children,i=old.indexOf(this);if(i>=0)old.splice(i,1);}this.parentNode=null;this.removed=true;}};}
 const body=el('body');body.classList={add(){},remove(){}};
 const append=body.append;body.append=function(...items){append.apply(this,items);for(const item of items)if(item.id==='km-demo-bar'&&!site.bars.includes(item))site.bars.push(item);};
 const document={visibilityState:'visible',body,
 querySelector(sel){if(sel==='#km-demo-bar')return site.bars.find(b=>!b.removed)||null;if(sel==='dialog[data-demo-dialog]')return site.dialogs.find(b=>!b.removed)||null;return null;},
 createElement:el,addEventListener(type,fn){(listeners[type]??=[]).push(fn);}};
 const ctx=vm.createContext({demo:null,START:'2026-11-18',Intl,Date,document,window:{scrollTo(){},MutantPulse:{isBusy:()=>false}},busy:false,foregroundRunning:false,rows:[{date:'2026-12-01',kg:12,id:'real'}],month:'2026-12',tab:'pulse',activityOffset:2,theme:'mutant',expandedMaster:new Set(['12']),notify(){},setSyncUI(){},clearTimeout(){},setTimeout:()=>17,applyTheme(id){ctx.theme=id;},render(){site.main=ctx.tab;},showUnlocks(list,gained){const d=el('dialog'),content=el(),b=el('button'),skip=el('button');d.append(content,b,skip);d.querySelector=()=>b;d.events={};d.addEventListener=(name,fn)=>{d.events[name]=fn;};d.close=()=>{d.events.close?.();};d.list=list;d.gained=gained;site.dialogs.push(d);return d;}});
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

test('the exact same navigation dock moves into every animation and back, with old dialog buttons hidden',()=>{
 const {ctx,site}=fixture();ctx.startDemo();const dock=site.bars[0],body=ctx.document.body;
 assert.equal(dock.parentNode,body);
 for(let i=9;i<15;i++){
  ctx.demoGo(i);const d=site.dialogs.at(-1);
  assert.equal(dock.parentNode,d);assert.equal(site.bars.length,1);
  assert.ok(d.children.filter(x=>x.tagName==='BUTTON').every(x=>x.hidden));
  assert.equal(d.children.filter(x=>x.className==='km-demo-stage-scroll').length,1);
  assert.equal(d.children.filter(x=>x===dock).length,1);
  assert.match(dock.innerHTML,/data-demo-action="prev"/);
  assert.match(dock.innerHTML,/data-demo-action="next"/);
 }
 ctx.demoGo(3);assert.equal(dock.parentNode,body);
 ctx.demoOpenAward(49);assert.equal(dock.parentNode,site.dialogs.at(-1));assert.match(dock.innerHTML,/data-demo-action="closepreview"/);
 ctx.demoClosePreview();assert.equal(dock.parentNode,body);assert.equal(site.bars.length,1);
 ctx.stopDemo();assert.equal(dock.removed,true);assert.equal(ctx.demo,null);
});
test('demo animation modal fills the viewport and its content, not the dock, scrolls',()=>{
 const css=fs.readFileSync(path.join(__dirname,'..','style.css'),'utf8');
 assert.match(css,/dialog\[data-demo-dialog\]\[open\]\{[^}]*height:100dvh[^}]*overflow:hidden/);
 assert.match(css,/dialog\[data-demo-dialog\] \.km-demo-stage-scroll\{[^}]*overflow-y:auto/);
 assert.match(css,/dialog\[data-demo-dialog\]>#km-demo-bar\{[^}]*flex:0 0 auto/);
});
