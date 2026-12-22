'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const seg=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
function fixture(){
 const opened=[],closed=[],finales=[];
 const document={body:{append(){}},createElement(){
  const nodes={'.km-reward-content':{innerHTML:'',insertAdjacentHTML(_,html){this.innerHTML+=html;}},'[data-reward-next]':{},'[data-reward-skip]':{}};
  const d={dataset:{},nodes,querySelector:k=>nodes[k],addEventListener(k,fn){this[k]=fn},showModal(){opened.push(this)},close(){closed.push(this);this.closeHandler?.()},remove(){this.removed=true}};
  d.addEventListener=(k,fn)=>{if(k==='close')d.closeHandler=fn;};return d;
 }};
 const ctx=vm.createContext({document,demo:null,FINALE_ID:51,emblemSerial:0,MASTER_COLORS:['#0','#1','#2','#3','#4','#5','#6','#7','#8','#9','#10','#11'],PC:['#91ce5c','#60a5fa','#b388ff','#ffb84d','#ff657d'],RARITIES:[['','Обычная','#9ca3af'],['','Редкая','#60a5fa'],['','Эпическая','#b388ff'],['','Легендарная','#ffb84d'],['','Мифическая','#ff657d'],['','Абсолютная','#91ce5c'],['','Секретная','#b9cce9']],esc:x=>String(x),mutantEmblem:()=>'<path/>',rankEmblem:()=>'<svg/>',prestigeEmblem:()=>'<svg/>',arsenalGlyph:()=>'<svg/>',showFinale:c=>{finales.push(c);return {finale:true}},stats:()=>({}),finaleCompletion:()=>({days:500})});
 vm.runInContext(seg('const REWARD_TIERS=','function loadGIS()'),ctx);
 return {ctx,opened,closed,finales};
}
const award=(id,group,name='Тест')=>({kind:'award',name,award:[{id,group,flavor:'Текст'},name,1,1,'']});
test('awards and ranks escalate in six distinct tiers; special motifs only for final milestones',()=>{
 const {ctx}=fixture(),tiers=['common','rare','epic','legendary','mythic','absolute'];
 for(let i=0;i<6;i++)assert.equal(ctx.rewardTier(award(i+1,i)),tiers[i]);
 for(const [i,t] of [[1,'common'],[4,'rare'],[7,'epic'],[11,'legendary'],[14,'mythic'],[15,'absolute']])assert.equal(ctx.rewardTier({kind:'rank',rank:i}),t);
 assert.equal(ctx.rewardSpecial(award(49,4)),'blood');assert.equal(ctx.rewardSpecial(award(50,5)),'mutant');
 assert.equal(ctx.rewardSpecial({kind:'rank',rank:14}),'blood');assert.equal(ctx.rewardSpecial({kind:'rank',rank:15}),'mutant');
 assert.equal(ctx.rewardSpecial({kind:'rank',prestige:5}),'');
 assert.match(ctx.rewardScene(award(49,4,'Биктор Влуд'),1,0,1),/km-reward-blood/);
 assert.match(ctx.rewardScene(award(50,5,'Гирьевой мутант'),0,0,1),/km-super-mutant/);
 assert.doesNotMatch(ctx.rewardScene(award(1,0),0,0,1),/km-reward-blood|km-super-mutant/);
});
test('a multi-reward event has one dialog and one XP count, then the secret finale',()=>{
 const {ctx,opened,finales}=fixture(),list=[{kind:'rank',rank:1,name:'Ранг'},award(1,0),{...award(51,6),completion:{days:527}}];
 const d=ctx.showUnlocks(list,1),next=d.nodes['[data-reward-next]'],content=d.nodes['.km-reward-content'];
 assert.equal(opened.length,1);assert.match(content.innerHTML,/\+100 XP/);assert.match(content.innerHTML,/Награда 1 из 2/);
 next.onclick();assert.equal(opened.length,1);assert.doesNotMatch(content.innerHTML,/\+100 XP/);assert.match(content.innerHTML,/Награда 2 из 2/);assert.equal(next.textContent,'К финальному посланию');
 next.onclick();assert.equal(finales.length,1);assert.equal(finales[0].days,527);
});
test('absolute rank retains its mutant emblem; reduced motion and special ceremonies are defined',()=>{
 assert.match(source,/i===LEVELS.length-1\?MUTANT_ART\[49\]/);
 const css=fs.readFileSync(path.join(__dirname,'..','style.css'),'utf8');
 for(const s of ['km-reward-wave','km-reward-rays','km-blood-drop','km-mutant-reveal'])assert.ok(css.includes('@keyframes '+s));
 assert.match(css,/prefers-reduced-motion:reduce/);
});

