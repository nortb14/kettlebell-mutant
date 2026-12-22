// Private Google Apps Script project: copy this file there, never publish secrets.
const TZ='Europe/Moscow',START='2026-11-18',APP_URL='https://nortb14.github.io/kettlebell-mutant/';
const LEVELS=[0,5,10,20,35,50,75,100,125,150,190,230,275,320,366,400,450,520,600,690,780];
const ACHIEVEMENT_DAYS=[1,3,5,7,10,12,15,18,20,21,25,30,35,40,45,50,55,60,70,75,90,100,125,150,183,200,225,250,275,300,325,350,366,400];
const MASTER=[1,10,25,50,100,130,260,390,520,650,780];
const SLOTS={day:'13:00',evening:'22:45'};
const MESSAGES = {
  "progress":[["Прогресс мутации","{target}: осталось {remaining} трен. дн. Продолжаем."],["ДНК на связи","{target} — осталось {remaining} трен. дн. Давай, давай!"],["Следующий рубеж","{target}: до цели {remaining} трен. дн."],["Мутация продолжается","{target} — ещё {remaining} трен. дн. Ты на пути."],["Чугунная цель","{target}: {remaining} трен. дн. до следующей ступени."],["Протокол прогресса","{target}: осталось {remaining} трен. дн. В своём темпе."],["Дальше — больше","{target}: ещё {remaining} трен. дн."],["Эволюция идёт","{target}: осталось {remaining} трен. дн. Держим курс."],["Следующая ступень","{target} — осталось {remaining} трен. дн. Не теряй темп."],["Мутация набирает ход","{target}: до следующей отметки {remaining} трен. дн."]],
  "rank": [
    [
      "ДНК нестабильна",
      "Ещё один тренировочный день до следующей стадии мутации."
    ],
    [
      "Эволюция на подходе",
      "До нового ранга осталась одна тренировка."
    ],
    [
      "Протокол повышения",
      "Следующая ступень ранга всего в одном тренировочном дне."
    ],
    [
      "Мутация почти завершена",
      "Новый ранг уже на горизонте. Остался один день тренировок."
    ],
    [
      "Сигнал из будущего",
      "До следующей стадии эволюции — один тренировочный день."
    ],
    [
      "Граница возможностей",
      "Ещё одна тренировка отделяет тебя от нового ранга."
    ],
    [
      "Апгрейд ДНК",
      "Следующая тренировка приблизит мутацию к новой стадии."
    ],
    [
      "Ранг готов к обновлению",
      "Один тренировочный день — и новый ранг твой."
    ],
    [
      "Эволюционный скачок",
      "До следующего ранга осталось совсем немного: один день."
    ],
    [
      "Следующая форма обнаружена",
      "Ещё один тренировочный день откроет новую стадию."
    ]
  ],
  "master": [
    [
      "Арсенал эволюционирует",
      "Гиря {kg} кг: один тренировочный день до нового мастерства."
    ],
    [
      "Чугун изучен почти полностью",
      "Для следующего уровня гири {kg} кг осталась одна тренировка."
    ],
    [
      "Оружие мутации",
      "Гиря {kg} кг в одном тренировочном дне от нового мастерства."
    ],
    [
      "Металл помнит",
      "Ещё один тренировочный день с {kg} кг — новый уровень мастерства."
    ],
    [
      "Синхронизация с чугуном",
      "Следующая ступень мастерства гири {kg} кг уже близко."
    ],
    [
      "Уровень арсенала на подходе",
      "Один тренировочный день с гирей {kg} кг до повышения."
    ],
    [
      "Чугунный опыт накоплен",
      "Гире {kg} кг не хватает одного тренировочного дня до нового уровня."
    ],
    [
      "Мастерство почти открыто",
      "Ещё один день работы с гирей {kg} кг — и новый уровень твой."
    ],
    [
      "Арсенал ждёт апгрейда",
      "С гирей {kg} кг остался один тренировочный день до следующей ступени."
    ],
    [
      "Эволюция оружия",
      "Мастерство гири {kg} кг вырастет после ещё одного тренировочного дня."
    ]
  ],
  "achievement": [
    [
      "Мутация близка",
      "Ещё один тренировочный день — и новое достижение твоё."
    ],
    [
      "Ачивка на горизонте",
      "Один день отделяет тебя от очередного достижения."
    ],
    [
      "Новый трофей обнаружен",
      "До достижения остался один тренировочный день."
    ],
    [
      "Коллекция пополняется",
      "Ещё один день тренировок — и новая ачивка в коллекции."
    ],
    [
      "Сигнал о достижении",
      "Система фиксирует приближение нового трофея."
    ],
    [
      "Порог мутации",
      "Новый трофей ждёт ещё одного тренировочного дня."
    ],
    [
      "Трофей почти разблокирован",
      "Осталась одна тренировка до нового достижения."
    ],
    [
      "Чугунная коллекция",
      "Следующий тренировочный день может пополнить список достижений."
    ],
    [
      "Протокол награды",
      "До очередной ачивки всего один тренировочный день."
    ],
    [
      "Мутация приносит плоды",
      "Один тренировочный день — и ещё одна отметка в истории."
    ]
  ],
  "recovery": [
    [
      "Режим восстановления",
      "Даже мутантам нужен отдых. Восстановление — часть пути."
    ],
    [
      "Ремонт ДНК",
      "Если сегодня отдых по плану, дай организму восстановиться."
    ],
    [
      "Техническое обслуживание",
      "Серия уже впечатляет. Не забывай про восстановление."
    ],
    [
      "Пауза не отменяет прогресс",
      "Отдых тоже помогает двигаться к цели."
    ],
    [
      "Регенерация активна",
      "Сегодня можно дать мышцам время восстановиться."
    ],
    [
      "Чугун подождёт",
      "Слушай самочувствие и соблюдай запланированный отдых."
    ],
    [
      "Протокол регенерации",
      "Сильный мутант умеет не только работать, но и отдыхать."
    ],
    [
      "Ресурс организма",
      "Восстановление — такой же элемент плана, как тренировка."
    ],
    [
      "Перезагрузка системы",
      "Если нужен отдых, это нормальная часть процесса."
    ],
    [
      "Эволюция без перегрева",
      "Не спеши: регулярность важнее гонки за серией."
    ]
  ],
  "phoenix": [
    [
      "Гиря пережила отпуск",
      "Похоже, режим ожидания затянулся. Когда будешь готов, возвращение может открыть «Феникс»."
    ],
    [
      "Человеческий режим затянулся",
      "Гиря уже начала изучать интерьер. Возвращайся, когда будешь готов."
    ],
    [
      "Арсенал в анабиозе",
      "Чугун, конечно, терпеливый. Но даже ему интересно, что дальше."
    ],
    [
      "Система ищет мутанта",
      "Последний сигнал был давно. Возвращение — тоже достижение."
    ],
    [
      "Гиря освоила покой",
      "Ей понравилось. Не уверен, что это входило в твой план."
    ],
    [
      "Внезапно: мебель",
      "Гиря почти привыкла к новой профессии. Когда устроишься, верни её к работе."
    ],
    [
      "Протокол «Феникс»",
      "Драматичное возвращение всё ещё доступно. Без спешки, в своём темпе."
    ],
    [
      "Лаборатория законсервирована",
      "Чугун не жалуется. Просто смотрит с лёгким осуждением."
    ],
    [
      "Мутант вне зоны доступа",
      "Сигнал потерян. Система готова к возвращению в удобный день."
    ],
    [
      "Железный инвестор",
      "Гиря вложилась в недвижимость: неделю стоит на одном месте."
    ]
  ],
  "gap": [
    [
      "Обнаружены признаки человечности",
      "Гиря соскучилась. Делает вид, что ей всё равно."
    ],
    [
      "Чугунная тишина",
      "Гиря, разумеется, не обиделась. Она просто запомнила."
    ],
    [
      "Режим декоративного железа",
      "Гиря неплохо вписалась в интерьер. Но у неё вообще-то другая работа."
    ],
    [
      "Мутация на паузе",
      "ДНК ждёт обновления. Впрочем, она вежливая и не торопит."
    ],
    [
      "Арсенал изучает пыль",
      "Научная программа идёт успешно. Может, пора сменить тему исследования?"
    ],
    [
      "Гиря всё прекрасно понимает",
      "Просто уточняет, когда у неё снова появится работа."
    ],
    [
      "Чугун недоумевает",
      "Три дня и больше без сигнала. Но он, конечно, не считает. Почти."
    ],
    [
      "Отдел кадров арсенала",
      "Поступил запрос от гири: чем ей заниматься дальше?"
    ],
    [
      "Тишина в лаборатории",
      "Гиря не драматизирует. Просто подозрительно долго молчит."
    ],
    [
      "Железный сарказм",
      "Отдых — дело важное. Гиря тоже отдыхает. На всякий случай."
    ]
  ],
  "humor": [
    [
      "Чугун сам себя не поднимет",
      "Проверено. Даже за деньги. Если сегодня тренировка — арсенал готов."
    ],
    [
      "Гиря не пишет первой",
      "Но внутренне уже набрала сообщение. Ну что, по плану сегодня?"
    ],
    [
      "Мутант обнаружен на диване",
      "Диван, конечно, мощный соперник. Сегодня по плану чугун или отдых?"
    ],
    [
      "Проверка на человечность",
      "Гиря не судит. Она просто делает выводы."
    ],
    [
      "Арсенал в недоумении",
      "Столько железа — и ни одного собеседника. Неловко."
    ],
    [
      "Мышцы ждут обновления",
      "Автоматическая установка, к сожалению, не предусмотрена."
    ],
    [
      "Технически всё готово",
      "Гиря на месте. Гравитация включена. Осталось свериться с планом."
    ],
    [
      "Чугунная дипломатия",
      "Гиря не требует внимания. Просто стоит в самом неудобном месте."
    ],
    [
      "Система обнаружила отговорки",
      "Диагноз предварительный. День отдыха по плану не считается."
    ],
    [
      "ДНК требует апдейта",
      "Как назло, кнопки «обновить в фоне» для мышц нет."
    ],
    [
      "Гиря всё ещё в сети",
      "Не переживай, она не ревнует к дивану. Почти."
    ],
    [
      "Подозрительно спокойно",
      "Чугун готов к работе. Если по плану отдых — пусть тоже отдыхает."
    ]
  ],
  "normal": [
    [
      "Напоминание о тренировке",
      "Сегодня запланирован тренировочный день."
    ],
    [
      "Тренировка по плану",
      "Арсенал готов к сегодняшней тренировке."
    ],
    [
      "Время двигаться дальше",
      "Если сегодня тренировка, начни в удобное время."
    ],
    [
      "План на сегодня",
      "Не забудь про запланированную тренировку."
    ],
    [
      "MUTANT PULSE",
      "Продолжай путь в своём темпе."
    ],
    [
      "Тренировочный день",
      "Сегодня можно сделать ещё один шаг к цели."
    ],
    [
      "Регулярность решает",
      "Следуй своему тренировочному плану."
    ],
    [
      "Сигнал арсенала",
      "Проверь планы на сегодняшний тренировочный день."
    ],
    [
      "День мутации",
      "Арсенал готов, когда будешь готов ты."
    ],
    [
      "Время чугуна",
      "Сегодня по расписанию тренировочный день."
    ]
  ],
  "records": [
    [
      "Новая запись в ДНК",
      "{records}. Новый личный рекорд!"
    ],
    [
      "Предел переписан",
      "{records}. Личный рекорд обновлён."
    ],
    [
      "Эволюция зафиксирована",
      "{records}. Ты превзошёл свой результат."
    ],
    [
      "Рекорд мутации",
      "{records}. Планка поднята."
    ],
    [
      "Новые данные арсенала",
      "{records}. Личный максимум обновлён."
    ],
    [
      "Чугунный прорыв",
      "{records}. Новый рекорд зарегистрирован."
    ],
    [
      "Протокол рекорда",
      "{records}. Предыдущий максимум превзойдён."
    ],
    [
      "Новый максимум",
      "{records}. Это новый личный рекорд."
    ],
    [
      "История переписана",
      "{records}. Ещё один рубеж позади."
    ],
    [
      "Мутация выходит за пределы",
      "{records}. Новый личный максимум!"
    ]
  ]
};
function cfg(){const p=PropertiesService.getScriptProperties(),app=p.getProperty('ONESIGNAL_APP_ID'),key=p.getProperty('ONESIGNAL_REST_API_KEY'),user=p.getProperty('ONESIGNAL_USER_ID');if(!app||!key||!user)throw Error('Missing private script properties');return {p,app,key,user};}
function api(c,path,payload){const r=UrlFetchApp.fetch('https://api.onesignal.com/'+path,{method:payload?'post':'get',headers:{Authorization:'Key '+c.key},contentType:'application/json',...(payload?{payload:JSON.stringify(payload)}:{}),muteHttpExceptions:true});if(r.getResponseCode()<200||r.getResponseCode()>=300)throw Error('OneSignal HTTP '+r.getResponseCode());return JSON.parse(r.getContentText());}
function dateKey(d){return Utilities.formatDate(d,TZ,'yyyy-MM-dd');}
function parseWeights(t){return [...new Set(Array.from(String(t).matchAll(/(?<![\p{L}\p{N}_])IQ(\d+(?:[.,]\d+)?)(?![\p{L}\p{N}_]|[.,]\d)/giu),m=>Number(m[1].replace(',','.'))).filter(x=>x>=1&&x<=100))];}
function snapshot(now){const days=new Set(),weights=new Map(),cal=CalendarApp.getDefaultCalendar();for(const ev of cal.getEvents(new Date(START+'T00:00:00+03:00'),now)){if(ev.isAllDayEvent()||ev.getStartTime()>now)continue;const w=parseWeights(ev.getTitle());if(!w.length)continue;const d=dateKey(ev.getStartTime());days.add(d);for(const k of w){if(!weights.has(k))weights.set(k,new Set());weights.get(k).add(d);}}return {days,weights};}
// Select a new variant; the last successful title per category is stored privately.
function pickMessage(category, lastFor, vars={}){
 const previous=lastFor(category),all=MESSAGES[category];
 const candidates=all.filter(([title])=>title!==previous);
 const [title,body]=(candidates.length?candidates:all)[Math.floor(Math.random()*(candidates.length||all.length))];
 const render=text=>text.replace(/\{(\w+)\}/g,(_,key)=>String(vars[key]??''));
 return [render(title),render(body),category];
}
function chooseMessage(p,s,today,lastFor=()=> ''){const n=s.days.size,last=[...s.days].sort().pop(),gap=last?Math.round((Date.parse(today)-Date.parse(last))/86400000):0;
 if(p.rank&&LEVELS.includes(n+1))return pickMessage('rank',lastFor);
 if(p.master){for(const [k,d] of s.weights)if(MASTER.includes(d.size+1))return pickMessage('master',lastFor,{kg:k});}
 if(p.achievement&&ACHIEVEMENT_DAYS.includes(n+1))return pickMessage('achievement',lastFor);
 if(p.recovery&&last&&gap===1){let streak=0;for(let i=1;s.days.has(new Date(Date.parse(today)-i*86400000).toISOString().slice(0,10));i++)streak++;if(streak>=3)return pickMessage('recovery',lastFor);}
 if(p.humor&&gap>=7)return pickMessage('phoenix',lastFor);
 if(p.humor&&gap>=3)return pickMessage('gap',lastFor);
 return pickMessage(p.humor?'humor':'normal',lastFor);}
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
function recentRecordMessage(p,s,today,lastSent='',lastFor=()=> ''){
 if(p.records!==true)return null;
 for(let back=1;back<=2;back++){const date=recordShift(today,-back);if(date<=lastSent)continue;const records=recordsOnDate(s.days,date);if(records.length){const [title,body,category]=pickMessage('records',lastFor,{records:records.map(r=>r.label+': '+r.n+' дн.').join(' · ')});return {date,title,body,category};}}
 return null;
}
function daytimeMessage(s,today,lastFor=()=> '',lastRecordDate=''){
 const record=recentRecordMessage({records:true},s,today,lastRecordDate,lastFor);
 if(record)return record;
 const n=s.days.size,targets=[];
 const next=(levels,count)=>levels.find(x=>x>count);
 const add=(levels,count,category,target,kg)=>{const threshold=next(levels,count);if(threshold!==undefined)targets.push({category,target,kg,remaining:threshold-count});};
 add(LEVELS,n,'rank','Новый ранг');
 add(ACHIEVEMENT_DAYS,n,'achievement','Достижение за тренировочные дни');
 for(const [kg,days] of s.weights)add(MASTER,days.size,'master','Мастерство гири '+kg+' кг',kg);
 targets.sort((a,b)=>a.remaining-b.remaining);
 if(!targets.length)return null;
 const t=targets[0],category=t.remaining===1?t.category:'progress';
 const [title,body]=pickMessage(category,lastFor,t);
 return {title,body,category};
}
function eveningMessage(s,today,lastFor=()=> ''){
 if(s.days.has(today))return null;
 const [title,body,category]=chooseMessage({recovery:true,humor:true},s,today,lastFor);
 return {title,body,category};
}
function slotAt(clock){
 const mins=x=>Number(x.slice(0,2))*60+Number(x.slice(3));
 return Object.keys(SLOTS).find(slot=>{const delay=mins(clock)-mins(SLOTS[slot]);return delay>=0&&delay<=30;})||null;
}
function tick(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
 try{
  const c=cfg(),now=new Date(),today=dateKey(now),slot=slotAt(Utilities.formatDate(now,TZ,'HH:mm'));
  if(!slot)return;
  const sentKey='LAST_SENT_'+slot,pendingKey='PENDING_PUSH_'+slot+'_'+today,idKey='IDEMPOTENCY_'+slot+'_'+today;
  // On the migration date, do not resend a message from the old single-slot scheduler.
  if(c.p.getProperty(sentKey)===today||c.p.getProperty('LAST_SENT')===today||c.p.getProperty('PENDING_PUSH_'+today))return;
  const user=api(c,'apps/'+encodeURIComponent(c.app)+'/users/by/onesignal_id/'+encodeURIComponent(c.user));
  const raw=user.properties?.tags?.km_pulse;if(!raw)return;
  let prefs;try{prefs=JSON.parse(raw);}catch{return;}
  if(!prefs||prefs.enabled===false)return;
  const s=snapshot(now);
  if(slot==='evening'&&s.days.has(today))return;
  const pendingRaw=c.p.getProperty(pendingKey);let pending=pendingRaw?JSON.parse(pendingRaw):null;
  if(!pending){
   const lastFor=category=>c.p.getProperty('LAST_MESSAGE_'+category)||'';
   const msg=slot==='day'?daytimeMessage(s,today,lastFor,c.p.getProperty('LAST_RECORD_DATE')||''):eveningMessage(s,today,lastFor);
   if(!msg)return;
   const id=c.p.getProperty(idKey)||Utilities.getUuid();
   pending={id,title:msg.title,body:msg.body,category:msg.category,recordDate:msg.date||''};
   c.p.setProperty(pendingKey,JSON.stringify(pending));c.p.setProperty(idKey,id);
  }
  const result=api(c,'notifications?c=push',{app_id:c.app,include_aliases:{onesignal_id:[c.user]},target_channel:'push',headings:{en:pending.title,ru:pending.title},contents:{en:pending.body,ru:pending.body},url:APP_URL,ttl:1800,idempotency_key:pending.id});
  if(result.id){
   if(pending.category)c.p.setProperty('LAST_MESSAGE_'+pending.category,pending.title);
   if(pending.recordDate)c.p.setProperty('LAST_RECORD_DATE',pending.recordDate);
   c.p.setProperty(sentKey,today);c.p.deleteProperty(idKey);c.p.deleteProperty(pendingKey);
  }
 }finally{lock.releaseLock();}
}
function installTrigger(){cfg();for(const t of ScriptApp.getProjectTriggers())if(t.getHandlerFunction()==='tick')ScriptApp.deleteTrigger(t);ScriptApp.newTrigger('tick').timeBased().everyMinutes(5).create();}
function testPush(){const c=cfg();const r=api(c,'notifications?c=push',{app_id:c.app,include_aliases:{onesignal_id:[c.user]},target_channel:'push',headings:{en:'MUTANT PULSE'},contents:{en:'Связь установлена. Чугун на связи!',ru:'Связь установлена. Чугун на связи!'},url:APP_URL,ttl:300,idempotency_key:Utilities.getUuid()});if(!r.id)throw Error('No subscribed device');}

