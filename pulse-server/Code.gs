// Private Google Apps Script project: copy this file there, never publish secrets.
const TZ='Europe/Moscow',START='2026-11-18',APP_URL='https://nortb14.github.io/kettlebell-mutant/';
const LEVELS=[0,5,10,20,35,50,75,100,125,150,190,230,275,320,366,400,450,520,600,690,780];
const ACHIEVEMENT_DAYS=[1,3,5,7,10,12,15,18,20,21,25,30,35,40,45,50,55,60,70,75,90,100,125,150,183,200,225,250,275,300,325,350,366];
const MASTER=[1,10,25,50,100,130,260,390,520,650,780];
function cfg(){const p=PropertiesService.getScriptProperties(),app=p.getProperty('ONESIGNAL_APP_ID'),key=p.getProperty('ONESIGNAL_REST_API_KEY'),user=p.getProperty('ONESIGNAL_USER_ID');if(!app||!key||!user)throw Error('Missing private script properties');return {p,app,key,user};}
function api(c,path,payload){const r=UrlFetchApp.fetch('https://api.onesignal.com/'+path,{method:payload?'post':'get',headers:{Authorization:'Key '+c.key},contentType:'application/json',...(payload?{payload:JSON.stringify(payload)}:{}),muteHttpExceptions:true});if(r.getResponseCode()<200||r.getResponseCode()>=300)throw Error('OneSignal HTTP '+r.getResponseCode());return JSON.parse(r.getContentText());}
function dateKey(d){return Utilities.formatDate(d,TZ,'yyyy-MM-dd');}
function parseWeights(t){return [...new Set(Array.from(String(t).matchAll(/(?<![\p{L}\p{N}_])IQ(\d+(?:[.,]\d+)?)(?![\p{L}\p{N}_]|[.,]\d)/giu),m=>Number(m[1].replace(',','.'))).filter(x=>x>=1&&x<=100))];}
function snapshot(now){const days=new Set(),weights=new Map(),cal=CalendarApp.getDefaultCalendar();for(const ev of cal.getEvents(new Date(START+'T00:00:00+03:00'),now)){if(ev.isAllDayEvent()||ev.getStartTime()>now)continue;const w=parseWeights(ev.getTitle());if(!w.length)continue;const d=dateKey(ev.getStartTime());days.add(d);for(const k of w){if(!weights.has(k))weights.set(k,new Set());weights.get(k).add(d);}}return {days,weights};}
function chooseMessage(p,s,today){const n=s.days.size,last=[...s.days].sort().pop(),gap=last?Math.round((Date.parse(today)-Date.parse(last))/86400000):0;
 if(p.rank&&LEVELS.includes(n+1))return ['ДНК нестабильна','Один тренировочный день до следующей стадии мутации.'];
 if(p.master){for(const [k,d] of s.weights)if(MASTER.includes(d.size+1))return ['Твой арсенал эволюционирует','Гиря '+k+' кг: ещё один тренировочный день до нового мастерства.'];}
 if(p.achievement&&ACHIEVEMENT_DAYS.includes(n+1))return ['Мутация близка','Ещё один тренировочный день — и новое достижение твоё.'];
 if(p.recovery&&last&&gap===1){let streak=0;for(let i=1;s.days.has(new Date(Date.parse(today)-i*86400000).toISOString().slice(0,10));i++)streak++;if(streak>=3)return ['Режим восстановления','Даже мутантам нужен отдых. Если сегодня день восстановления — это тоже часть пути.'];}
 if(p.humor&&gap>=7)return ['Мутант возвращается','Когда будешь готов, возвращение может открыть «Феникс».'];
 if(p.humor&&gap>=3)return ['Обнаружены признаки человечности','Гиря соскучилась. Возвращайся в своём темпе.'];
 const lines=p.humor?[['Чугун сам себя не поднимет','Если сегодня по плану тренировка — мутант готов.'],['Связь с арсеналом установлена','Пора проверить, как там твоя гиря.'],['ДНК ждёт обновления','Тренировка или восстановление — выбор за тобой.']]:[['Напоминание о тренировке','Сегодня запланирован тренировочный день.']];
 return lines[Number(today.slice(-2))%lines.length];}