test('simultaneous ultimate rank and achievement play one ceremony without losing the award label',()=>{
 const {ctx,opened}=fixture(),a=award(50,5,'Гирьевой мутант'),r={kind:'rank',rank:15,name:'Гирьевой мутант'};
 const combined=ctx.combineSpecialRewards([r,a]);assert.equal(combined.length,1);assert.equal(combined[0].pairedAward[0].id,50);
 const d=ctx.showUnlocks([r,a],1);assert.equal(opened.length,1);assert.match(d.nodes['.km-reward-content'].innerHTML,/Ранг и достижение получены/);
});

test('absolute scene includes cinematic portrait, fallback, fracture and shock; asset cached for offline',()=>{
 const {ctx}=fixture(),html=ctx.rewardScene(award(50,5,'Гирьевой мутант'),0,0,1);
 for(const s of ['km-ultimate-portrait','km-mutant-fallback','km-ultimate-door','km-ultimate-reactor','km-ultimate-shock','km-ultimate-debris'])assert.ok(html.includes(s));
 assert.doesNotMatch(ctx.rewardScene(award(49,4,'Биктор Влуд'),0,0,1),/km-ultimate-portrait/);
 const css=fs.readFileSync(path.join(__dirname,'..','style.css'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
 assert.match(css,/url\("ultimate-mutant-v185.png"\)/);
 assert.match(sw,/'ultimate-mutant-v185.png'/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.km-ultimate-door[^}]+display:none!important/);
});

test('mythic rank and award share a unique crimson cinematic, not the absolute art',()=>{
 const {ctx}=fixture(),a=award(49,4,'Биктор Влуд'),r={kind:'rank',rank:14,name:'Биктор Влуд'};
 for(const reward of [a,r]){
  const html=ctx.rewardScene(reward,0,0,1);
  for(const s of ['km-blood-portrait','km-blood-fallback','km-blood-veil','km-blood-core','km-blood-ripple','km-blood-crimson'])assert.ok(html.includes(s));
  assert.doesNotMatch(html,/km-ultimate-portrait/);
 }
 assert.doesNotMatch(ctx.rewardScene(award(50,5,'Гирьевой мутант'),0,0,1),/km-blood-portrait/);
 assert.equal(ctx.combineSpecialRewards([r,a]).length,1);
 const css=fs.readFileSync(path.join(__dirname,'..','style.css'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
 assert.match(css,/url\("mythic-biktor-v186.png"\)/);assert.match(sw,/'mythic-biktor-v186.png'/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.km-blood-veil[^}]+display:none!important/);
});

test('all legendary achievements and ranks get the cinematic forge while lower rarities remain unchanged',()=>{
 const {ctx}=fixture();
 for(let id=42;id<=48;id++){
  const html=ctx.rewardScene(award(id,3,'Легенда'),0,0,1);
  for(const s of ['reward-forged','km-forge-backdrop','km-forge-emblem','km-forge-chain','km-forge-strike','km-forge-wave','km-forge-sparks'])assert.ok(html.includes(s));
 }
 for(let rank=10;rank<=13;rank++)assert.match(ctx.rewardScene({kind:'rank',rank,name:'Легенда'},0,0,1),/km-forge-stage/);
 assert.match(ctx.rewardScene({kind:'rank',prestige:5,name:'Престиж V'},0,0,1),/km-forge-crimson/);
 assert.doesNotMatch(ctx.rewardScene(award(31,2),0,0,1),/km-forge-stage/);
 assert.doesNotMatch(ctx.rewardScene({kind:'master',i:6,k:16,name:'Мастерство'},0,0,1),/km-forge-stage/);
 const d=ctx.showUnlocks([award(42,3)],0);assert.equal(d.dataset.ceremony,'forge');
});
test('Biktor has a distinct fracturing crimson seal, and the absolute scene remains separate',()=>{
 const {ctx}=fixture(),blood=ctx.rewardScene(award(49,4,'Биктор Влуд'),0,0,1),ultimate=ctx.rewardScene(award(50,5,'Гирьевой мутант'),0,0,1);
 assert.match(blood,/km-blood-seal/);assert.match(blood,/km-blood-shards/);assert.doesNotMatch(blood,/km-forge-stage/);
 assert.doesNotMatch(ultimate,/km-blood-seal|km-forge-stage/);
 const css=fs.readFileSync(path.join(__dirname,'..','style.css'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
 assert.match(css,/legendary-forge-v187.png/);assert.match(sw,/'legendary-forge-v187.png'/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.km-forge-chain[^}]+display:none!important/);
 assert.match(source,/i===15\?'Абсолютный'/);
});

test('all common, rare and epic achievements and ranks get distinct short ceremonies with their own emblem',()=>{
 const {ctx}=fixture(),cases=[
  [0,1,16,0,3,'common','km-assembly-jaw','km-assembly-sweep'],
  [1,17,30,4,6,'rare','km-ion-orbit','km-ion-wave'],
  [2,31,41,7,9,'epic','km-portal-shutter','km-portal-wave']
 ];
 for(const [group,first,last,rfirst,rlast,tier,feature,second] of cases){
  const rewards=[];
  for(let id=first;id<=last;id++)rewards.push(award(id,group,'Тест'));
  for(let rank=rfirst;rank<=rlast;rank++)rewards.push({kind:'rank',rank,name:'Ранг'});
  for(const reward of rewards){
   const html=ctx.rewardScene(reward,0,0,1);
   assert.ok(html.includes('km-tier-'+tier));assert.ok(html.includes(feature));assert.ok(html.includes(second));assert.match(html,/km-tier-emblem/);
   assert.doesNotMatch(html,/km-forge-stage|km-blood-portrait|km-ultimate-portrait/);
  }
 }
 for(const r of [award(42,3),award(49,4),award(50,5),{kind:'master',i:0,k:12,name:'Мастерство'}])assert.doesNotMatch(ctx.rewardScene(r,0,0,1),/km-tier-stage/);
});
test('mixed reward queue resets the ceremony on each item and keeps one XP gain',()=>{
 const {ctx}=fixture(),d=ctx.showUnlocks([award(1,0),award(17,1),award(31,2),award(42,3)],1);
 const next=d.nodes['[data-reward-next]'],content=d.nodes['.km-reward-content'];
 assert.equal(d.dataset.ceremony,'common');assert.match(content.innerHTML,/\+100 XP/);
 next.onclick();assert.equal(d.dataset.ceremony,'rare');assert.doesNotMatch(content.innerHTML,/\+100 XP/);
 next.onclick();assert.equal(d.dataset.ceremony,'epic');
 next.onclick();assert.equal(d.dataset.ceremony,'forge');assert.match(content.innerHTML,/km-forge-stage/);
});
test('lower animations support reduced motion and do not load additional visual assets',()=>{
 const css=fs.readFileSync(path.join(__dirname,'..','style.css'),'utf8');
 for(const k of ['km-assembly-emblem','km-ion-emblem','km-portal-emblem'])assert.ok(css.includes('@keyframes '+k));
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.km-assembly-jaw[^}]+display:none!important/);
 assert.doesNotMatch(css.slice(css.indexOf('/* Short, distinct reward ceremonies')),/url\(/);
});