// Only celebrate a strict improvement over a previous completed period/run.
// Evaluate completed calendar dates (yesterday or the day before), not a
// workout that might still be running when the daily scheduler fires.
function recordShift(d,delta){return new Date(Date.parse(d+'T00:00:00Z')+delta*86400000).toISOString().slice(0,10);}
function recordMonday(d){return recordShift(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7));}
function recordsOnDate(input,date){
 const ds=[...new Set(input)].filter(d=>d>=START&&d<=date).sort();
 if(ds.at(-1)!==date)return [];
 const records=[];
 const period=(key,label)=>{const grouped=new Map(),current=key(date);for(const d of ds){const k=key(d);grouped.set(k,(grouped.get(k)||0)+1);}
  const prior=Math.max(0,...[...grouped].filter(([k])=>k!==current).map(([,n])=>n)),n=grouped.get(current);
  if(prior>0&&n===prior+1)records.push({label,n});};
 period(d=>d.slice(0,7),'Рекорд месяца');
 period(recordMonday,'Рекорд недели');
 let prevBest=0,run=0,last=null;for(const d of ds){if(last&&recordShift(last,1)===d)run++;else{prevBest=Math.max(prevBest,run);run=1;}last=d;}
 if(prevBest>=2&&run===prevBest+1)records.push({label:'Рекорд серии',n:run});
 return records;
}
function recentRecordMessage(p,s,today,lastSent=''){
 if(p.records!==true)return null;
 for(let back=1;back<=2;back++){const date=recordShift(today,-back);if(date<=lastSent)continue;const records=recordsOnDate(s.days,date);if(records.length)return {date,title:'Новая запись в ДНК',body:records.map(r=>r.label+': '+r.n+' дн.').join(' · ')+'. Новый личный рекорд!'};}
 return null;
}
function tick(){const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;try{const c=cfg(),now=new Date(),today=dateKey(now),clock=Utilities.formatDate(now,TZ,'HH:mm'),day=new Date(today+'T12:00:00Z').getUTCDay();if(c.p.getProperty('LAST_SENT')===today)return;
 const user=api(c,'apps/'+encodeURIComponent(c.app)+'/users/by/onesignal_id/'+encodeURIComponent(c.user));const raw=user.properties?.tags?.km_pulse;if(!raw)return;const p=JSON.parse(raw);if(!Array.isArray(p.days)||!p.days.includes(day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time))return;const mins=x=>Number(x.slice(0,2))*60+Number(x.slice(3));const delay=mins(clock)-mins(p.time);if(delay<0||delay>30)return;
 const s=snapshot(now),pendingKey='PENDING_PUSH_'+today;
 // Keep the exact daily message and idempotency key across uncertain deliveries.
 let pendingRaw=c.p.getProperty(pendingKey),pending=pendingRaw?JSON.parse(pendingRaw):null;
 if(!pending){
  const record=recentRecordMessage(p,s,today,c.p.getProperty('LAST_RECORD_DATE')||'');
  if(!record&&s.days.has(today))return;
  const [title,body]=record?[record.title,record.body]:chooseMessage(p,s,today);
  const id=c.p.getProperty('IDEMPOTENCY_'+today)||Utilities.getUuid();
  pending={id,title,body,recordDate:record?.date||''};c.p.setProperty(pendingKey,JSON.stringify(pending));c.p.setProperty('IDEMPOTENCY_'+today,id);
 }
 // Respect opt-out or a workout registered after preparing a regular reminder.
 if(pending.recordDate?p.records!==true:s.days.has(today))return;
 const result=api(c,'notifications?c=push',{app_id:c.app,include_aliases:{onesignal_id:[c.user]},target_channel:'push',headings:{en:pending.title,ru:pending.title},contents:{en:pending.body,ru:pending.body},url:APP_URL,ttl:1800,idempotency_key:pending.id});
 if(result.id){if(pending.recordDate)c.p.setProperty('LAST_RECORD_DATE',pending.recordDate);c.p.setProperty('LAST_SENT',today);c.p.deleteProperty('IDEMPOTENCY_'+today);c.p.deleteProperty(pendingKey);}

 }finally{lock.releaseLock();}}
function installTrigger(){cfg();for(const t of ScriptApp.getProjectTriggers())if(t.getHandlerFunction()==='tick')ScriptApp.deleteTrigger(t);ScriptApp.newTrigger('tick').timeBased().everyMinutes(5).create();}
function testPush(){const c=cfg();const r=api(c,'notifications?c=push',{app_id:c.app,include_aliases:{onesignal_id:[c.user]},target_channel:'push',headings:{en:'MUTANT PULSE'},contents:{en:'Связь установлена. Чугун на связи!',ru:'Связь установлена. Чугун на связи!'},url:APP_URL,ttl:300,idempotency_key:Utilities.getUuid()});if(!r.id)throw Error('No subscribed device');}

