import { createAgoraVoiceController } from './agora-voice.js';
const SDK='https://www.gstatic.com/firebasejs/10.14.1/';
const APP_VERSION='0.2.6';
const IDLE_TIMEOUT_MS=15*60*1000;
const STALE_GRACE_MS=30000;
const ACTIVITY_WRITE_THROTTLE_MS=5000;
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeColor=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:'#c68a32';
const safeImage=v=>/^(https:\/\/|data:image\/|blob:|assets\/)/i.test(v||'')?v:'assets/avatars/male-01.webp';
const STORE={profile:'buhariki-profile-v1',customDrinks:'buhariki-custom-drinks-v1',tracks:'buhariki-tracks-v2',room:'buhariki-room-v1',aiChat:'buhariki-ai-chat-v1'};
const load=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const DEFAULT_PROFILE={name:'Гость',avatar:'assets/avatars/male-01.webp',avatarId:'male-01',drinkId:'jack',friends:{}};
const DRINKS=[
 {id:'jack',name:'Jack Daniel’s',brand:'',cat:'Виски',glass:'tumbler',color:'#a85a19',emoji:'🥃',photo:'assets/drinks/jack-daniels.webp'},
 {id:'jameson',name:'Jameson',brand:'',cat:'Виски',glass:'tumbler',color:'#b97828',emoji:'🥃',photo:'assets/drinks/jameson.webp'},
 {id:'chivas-regal',name:'Chivas Regal',brand:'',cat:'Виски',glass:'tumbler',color:'#b97828',emoji:'🥃',photo:'assets/drinks/chivas-regal.webp'},
 {id:'ballantines',name:'Ballantine’s',brand:'',cat:'Виски',glass:'tumbler',color:'#b97828',emoji:'🥃',photo:'assets/drinks/ballantines.webp'},
 {id:'absolut',name:'Absolut',brand:'',cat:'Водка',glass:'shot',color:'#eaf5f4',emoji:'🍶',photo:'assets/drinks/absolut.webp'},
 {id:'jagermeister',name:'Jägermeister',brand:'',cat:'Ликёры',glass:'tumbler',color:'#5d361b',emoji:'🥃',photo:'assets/drinks/jagermeister.webp'},
 {id:'heineken',name:'Heineken',brand:'',cat:'Пиво',glass:'beer',color:'#d9a02e',emoji:'🍺',photo:'assets/drinks/heineken.webp'},
 {id:'martini-asti',name:'Martini',brand:'',cat:'Вермут',glass:'wine',color:'#d9e5df',emoji:'🍸',photo:'assets/drinks/martini.webp'},
 {id:'hennessy',name:'Hennessy',brand:'',cat:'Коньяк',glass:'tumbler',color:'#a64d18',emoji:'🥃',photo:'assets/drinks/hennessy.webp'},
 {id:'bacardi',name:'Bacardi',brand:'',cat:'Ром',glass:'tumbler',color:'#d9e5df',emoji:'🥃',photo:'assets/drinks/bacardi.webp'}
];
const TOASTS=[
'За тех, с кем можно молчать так же хорошо, как разговаривать!',
'Пусть поводов для встреч будет больше, чем причин их откладывать.',
'За друзей, которые знают о нас всё — и всё равно приходят в гости!',
'Пусть здоровье не подводит, память не подводит итоги, а друзья не подводят никогда.',
'За расстояния, которые существуют только на карте, но не между людьми.',
'Желаю, чтобы в жизни всегда находилось место для хорошей компании и длинного вечера.',
'За тех, кто умеет превращать обычный вечер в историю, которую потом вспоминают годами.',
'Пусть годы прибавляются только в паспорте, а молодость остаётся в характере.',
'За старых друзей и новые приключения. И чтобы приключения были по силам!',
'Пусть каждый следующий год будет не обязательно легче, но непременно интереснее.',
'За людей, с которыми даже видеосвязь становится почти настоящими объятиями.',
'Пусть в доме будет тепло, в бокале — то, что нравится, а рядом — те, кого любишь.',
'За умение радоваться простому: встрече, разговору, хорошей новости и удачному анекдоту.',
'Желаю, чтобы наши проблемы были временными, а дружба — бессрочной.',
'За тех, кто помнит нас разными и принимает настоящими.',
'Пусть планы сбываются, мечты не стареют, а лучшие истории ещё впереди.',
'За семейные традиции, дружеские привычки и право иногда ничего не планировать.',
'Пусть жизнь будет щедра на поводы сказать: «А помнишь, как мы тогда…»',
'За встречи, после которых становится ясно: всё-таки мы не зря знакомы.',
'Желаю, чтобы хорошие люди попадались чаще, чем хорошие скидки.',
'За спокойствие в душе, порядок в мыслях и лёгкий беспорядок на праздничном столе.',
'Пусть каждый из нас найдёт своё место, свой ритм и свою компанию.',
'За возраст, в котором уже многое понимаешь, но ещё многое можешь себе позволить.',
'Пусть у нас будет столько сил, сколько идей, и столько друзей, сколько поводов для радости.',
'За тех, кто не спрашивает, зачем мы собрались, а просто присоединяется.',
'Пусть расстояния сокращаются, новости радуют, а паузы в разговоре не смущают.',
'За маленькие радости, большие сердца и людей, которые делают жизнь не скучной.',
'Желаю, чтобы всё важное было рядом, а всё лишнее — подальше.',
'За встречи без повода и праздники без календаря.',
'Пусть в нашей жизни будет побольше историй, которые можно рассказывать только своим.',
'За мудрость не спорить по пустякам и смелость спорить о важном.',
'Пусть каждый звонок будет желанным, каждый гость — дорогим, а каждый вечер — тёплым.',
'За то, чтобы завтра было что вспомнить, но не было стыдно за сегодня.',
'Пусть годы делают нас не старше, а интереснее.',
'За дружбу, которая не требует ежедневных отчётов, но всегда готова прийти на помощь.',
'Пусть хорошее настроение будет не случайностью, а привычкой.',
'За тех, кто умеет быть рядом даже через экран.',
'Пусть наши дороги иногда расходятся, но всегда находят путь обратно к общему столу.',
'За вечер, который не хочется заканчивать, и за утро, которое не будет слишком ранним.',
'За то, чтобы мы чаще встречались не по необходимости, а по желанию.'
];
const AI_LINES=['Вот это я понимаю — компания собралась!','Поддерживаю тост. Особенно ту часть, где про друзей.','У меня есть тост: пусть хорошее настроение не зависит от качества Wi-Fi.','Предлагаю вспомнить одну хорошую историю. У каждого такая точно найдётся.','Я, конечно, виртуальный, но компанию ценю вполне по-настоящему.','За дружбу! Это единственный формат связи, которому не нужны обновления.','Кто-нибудь уже рассказывал историю, которую все знают наизусть? Самое время!','Хороший вечер — это когда никто не смотрит на часы.'];
const GLASS_PATHS={shot:'M13 8 L35 8 L32 46 Q31 49 24 49 Q17 49 16 46 Z',tumbler:'M7 10 L41 10 L37 47 Q24 51 11 47 Z',wine:'M9 5 Q11 28 24 31 Q37 28 39 5 Q36 32 26 35 L26 45 L34 45 L34 49 L14 49 L14 45 L22 45 L22 35 Q12 32 9 5 Z',flute:'M14 4 Q15 24 24 27 Q33 24 34 4 Q32 28 26 31 L26 46 L32 46 L32 50 L16 50 L16 46 L22 46 L22 31 Q16 28 14 4 Z',beer:'M9 8 L33 8 L33 15 L41 15 L41 42 Q40 48 34 48 L12 48 Q8 46 8 42 Z M34 18 L38 18 L38 39 Q38 43 34 43',highball:'M10 6 L38 6 L35 48 L13 48 Z'};
function glassSvg(drink){const type=drink?.glass||'tumbler',color=safeColor(drink?.color||'#b97828'),path=GLASS_PATHS[type]||GLASS_PATHS.tumbler;let liquidPath=type==='wine'?'M12 14 Q24 19 36 14 Q34 27 24 29 Q14 27 12 14':type==='flute'?'M16 13 Q24 17 32 13 L30 25 Q24 29 18 25 Z':type==='beer'?'M11 18 L31 18 L31 41 L12 41 Z':type==='shot'?'M16 22 L32 22 L30 43 L18 43 Z':type==='highball'?'M13 20 L35 20 L33 44 L15 44 Z':'M10 20 L38 20 L35 43 L13 43 Z';return `<svg viewBox="0 0 48 54" aria-hidden="true"><path d="${liquidPath}" fill="${color}" opacity=".92"/><path d="${path}" fill="rgba(255,255,255,.16)" stroke="#fff5d8" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 9 Q24 13 36 9" fill="none" stroke="rgba(255,255,255,.72)" stroke-width="1.4"/></svg>`}
function bottleSvg(drink){const cat=drink?.cat||'',fill=cat==='Вино'?'#6e1d32':cat==='Пиво'?'#9b641d':cat==='Безалкогольное'?'#4b8c76':cat==='Игристое'?'#b7a04e':'#7d4b22';const title=String(drink?.name||'НАПИТОК').slice(0,12).toUpperCase();return `<svg viewBox="0 0 64 104" aria-hidden="true"><path d="M25 4h14v13l5 8v10q12 7 12 18v38q0 7-8 7H16q-8 0-8-7V53q0-11 12-18V25l5-8Z" fill="${fill}" stroke="#4a2a18" stroke-width="2.4"/><path d="M25 5h14v7H25Z" fill="#d9b86d" stroke="#60391d" stroke-width="1.5"/><path d="M20 47h24q5 0 5 5v25H15V52q0-5 5-5Z" fill="#f4e4bb" stroke="#9d6b31" stroke-width="1.4"/><path d="M19 55h26" stroke="#d3a35c" stroke-width="1"/><text x="32" y="65" text-anchor="middle" font-size="6.5" font-weight="bold" fill="#6e351c">${esc(title)}</text><path d="M22 73h20" stroke="#d3a35c" stroke-width="1"/><path d="M12 52q-3 0-3 6v31q0 7 8 7h30q8 0 8-7V58q0-6-3-6" fill="none" stroke="rgba(255,240,200,.55)" stroke-width="2"/></svg>`}
function bottleImageFailed(img){
 const card=img.closest('.drink-card');
 const seatBottle=img.closest('.seat-bottle');
 const failedId=card?.dataset.drink||'';
 if(failedId){
  state.unavailableDrinks.add(failedId);
  card.remove();
  if(state.profile.drinkId===failedId){
   state.profile.drinkId=DRINKS.find(d=>d.photo&&!state.unavailableDrinks.has(d.id))?.id||DRINKS[0].id;
   persistProfile();
   renderProfile();
   if(inRoom())updateMySeat().catch(()=>{});
  }
 }
 if(seatBottle){const row=seatBottle.closest('.seat-drink-row');if(row)row.remove();else seatBottle.remove()}
 img.remove();
 const grid=$('#drink-grid');
 if(grid&&!grid.querySelector('.drink-card'))grid.innerHTML='<p class="empty-drinks">Фотографии бутылок сейчас недоступны. Попробуйте позже.</p>';
}
window.bottleImageFailed=bottleImageFailed;
function bottleImageMarkup(drink,mode='grid'){
 if(drink?.photo){
  const cls=mode==='small'?'seat-bottle-photo':'drink-product-photo';
  return `<img class="${cls}" src="${esc(safeImage(drink.photo))}" alt="${esc(drink.name||'Бутылка')}" loading="eager" decoding="async" onerror="bottleImageFailed(this)">`;
 }
 if(drink?.custom)return mode==='small'?bottleSvg(drink):`<span class="bottle-art">${bottleSvg(drink)}</span>`;
 return '';
}

const BUILTIN_TRACKS=[]; // Add licensed MP3 files under assets/music and register them here in a later update.
const state={localMusicMuted:false,profile:load(STORE.profile,DEFAULT_PROFILE),customDrinks:load(STORE.customDrinks,[]),tracks:load(STORE.tracks,BUILTIN_TRACKS),section:'table',category:'Все',roomCode:'',roomMeta:null,seats:{},seatKeys:{},seatsReady:false,presence:{},presenceReady:false,presenceKey:'',lastActivityAt:0,lastActivityWriteAt:0,lastPruneAt:0,idleTimer:null,stalePruneTimer:null,voiceHeartbeat:null,activityWriteInFlight:false,leavingRoom:false,hostRecoveryInFlight:false,migratingToastAudience:false,toast:null,toastAcks:{},clink:null,music:null,fb:null,uid:null,serverOffset:0,unsubs:[],chatUnsub:null,chatMode:'public',chatPeer:null,chatMessages:[],sound:true,localPlaying:false,selectedTrack:0,aiTyping:false,voice:{status:'idle',message:'',joining:false,connected:false,muted:false,cameraEnabled:false,participantCount:0,sdkReady:false},voiceSpeakers:new Set(),videoTracks:new Map(),unavailableDrinks:new Set()};
state.profile={...DEFAULT_PROFILE,...state.profile,friends:state.profile?.friends||{}};
const voiceController=createAgoraVoiceController({
 getContext:()=>({roomCode:state.roomCode,uid:state.uid,auth:state.fb?.auth}),
 onState:voiceState=>{state.voice=voiceState;renderVoiceControls();if(voiceState.connected)startVoiceHeartbeat();else stopVoiceHeartbeat()},
 onSpeakers:ids=>{state.voiceSpeakers=new Set(ids.map(String));updateVoiceSpeakerCards();if(state.uid&&state.voiceSpeakers.has(String(state.uid)))markRoomActivity(true)},
 onVideo:(uid,track,available)=>{if(available&&track)state.videoTracks.set(String(uid),track);else state.videoTracks.delete(String(uid));renderVideoTiles()}
});
const allDrinks=()=>[...DRINKS,...state.customDrinks];
function normalizeDrinkSelection(){if(!allDrinks().some(d=>d.id===state.profile.drinkId&&(d.photo||d.custom)))state.profile.drinkId=DRINKS.find(d=>d.photo)?.id||DRINKS[0].id}
normalizeDrinkSelection();
const currentDrink=()=>allDrinks().find(d=>d.id===state.profile.drinkId&&(d.photo||d.custom))||DRINKS.find(d=>d.photo)||DRINKS[0];
const isHost=()=>!!(state.roomMeta&&state.uid===state.roomMeta.hostUid);
const inRoom=()=>!!(state.roomCode&&state.roomMeta?.status==='active'&&state.uid&&state.seats[state.uid]);
const serverNow=()=>Date.now()+state.serverOffset;
function stopIdleMonitor(){if(state.idleTimer){clearTimeout(state.idleTimer);state.idleTimer=null}}
function stopStalePrune(){if(state.stalePruneTimer){clearInterval(state.stalePruneTimer);state.stalePruneTimer=null}}
function stopVoiceHeartbeat(){if(state.voiceHeartbeat){clearInterval(state.voiceHeartbeat);state.voiceHeartbeat=null}}
function scheduleIdleMonitor(){
 stopIdleMonitor();
 if(!state.roomCode||!state.uid||!state.lastActivityAt||!inRoom())return;
 const remaining=IDLE_TIMEOUT_MS-(serverNow()-state.lastActivityAt);
 state.idleTimer=setTimeout(()=>checkIdleTimeout(),Math.max(500,remaining+250));
}
async function markRoomActivity(force=false){
 if(!inRoom()||!state.fb)return;
 const now=serverNow();state.lastActivityAt=Math.max(state.lastActivityAt||0,now);scheduleIdleMonitor();
 if(!force&&now-(state.lastActivityWriteAt||0)<ACTIVITY_WRITE_THROTTLE_MS)return;
 if(state.activityWriteInFlight)return;
 const slot=state.seatKeys[state.uid];if(!slot)return;
 state.lastActivityWriteAt=now;state.activityWriteInFlight=true;
 try{
  const {D,db}=state.fb;
  const writes=[D.update(D.ref(db,roomPath(state.roomCode,'seats/'+slot)),{lastActiveAt:now})];
  if(state.presenceKey)writes.push(D.update(D.ref(db,roomPath(state.roomCode,`presence/${state.uid}/${state.presenceKey}`)),{lastActiveAt:now}));
  await Promise.all(writes);
 }catch(e){console.warn('Room activity update',e)}finally{state.activityWriteInFlight=false}
}
async function checkIdleTimeout(){
 if(!inRoom())return;
 try{
  const {D,db}=state.fb,slot=state.seatKeys[state.uid];
  if(slot){const snap=await D.get(D.ref(db,roomPath(state.roomCode,'seats/'+slot)));const seat=snap.val();if(!seat){leaveLocalRoom('Ваше место освободилось. Чтобы вернуться, подключитесь по коду.');return}const remoteLast=Number(seat.lastActiveAt)||Number(seat.joinedAt)||0;state.lastActivityAt=Math.max(state.lastActivityAt||0,remoteLast)}
 }catch(e){console.warn('Idle check read',e)}
 if(serverNow()-state.lastActivityAt>=IDLE_TIMEOUT_MS){await leaveRoom({reason:'idle'});return}
 scheduleIdleMonitor();
}
function startVoiceHeartbeat(){
 if(state.voiceHeartbeat||!state.voice?.connected)return;
 markRoomActivity(true);
 state.voiceHeartbeat=setInterval(()=>{if(state.voice?.connected)markRoomActivity(true);else stopVoiceHeartbeat()},60000);
}
async function armPresenceConnection(code){
 if(!state.fb||!state.uid)return;
 const {D,db}=state.fb;
 if(!state.presenceKey)state.presenceKey=(crypto.randomUUID?.()||`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64);
 const path=roomPath(code,`presence/${state.uid}/${state.presenceKey}`),presenceRef=D.ref(db,path),now=serverNow();
 await D.onDisconnect(presenceRef).remove();
 await D.set(presenceRef,{connectedAt:now,lastActiveAt:now});
 state.lastActivityAt=Math.max(state.lastActivityAt||0,now);state.lastActivityWriteAt=now;scheduleIdleMonitor();
}
async function releasePresenceConnection(code){
 if(!state.fb||!state.uid||!state.presenceKey)return;
 const {D,db}=state.fb,presenceRef=D.ref(db,roomPath(code,`presence/${state.uid}/${state.presenceKey}`));
 try{await D.onDisconnect(presenceRef).cancel()}catch{}
 try{await D.remove(presenceRef)}catch(e){console.warn('Presence release',e)}
}
function seatIsStale(uid,seat,presence=state.presence,now=serverNow()){
 if(!seat||seat.isAI)return false;
 const active=presence?.[uid]&&Object.keys(presence[uid]).length>0;
 if(seat.presenceEnabled===true&&!active)return true;
 const last=Number(seat.lastActiveAt)||Number(seat.joinedAt)||0;
 return !!last&&now-last>=IDLE_TIMEOUT_MS+STALE_GRACE_MS;
}
async function pruneStaleSeats(code=state.roomCode,seats=state.seats,presence=state.presence,force=false){
 if(!state.fb||!state.uid||!code)return seats||{};
 const {D,db}=state.fb,now=serverNow();
 if(code===state.roomCode&&!force&&now-(state.lastPruneAt||0)<15000)return state.seats;
 if(code===state.roomCode)state.lastPruneAt=now;
 for(const [slot,seat] of Object.entries(seats||{})){
  if(!seat?.uid||seat.uid===state.uid||seat.isAI||!seatIsStale(seat.uid,seat,presence,now))continue;
  try{await D.remove(D.ref(db,roomPath(code,'seats/'+slot)));console.info('Removed inactive seat',seat.uid)}catch(e){console.warn('Inactive seat cleanup',seat.uid,e)}
 }
 const fresh=(await D.get(D.ref(db,roomPath(code,'seats')))).val()||{};
 if(code===state.roomCode){state.seats=mapSeatSlots(fresh);state.seatsReady=true;renderRoomState()}
 return fresh;
}
async function claimOrphanedHost(){
 if(!inRoom()||!state.fb||state.hostRecoveryInFlight)return false;
 const oldHost=state.roomMeta?.hostUid;if(!oldHost||state.seats[oldHost])return false;
 state.hostRecoveryInFlight=true;
 const {D,db}=state.fb,rootRef=D.ref(db);
 try{
  await D.update(rootRef,{
   [`buhariki/v1/activeCodes/${state.roomCode}/hostUid`]:state.uid,
   [roomPath(state.roomCode,'meta/hostUid')]:state.uid,
   [roomPath(state.roomCode,'meta/hostName')]:state.profile.name||'Гость'
  });
  state.roomMeta={...state.roomMeta,hostUid:state.uid,hostName:state.profile.name||'Гость'};renderRoomState();notice('Вы стали ведущим застолья.');return true;
 }catch(e){console.warn('Orphaned host recovery',e);return false}finally{state.hostRecoveryInFlight=false}
}
async function resetEmptyRoomSession(code){
 if(!state.fb||!code)return;
 const {D,db}=state.fb;
 // Server rules authorize the atomic write only for an eligible seated member.
 // No separate transaction on the private activeCodes index.
 state.firebaseStage='передача ведущего: запись activeCodes/hostUid и rooms/meta';
 await D.update(D.ref(db),{
  [`buhariki/v1/activeCodes/${code}/hostUid`]:state.uid,
  [roomPath(code,'meta/hostUid')]:state.uid,
  [roomPath(code,'meta/hostName')]:state.profile.name||'Гость'
 });
 state.firebaseStage='сброс музыки пустого стола';
 await D.update(D.ref(db,roomPath(code,'meta')),{music:{playing:false,trackUrl:'',title:'',startedAt:0}});
 state.firebaseStage='чтение мест после передачи ведущего';
 const seats=(await D.get(D.ref(db,roomPath(code,'seats')))).val()||{};
 for(const [slot,seat] of Object.entries(seats))if(seat?.isAI){state.firebaseStage='удаление ИИ-собутыльника со стола';await D.remove(D.ref(db,roomPath(code,'seats/'+slot)))}
 state.firebaseStage='очистка тоста, чоканья и общего чата';
 await Promise.all([
  D.remove(D.ref(db,roomPath(code,'toast/latest'))),
  D.remove(D.ref(db,roomPath(code,'toast/acks'))),
  D.remove(D.ref(db,roomPath(code,'clink'))),
  D.remove(D.ref(db,roomPath(code,'messages/public')))
 ]);
}

function notice(message){const el=$('#toast-notice');el.textContent=message;el.classList.add('show');clearTimeout(notice.timer);notice.timer=setTimeout(()=>el.classList.remove('show'),2800)}
function setConnection(text,online=false){const el=$('#connection-status');el.innerHTML=`<i></i>${esc(text)}`;el.classList.toggle('online',online);el.classList.toggle('offline',!online)}
function persistProfile(){save(STORE.profile,state.profile)}
function setSection(name){state.section=name;$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.section===name));$$('.tab-panel').forEach(p=>p.classList.add('hidden'));$('#panel-'+name)?.classList.remove('hidden');$('#section-title').textContent=({table:'Наш стол',drinks:'Мой напиток',toast:'Предложить тост',music:'Музыка',profile:'Мой профиль'})[name]||'Бухарики';$('#section-eyebrow').textContent=({table:'СОБИРАЕМСЯ ВМЕСТЕ',drinks:'МОЯ БАРНАЯ КАРТА',toast:'СЛОВО ЗА ВАМИ',music:'МУЗЫКАЛЬНАЯ ПАУЗА',profile:'ЛЮДИ И ВСТРЕЧИ'})[name]||'БУХАРИКИ';renderSection(name)}
function renderSection(name){if(name==='table')renderTable();if(name==='drinks')renderDrinks();if(name==='profile')renderProfile();if(name==='music')renderMusic();if(name==='toast')renderLatestToast()}
function showApp(){ document.querySelector('.app-shell')?.classList.remove('welcome-mode');$('#welcome-screen').classList.add('hidden');$('#app-view').classList.remove('hidden');$('#bottom-nav').classList.remove('hidden');setSection(state.section); }
function showWelcome(){ document.querySelector('.app-shell')?.classList.add('welcome-mode');$('#welcome-screen').classList.remove('hidden');$('#app-view').classList.add('hidden');$('#bottom-nav').classList.add('hidden'); }
function openModal(id){$('#'+id).classList.remove('hidden')}
function closeModal(id){$('#'+id).classList.add('hidden')}
function showRoomModal(mode){
 const body=$('#room-modal-body'),title=$('#room-modal-title'),err=$('#room-modal-error');
 err.textContent='';
 const drink=currentDrink();
 const profileCard=`<div class="room-profile-preview"><img src="${esc(safeImage(state.profile.avatar))}" alt=""><div><strong>${esc(state.profile.name||'Гость')}</strong><small>${esc(drink.name)}</small></div><button class="mini-action" id="room-edit-profile" type="button">Изменить</button></div>`;
 if(mode==='create'){
  title.textContent='Накрываем стол';
  body.innerHTML=`<p>Создадим общий стол. Друзья смогут присоединиться по трёхзначному коду или ссылке.</p>${profileCard}<button class="btn btn-primary" id="room-create-confirm" type="button">Создать застолье</button>`;
 }else if(mode==='join'){
  title.textContent='Присоединиться';
  body.innerHTML=`<p>Введите три цифры кода, который прислал друг.</p>${profileCard}<label class="field-label">Код застолья</label><div class="room-code-input"><input id="room-code-input" inputmode="numeric" maxlength="3" pattern="[0-9]{3}" placeholder="000" aria-label="Трёхзначный код"></div><button class="btn btn-primary" id="room-join-confirm" type="button">Присоединиться</button>`;
 }else if(mode==='waiting'){
  title.textContent='Стол накрыт!';
  body.innerHTML=`<p>Отправь друзьям код — и занимайте места.</p><div class="room-invite-code">${esc(state.roomCode)}</div><div class="welcome-actions"><button class="btn btn-primary" id="copy-room-code" type="button">Скопировать приглашение</button><button class="btn btn-secondary" id="room-wait-done" type="button">К столу</button></div>`;
 }
 openModal('room-modal');
}

function fbError(e){const s=String(e?.code||'')+' '+String(e?.message||e);if(/permission-denied|PERMISSION_DENIED/i.test(s)){console.error('Buhariki Firebase permission denied',{stage:state.firebaseStage||'unknown',code:e?.code||'',message:e?.message||String(e),uid:state.uid,projectId:state.fb?.app?.options?.projectId,databaseURL:state.fb?.db?.app?.options?.databaseURL});return `Firebase отклонил доступ на этапе: ${state.firebaseStage||'неизвестно'}. Код: ${e?.code||'permission-denied'}. Правила повторно пока не публикуй — сначала уточним, какая операция заблокирована.`;}if(/operation-not-allowed/i.test(s))return 'В Firebase не включена анонимная авторизация.';if(/api-key-not-valid|API_KEY_INVALID/i.test(s))return 'Google отклонил API-ключ. Проверьте, что опубликованная сборка использует новый ключ Buhariki Web New.';if(/unauthorized-domain/i.test(s))return 'Домен сайта не добавлен в разрешённые домены Firebase Authentication.';if(/network|fetch|load failed/i.test(s))return 'Нет соединения. Проверьте интернет и повторите.';return e?.message||'Не удалось выполнить действие.'}
async function ensureFirebase(){if(state.fb)return state.fb;if(!navigator.onLine)throw new Error('Для сетевого застолья нужен интернет.');const [A,U,D]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-database.js')]);const cfg=window.BUHARIKI_FIREBASE_CONFIG;if(!cfg?.databaseURL||cfg.projectId!=='buhariki-yuch')throw new Error('Не найдена конфигурация отдельного проекта Buhariki.');const app=A.getApps().find(a=>a.name==='BUHARIKI_SPARK')||A.initializeApp(cfg,'BUHARIKI_SPARK');const auth=U.getAuth(app);await auth.authStateReady();if(!auth.currentUser){try{await U.signInAnonymously(auth)}catch(e){console.error('Buhariki anonymous sign-in failed',{code:e?.code||'',message:e?.message||String(e),projectId:cfg.projectId,authDomain:cfg.authDomain});throw e}}const db=D.getDatabase(app,cfg.databaseURL);state.fb={A,U,D,app,auth,db};state.uid=auth.currentUser.uid;await new Promise(resolve=>{let off=()=>{};off=D.onValue(D.ref(db,'.info/serverTimeOffset'),snap=>{state.serverOffset=Number(snap.val())||0;off();resolve()})});setConnection('На связи',true);await loadProfileFromCloud();return state.fb}
function dbRef(path){return state.fb.D.ref(state.fb.db,path)}
async function uploadFile(file){const blob=await compressImage(file);if(!blob||blob.size>220000)throw new Error('Фото слишком большое. Выбери другое изображение.');return fileAsDataUrl(blob)}
async function compressImage(file){if(!file?.type?.startsWith('image/'))throw new Error('Нужен файл изображения.');try{const bitmap=await createImageBitmap(file);let scale=Math.min(1,680/Math.max(bitmap.width,bitmap.height));let blob=null;for(let attempt=0;attempt<5;attempt++){const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);const quality=[.78,.72,.66,.60,.54][attempt];blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));if(blob&&blob.size<=200000)break;scale*=.84}bitmap.close?.();if(!blob||blob.size>220000)throw new Error('Фото не удалось сжать до нужного размера.');return blob}catch(e){if(e?.message?.includes('Фото'))throw e;throw new Error('Не удалось обработать фотографию. Попробуй другое изображение.')}}
async function loadProfileFromCloud(){try{const {D,db}=state.fb;const base='buhariki/v1/profiles/'+state.uid;const [publicSnap,friendsSnap,privateSnap]=await Promise.all([D.get(D.ref(db,base+'/public')),D.get(D.ref(db,base+'/friends')),D.get(D.ref(db,base+'/private'))]);if(publicSnap.exists()){const remote=publicSnap.val()||{};state.profile={...state.profile,...remote}}const privateData=privateSnap.val()||{};if(Array.isArray(privateData.customDrinks)){state.customDrinks=privateData.customDrinks;save(STORE.customDrinks,state.customDrinks)}if(friendsSnap.exists())state.profile.friends={...state.profile.friends,...friendsSnap.val()};normalizeDrinkSelection();persistProfile();for(const f of Object.values(state.profile.friends||{}))if(f?.uid)saveFriend(f).catch(()=>{});}catch(e){console.warn('profile read',e)}}
async function saveProfileCloud(){persistProfile();if(!state.fb||!state.uid)return;const {D,db}=state.fb;const base='buhariki/v1/profiles/'+state.uid;const p={name:state.profile.name,avatar:state.profile.avatar,avatarId:state.profile.avatarId||'',drinkId:state.profile.drinkId||'',updatedAt:D.serverTimestamp()};await Promise.all([D.update(D.ref(db,base+'/public'),p),D.set(D.ref(db,base+'/private/customDrinks'),state.customDrinks)])}
async function saveFriend(friend){state.profile.friends[friend.uid]={...state.profile.friends[friend.uid],...friend};persistProfile();if(state.fb&&state.uid){const {D,db}=state.fb;await D.update(D.ref(db,`buhariki/v1/profiles/${state.uid}/friends/${friend.uid}`),{uid:friend.uid,name:friend.name,avatar:friend.avatar||'',alias:friend.alias||friend.name,isAI:friend.uid==='ai-buharik',lastSeen:D.serverTimestamp()})}}
function roomPath(code,tail=''){return `buhariki/v1/rooms/${code}${tail?'/'+tail:''}`}
const SEAT_SLOT_KEYS=['seat0','seat1','seat2','seat3','seat4','seat5'];
async function claimSeatSlot(code,seat){const {D,db}=state.fb;const now=serverNow();seat={...seat,lastActiveAt:now,presenceEnabled:true};for(const slot of SEAT_SLOT_KEYS){const ref=D.ref(db,roomPath(code,'seats/'+slot));const tx=await D.runTransaction(ref,old=>{if(old?.uid===seat.uid)return {...old,...seat};if(old)return;return seat},{applyLocally:false});if(tx.committed)return slot}throw new Error('За столом уже шесть человек.')}
function mapSeatSlots(raw){const seats={},keys={};for(const [slot,seat] of Object.entries(raw||{})){if(seat?.uid){seats[seat.uid]=seat;keys[seat.uid]=slot}}state.seatKeys=keys;return seats}
function listen(path,callback){const {D,db}=state.fb;const unsub=D.onValue(D.ref(db,path),snap=>callback(snap.val()));state.unsubs.push(unsub);return unsub}
async function createRoom(){
  const err=$('#room-modal-error');
  try{
    const name=$('#room-name')?.value.trim()||state.profile.name||'Гость';
    state.profile.name=name;persistProfile();await ensureFirebase();
    const {D,db}=state.fb;let code='',claimed=false,roomExpiresAt=0;
    for(let i=0;i<20&&!claimed;i++){
      code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000).padStart(3,'0');
      try{
        const stamp=Date.now()+state.serverOffset;
        roomExpiresAt=stamp+12*60*60*1000-5000;
        state.firebaseStage='создание кода приглашения';await D.set(D.ref(db,`buhariki/v1/activeCodes/${code}`),{hostUid:state.uid,createdAt:stamp,expiresAt:stamp+12*60*60*1000});
        claimed=true;
      }catch(e){if(!/permission-denied|PERMISSION_DENIED/i.test(String(e?.code||'')+' '+e?.message))throw e}
    }
    if(!claimed)throw new Error('Не удалось подобрать свободный код. Попробуйте ещё раз.');
    try{
      state.firebaseStage='очистка старой комнаты';await D.remove(D.ref(db,roomPath(code))).catch(()=>{});
      state.firebaseStage='создание данных стола';await D.set(D.ref(db,roomPath(code,'meta')),{hostUid:state.uid,hostName:name,status:'active',createdAt:Date.now()+state.serverOffset,expiresAt:roomExpiresAt,maxSeats:6,version:1,music:{playing:false,trackUrl:'',title:'',startedAt:0}});
      state.firebaseStage='регистрация присутствия устройства';await armPresenceConnection(code);
      state.firebaseStage='занятие места за столом';const mySlot=await claimSeatSlot(code,{uid:state.uid,name,avatar:state.profile.avatar,drink:currentDrink(),isAI:false,joinedAt:serverNow()});
      state.firebaseStage='сохранение профиля';await saveProfileCloud();state.roomCode=code;state.seatKeys[state.uid]=mySlot;save(STORE.room,code);subscribeRoom(code);showRoomModal('waiting');
    }catch(e){
      await releasePresenceConnection(code).catch(()=>{});state.presenceKey='';
      await D.remove(D.ref(db,`buhariki/v1/activeCodes/${code}`));
      await D.remove(D.ref(db,roomPath(code))).catch(()=>{});
      throw e;
    }
  }catch(e){err.textContent=fbError(e)}
}
async function recordJoinAttempt(){const {D,db}=state.fb;const r=D.ref(db,'buhariki/v1/joinAttempts/'+state.uid);const now=Date.now()+state.serverOffset;const result=await D.runTransaction(r,old=>{if(!old||now-(old.lastAt||0)>60000)return{count:1,lastAt:now};if(old.count>=5)return;return{count:old.count+1,lastAt:now}},{applyLocally:false});if(!result.committed)throw new Error('Слишком много попыток. Подождите минуту и попробуйте снова.')}
async function joinRoom(){
  const err=$('#room-modal-error');
  let code='',claimedSlot='';
  try{
    code=($('#room-code-input')?.value||'').replace(/\D/g,'').slice(0,3);
    if(!/^\d{3}$/.test(code))throw new Error('Введите все три цифры кода.');
    const name=$('#room-name')?.value.trim()||state.profile.name||'Гость';
    state.profile.name=name;persistProfile();await ensureFirebase();
    const {D,db}=state.fb;state.firebaseStage='запись попытки подключения';await recordJoinAttempt();
    state.firebaseStage='чтение данных приглашения';const meta=(await D.get(D.ref(db,roomPath(code,'meta')))).val();
    if(!meta||meta.status!=='active')throw new Error('Такого активного застолья нет. Проверьте код.');
    if(meta.expiresAt&&meta.expiresAt<serverNow())throw new Error('Срок действия этого застолья истёк. Попроси друга создать новое.');
    state.firebaseStage='чтение занятых мест';let seats=(await D.get(D.ref(db,roomPath(code,'seats')))).val()||{};
    state.firebaseStage='чтение присутствия участников';const presence=(await D.get(D.ref(db,roomPath(code,'presence')))).val()||{};
    state.firebaseStage='очистка устаревших мест';await pruneStaleSeats(code,seats,presence);
    seats=(await D.get(D.ref(db,roomPath(code,'seats')))).val()||{};
    const now=serverNow();
    const liveHumans=Object.values(seats).filter(seat=>seat?.uid&&!seat.isAI&&!seatIsStale(seat.uid,seat,presence,now));
    const emptySession=liveHumans.length===0;
    state.firebaseStage='регистрация присутствия устройства';await armPresenceConnection(code);
    let mySlot;
    const existingEntry=Object.entries(seats).find(([,seat])=>seat?.uid===state.uid);
    if(existingEntry){
      mySlot=existingEntry[0];claimedSlot=mySlot;
      await D.update(D.ref(db,roomPath(code,'seats/'+mySlot)),{name,avatar:state.profile.avatar,drink:currentDrink(),joinedAt:now,lastActiveAt:now,presenceEnabled:true});
    }else{
      state.firebaseStage='занятие места за столом';mySlot=await claimSeatSlot(code,{uid:state.uid,name,avatar:state.profile.avatar,drink:currentDrink(),isAI:false,joinedAt:now});claimedSlot=mySlot;
    }
    state.roomCode=code;state.seatKeys[state.uid]=mySlot;state.lastActivityAt=now;state.lastActivityWriteAt=now;save(STORE.room,code);
    if(emptySession){
      state.firebaseStage='повторная проверка участников';
      const freshSeats=(await D.get(D.ref(db,roomPath(code,'seats')))).val()||{};
      const freshMeta=(await D.get(D.ref(db,roomPath(code,'meta')))).val();
      const otherHumans=Object.values(freshSeats).some(seat=>seat?.uid&&seat.uid!==state.uid&&!seat.isAI);
      if(!otherHumans&&freshMeta?.status==='active'){state.seats=mapSeatSlots(freshSeats);state.firebaseStage='передача ведущего пустого стола';await resetEmptyRoomSession(code);}
    }
    state.firebaseStage='сохранение профиля';await saveProfileCloud();state.firebaseStage='подключение обновлений стола';subscribeRoom(code);closeModal('room-modal');notice('Вы за столом! Добро пожаловать.');
  }catch(e){
    if(code&&claimedSlot&&state.fb){const {D,db}=state.fb;await D.remove(D.ref(db,roomPath(code,'seats/'+claimedSlot))).catch(()=>{})}
    if(code&&state.presenceKey){await releasePresenceConnection(code).catch(()=>{});state.presenceKey=''}
    err.textContent=fbError(e);
  }
}
function subscribeRoom(code){
 for(const u of state.unsubs.splice(0))try{u()}catch{}
 state.roomMeta=null;state.seats={};state.seatKeys={};state.seatsReady=false;state.lastPruneAt=0;state.presence={};state.presenceReady=false;state.toast=null;state.toastAcks={};state.clink=null;state.music=null;state.localMusicMuted=false;state.roomCode=code;state.leavingRoom=false;save(STORE.room,code);
 listen(roomPath(code,'meta'),meta=>{if(!meta||meta.status!=='active'){if(state.roomCode===code&&!state.leavingRoom){notice('Застолье завершено. До новых встреч!');leaveLocalRoom('Застолье завершено. Чтобы вернуться, подключитесь к новому коду.')}return}state.roomMeta=meta;renderRoomState();scheduleIdleMonitor();syncRoomMusic(meta.music||null);syncFriendsFromRoom();migrateLegacyToastAudience();autoClinkAi();autoAckDeparted();if(state.seatsReady&&state.presenceReady)pruneStaleSeats().then(()=>claimOrphanedHost()).catch(e=>console.warn('Host recovery',e));});
 listen(roomPath(code,'seats'),seats=>{
  const hadOwn=!!state.seats?.[state.uid];state.seats=mapSeatSlots(seats||{});state.seatsReady=true;
  if(hadOwn&&!state.seats[state.uid]&&!state.leavingRoom){leaveLocalRoom('Ваше место освободилось из-за отсутствия активности. Чтобы вернуться, подключитесь по коду.');return}
  const own=state.seats[state.uid];if(own){const remoteLast=Number(own.lastActiveAt)||Number(own.joinedAt)||0;state.lastActivityAt=Math.max(state.lastActivityAt||0,remoteLast);scheduleIdleMonitor()}
  renderRoomState();syncFriendsFromRoom();migrateLegacyToastAudience();autoClinkAi();autoAckDeparted();
  if(state.presenceReady){pruneStaleSeats().then(()=>claimOrphanedHost()).catch(e=>console.warn('Presence cleanup',e))}
 });
 listen(roomPath(code,'presence'),presence=>{state.presence=presence||{};state.presenceReady=true;if(state.seatsReady)pruneStaleSeats().then(()=>claimOrphanedHost()).catch(e=>console.warn('Presence cleanup',e))});
 listen(roomPath(code,'toast/latest'),toast=>{state.toast=toast||null;renderTable();renderLatestToast();migrateLegacyToastAudience();autoClinkAi();autoAckDeparted()});
 listen(roomPath(code,'toast/acks'),acks=>{state.toastAcks=acks||{};renderTable()});
 listen(roomPath(code,'clink'),clink=>{if(clink&&(!state.clink||clink.seq!==state.clink.seq)){state.clink=clink;renderTable();if(state.sound)playClinkSound()}});
 if(state.fb){listen('buhariki/v1/profiles/'+state.uid+'/friends',friends=>{if(friends){state.profile.friends={...state.profile.friends,...friends};persistProfile();renderProfile()}})}
 setConnection('За столом',true);showApp();voiceController.preload().catch(error=>console.warn('Agora preload',error));renderVoiceControls();scheduleIdleMonitor();stopStalePrune();state.stalePruneTimer=setInterval(()=>{if(state.roomCode&&document.visibilityState!=='hidden')pruneStaleSeats().then(()=>claimOrphanedHost()).catch(e=>console.warn('Periodic presence cleanup',e))},30000);
}
function renderRoomState(){const count=Object.keys(state.seats||{}).length;const host=isHost();$('#room-status-text').textContent=count===1?'Ждём друзей':`За столом ${count} ${count===2?'человека':count<5?'человека':'человек'}`;$('#room-code-display').classList.remove('hidden');$('#room-code-value').textContent=state.roomCode||'000';$('#table-empty').classList.toggle('hidden',count>0);$('#clink-button').disabled=count<2;$('#add-ai-table').disabled=!host||count>=6||!!state.seats['ai-buharik'];$('#table-hint').textContent=count===1?'Стол готов — отправь код друзьям.':count===6?'Все места заняты. Самое время чокнуться!':count<1?'Отправь код друзьям — они смогут занять свободные места.':'Все на месте? Можно чокнуться или предложить тост.';if(count===1){$('#table-empty').classList.add('hidden')}else if(count>1){$('#table-empty').classList.add('hidden')}renderTable();renderVoiceControls();}
function seatPositions(n){
 // Participant plaques align with the six leather chairs around the full illustrated room scene.
 const layouts={
  1:[[50,90]],
  2:[[15,30],[85,30]],
  3:[[15,30],[85,30],[50,90]],
  4:[[15,30],[85,30],[15,84],[85,84]],
  5:[[50,27],[15,30],[85,30],[15,84],[85,84]],
  6:[[50,27],[15,30],[85,30],[15,84],[85,84],[50,90]]
 };
 return layouts[Math.min(6,Math.max(1,n))]||layouts[6];
}
function placeSettingSvg(){return `<svg class="place-setting-art" viewBox="0 0 112 62" aria-hidden="true"><defs><linearGradient id="plateGold" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fffef6"/><stop offset=".72" stop-color="#e7dcc4"/><stop offset="1" stop-color="#c8b48d"/></linearGradient><linearGradient id="steel" x1="0" x2="1"><stop stop-color="#7c7569"/><stop offset=".45" stop-color="#fff7e6"/><stop offset="1" stop-color="#837967"/></linearGradient></defs><ellipse cx="56" cy="33" rx="29" ry="20" fill="#5c341e" opacity=".24"/><ellipse cx="56" cy="29" rx="29" ry="19" fill="url(#plateGold)" stroke="#b28b4c" stroke-width="2.2"/><ellipse cx="56" cy="29" rx="23" ry="14" fill="none" stroke="#d2bd91" stroke-width="1.2"/><path d="M13 9v43m-6-43v17m6-17v17m6-17v17m-6 0v26" fill="none" stroke="url(#steel)" stroke-width="2.4" stroke-linecap="round"/><path d="M98 9c-2 9-4 14-4 19v24m4-43c2 9 4 14 4 19v24" fill="none" stroke="url(#steel)" stroke-width="2.8" stroke-linecap="round"/><path d="M94 28h8" stroke="#8d8068" stroke-width="1.5"/></svg>`}

function toastAudience(){
 if(!state.toast?.at)return [];
 const audience=state.toast.audience;
 if(audience&&typeof audience==='object')return Object.keys(audience).filter(uid=>audience[uid]===true);
 const at=Number(state.toast.at)||0;
 return Object.entries(state.seats||{}).filter(([,seat])=>!seat.joinedAt||Number(seat.joinedAt)<=at).map(([uid])=>uid);
}
function toastIsComplete(){
 if(!state.toast?.at)return false;
 const at=Number(state.toast.at),audience=toastAudience();
 return audience.length>0&&audience.every(uid=>Number(state.toastAcks[uid])===at);
}
async function autoClinkAi(){
 if(!isHost()||!state.toast?.at||!state.fb)return;
 const at=Number(state.toast.at),audience=toastAudience();
 if(!audience.includes('ai-buharik')||!state.seats['ai-buharik'])return;
 if(Number(state.toastAcks['ai-buharik'])===at)return;
 try{const {D,db}=state.fb;await D.set(D.ref(db,roomPath(state.roomCode,'toast/acks/ai-buharik')),at)}catch(e){console.warn('AI clink acknowledgement',e)}
}
async function migrateLegacyToastAudience(){
 if(!isHost()||!state.seatsReady||!state.toast?.at||state.toast.audience||!state.fb||state.migratingToastAudience)return;
 const at=Number(state.toast.at),audience=Object.fromEntries(Object.entries(state.seats||{}).filter(([,seat])=>!seat.joinedAt||Number(seat.joinedAt)<=at).map(([uid])=>[uid,true]));
 if(!Object.keys(audience).length)return;
 state.migratingToastAudience=true;
 try{const {D,db}=state.fb;await D.update(D.ref(db,roomPath(state.roomCode,'toast/latest')),{audience})}catch(e){console.warn('Legacy toast audience migration',e)}finally{state.migratingToastAudience=false}
}
async function autoAckDeparted(){
 if(!isHost()||!state.seatsReady||!state.toast?.at||!state.fb)return;
 const at=Number(state.toast.at),audience=toastAudience(),active=new Set(Object.keys(state.seats||{}));
 const {D,db}=state.fb;
 for(const uid of audience){
  if(active.has(uid)||Number(state.toastAcks[uid])===at)continue;
  try{await D.set(D.ref(db,roomPath(state.roomCode,'toast/acks/'+uid)),at)}catch(e){console.warn('Departed participant toast acknowledgement',uid,e)}
 }
}
function renderVideoTiles(){
 const layer=$('#video-layer');if(!layer)return;
 const seats=Object.values(state.seats||{}).filter(seat=>seat&&!seat.isAI).sort((a,b)=>Number(String(state.seatKeys[a.uid]||'seat0').replace('seat',''))-Number(String(state.seatKeys[b.uid]||'seat0').replace('seat',''))).slice(0,6);
 const positions=[[0,0],[1,0],[0,1],[1,1],[2,0],[2,1]];
 const existing=new Map([...layer.children].map(node=>[node.dataset.uid,node]));
 seats.forEach((seat,index)=>{
  const uid=String(seat.uid);let tile=existing.get(uid);
  if(!tile){tile=document.createElement('div');tile.className='video-tile';tile.dataset.uid=uid;tile.innerHTML='<div class="video-feed"></div><div class="video-placeholder"><img alt=""><span></span></div><div class="video-name"></div>';layer.append(tile)}
  existing.delete(uid);
  tile.className='video-tile video-pos-'+index;
  tile.querySelector('.video-placeholder img').src=safeImage(seat.avatar||'assets/avatars/male-01.webp');
  tile.querySelector('.video-placeholder span').textContent=seat.name||'Гость';
  tile.querySelector('.video-name').textContent=seat.name||'Гость';
  const track=state.videoTracks.get(uid),feed=tile.querySelector('.video-feed');
  tile.classList.toggle('has-video',!!track);
  if(track&&feed.dataset.playing!=='yes'){feed.dataset.playing='yes';try{track.play(feed)}catch(error){console.warn('Agora video render',error)}}
  if(!track){feed.dataset.playing='';feed.innerHTML=''}
 });
 for(const node of existing.values())node.remove();
}

function renderTable(){
 const seats=Object.values(state.seats||{}).filter(Boolean).sort((a,b)=>Number(String(state.seatKeys[a.uid]||'seat0').replace('seat',''))-Number(String(state.seatKeys[b.uid]||'seat0').replace('seat',''))),layer=$('#seat-layer');
 layer.innerHTML='';$('#table-stage').dataset.count=String(seats.length||0);renderVideoTiles();
 const positions=seatPositions(seats.length);
 seats.forEach((seat,i)=>{
  const pos=positions[i]||[50,84];
  const storedDrink=seat.drink||currentDrink();
  // Convert older room records that stored remote product URLs to the current local packshot.
  const drink=allDrinks().find(d=>d.id===storedDrink.id)||((!storedDrink.custom&&storedDrink.photo&&!String(storedDrink.photo).startsWith('assets/drinks/'))?currentDrink():storedDrink);
  const avatar=safeImage(seat.avatar||'assets/avatars/male-01.webp');
  const audience=toastAudience(),isInAudience=!!(state.toast?.at&&audience.includes(seat.uid));
  const acked=!!(isInAudience&&Number(state.toastAcks[seat.uid])===Number(state.toast.at));
  const recentClink=state.clink&&state.clink.uid===seat.uid&&(Date.now()+state.serverOffset)-(state.clink.at||Date.now())<2400;
  const bottleMarkup=bottleImageMarkup(drink,'small');
  const card=document.createElement('div');
  card.className='seat-card'+((acked||recentClink)?' clinking':'');
  if(state.voiceSpeakers?.has(String(seat.uid)))card.classList.add('speaking');
  card.style.left=pos[0]+'%';card.style.top=pos[1]+'%';card.dataset.uid=seat.uid;
  card.innerHTML=`<div class="seat-panel"><div class="seat-avatar-wrap"><img class="seat-avatar" src="${esc(avatar)}" alt=""><span class="seat-glass">${glassSvg(drink)}</span></div><div class="seat-info"><div class="seat-product-bottle">${bottleMarkup?`<span class="seat-bottle">${bottleMarkup}</span>`:''}</div><div class="seat-drink">${esc(drink.name||'Напиток')}</div></div><div class="seat-label">${esc(seat.name||'Гость')}${seat.isAI?' ✦':''}</div></div>`;
  layer.append(card);
 });
 if(seats.length===1||seats.length===3||seats.length===6){const extraSetting=document.createElement('div');extraSetting.className='seat-extra-setting';extraSetting.innerHTML=placeSettingSvg();layer.append(extraSetting)}
 const toast=$('#table-toast'),toastVisible=!!(state.toast?.text&&!toastIsComplete());
 if(toastVisible){toast.innerHTML=`<span>${esc(state.toast.text)}</span><small>— ${esc(state.toast.name||'Гость')}</small><em>Чокнитесь, чтобы закрыть тост</em>`;toast.classList.remove('hidden')}else toast.classList.add('hidden');
 if(!state.roomCode){$('#room-code-display').classList.add('hidden');$('#room-status-text').textContent='Пока никого нет за столом';$('#table-empty').classList.remove('hidden');$('#table-empty h2').textContent='Стол накрыт!';$('#table-empty p').textContent='Осталось собрать друзей.';$('#table-empty .compact-actions').classList.remove('hidden')}
 const audience=toastAudience(),inAudience=!!(state.toast?.at&&audience.includes(state.uid));
 const myAck=!!(inAudience&&Number(state.toastAcks[state.uid])===Number(state.toast.at));
 $('#clink-button').disabled=seats.length<2||!!(state.toast?.at&&(!inAudience||myAck));
 $('#clink-button').innerHTML=myAck?'✓ Вы уже чокнулись':(!inAudience&&state.toast?.at?'Тост был до вашего прихода':'<span>🥃</span> Чокнуться!');
 if(state.toast?.at&&!inAudience)$('#table-hint').textContent='Этот тост прозвучал до вашего прихода — присоединяйтесь к разговору.';
 else if(state.toast?.at&&myAck)$('#table-hint').textContent='Вы уже чокнулись. Ждём остальных участников, которые были за столом при тосте.';
 else if(state.toast?.at)$('#table-hint').textContent='Нажмите «Чокнуться», чтобы поддержать тост.';
 if(state.clink&&(Date.now()+state.serverOffset)-(state.clink.at||0)<2200){setTimeout(()=>{if(state.clink)renderTable()},2300)}
 renderVoiceControls();
}

async function syncFriendsFromRoom(){if(!inRoom())return;const others=Object.values(state.seats).filter(s=>s.uid&&s.uid!==state.uid&&!s.isAI);for(const s of others){const existing=state.profile.friends[s.uid]||{};const f={uid:s.uid,name:s.name||'Собутыльник',avatar:s.avatar||'',alias:existing.alias||s.name||'Собутыльник'};state.profile.friends[s.uid]=f;saveFriend(f).catch(()=>{})}renderProfile()}
async function updateMySeat(){if(!inRoom())return;const {D,db}=state.fb;const slot=state.seatKeys[state.uid];if(!slot)return;await D.update(D.ref(db,roomPath(state.roomCode,'seats/'+slot)),{name:state.profile.name,avatar:state.profile.avatar,drink:currentDrink(),lastActiveAt:serverNow(),presenceEnabled:true});markRoomActivity(true)}
async function selectDrink(id){const d=allDrinks().find(x=>x.id===id);if(!d)return;state.profile.drinkId=id;persistProfile();renderDrinks();try{if(state.fb)await saveProfileCloud();if(inRoom())await updateMySeat();notice('Напиток выбран. Бокал обновлён!')}catch(e){notice(fbError(e))}}
function renderDrinks(){
 const catalog=allDrinks().filter(d=>(!!d.photo||!!d.custom)&&!state.unavailableDrinks.has(d.id));
 const cats=['Все',...new Set(catalog.map(d=>d.cat))];
 $('#drink-categories').innerHTML=cats.map(c=>`<button class="category-chip ${state.category===c?'active':''}" data-category="${esc(c)}" type="button">${esc(c)}</button>`).join('');
 const drinks=catalog.filter(d=>state.category==='Все'||d.cat===state.category);
 $('#drink-grid').innerHTML=drinks.map(d=>`<button class="drink-card ${state.profile.drinkId===d.id?'selected':''}" data-drink="${esc(d.id)}" data-drink-category="${esc(d.cat)}" type="button">${state.profile.drinkId===d.id?'<span class="drink-selected-mark">✓</span>':''}<span class="drink-bottle-frame">${bottleImageMarkup(d,'grid')}</span><span class="drink-name">${esc(d.name)}</span><span class="drink-category">${esc(d.cat)}</span></button>`).join('');
 $('#drink-selection-note').textContent=`Сейчас выбран: ${currentDrink().name}.`;
}
function renderProfile(){
 const p=state.profile;$('#profile-avatar').src=safeImage(p.avatar);$('#profile-name').value=p.name||'';
 const drink=currentDrink();$('#profile-drink-name').textContent=drink.name;$('#profile-drink-brand').textContent=drink.brand||drink.cat;
 $('#profile-drink-picture').innerHTML=bottleImageMarkup(drink,'small');
 const friends=Object.values(p.friends||{});$('#friends-count').textContent=friends.length;
 $('#friends-list').innerHTML=friends.length?friends.map(f=>`<div class="friend-row"><img src="${esc(safeImage(f.avatar))}" alt=""><div class="friend-row-main"><strong>${esc(f.alias||f.name||'Собутыльник')}</strong><small>${f.uid==='ai-buharik'?'Виртуальный собеседник':'Ваш собутыльник'}</small></div><div class="friend-row-actions"><button class="mini-action" data-dm="${esc(f.uid)}" type="button">Написать</button><button class="mini-action" data-rename="${esc(f.uid)}" type="button">✎</button></div></div>`).join(''):'<div class="empty-friends">Пока список пуст. После первой встречи здесь появятся новые знакомые.</div>';
 renderAvatarOptions();
}

function renderAvatarOptions(){for(const kind of ['male','female']){$('#'+kind+'-avatars').innerHTML=Array.from({length:10},(_,i)=>{const id=`${kind}-${String(i+1).padStart(2,'0')}`,src=`assets/avatars/${id}.webp`;return `<button class="avatar-option ${state.profile.avatarId===id?'selected':''}" data-avatar="${id}" type="button" aria-label="Аватар ${i+1}"><img src="${src}" alt=""></button>`}).join('')}}
async function saveProfile(){const name=$('#profile-name').value.trim().slice(0,28);if(!name){notice('Напиши, как тебя представить друзьям.');return}state.profile.name=name;try{await saveProfileCloud();await updateMySeat();renderProfile();notice('Профиль сохранён.')}catch(e){persistProfile();notice(fbError(e))}}
async function uploadProfilePhoto(file){if(!file)return;try{const url=await uploadFile(file);state.profile.avatar=url;state.profile.avatarId='custom';persistProfile();if(state.fb)await saveProfileCloud();await updateMySeat();renderProfile();renderTable();notice(state.fb?'Фото сохранено и синхронизировано.':'Фото сохранено на этом устройстве; при следующем подключении оно синхронизируется.')}catch(e){notice(fbError(e))}}
function fileAsDataUrl(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
async function addCustomDrink(form){const fd=new FormData(form);const name=String(fd.get('name')||'').trim();if(!name)throw new Error('Укажи название напитка.');const file=fd.get('photo');let photo='';if(file&&file.size)photo=await uploadFile(file);const id='custom-'+Date.now();const drink={id,name,brand:'Мой напиток',cat:String(fd.get('category')||'Своё'),glass:String(fd.get('glass')||'tumbler'),color:safeColor(String(fd.get('color')||'#c68a32')),emoji:'🍾',photo};state.customDrinks.push(drink);save(STORE.customDrinks,state.customDrinks);if(state.fb)await saveProfileCloud();closeModal('custom-drink-modal');form.reset();await selectDrink(id);notice('Твой напиток добавлен в барную карту.')}
async function publishToast(text){
 markRoomActivity(true);
 text=String(text||'').trim();
 if(!text){notice('Напиши тост или нажми «Сгенерить».');return}
 if(!inRoom()){notice('Сначала создай застолье или присоединись к друзьям.');return}
 try{
  const {D,db}=state.fb;
  const audience=Object.fromEntries(Object.keys(state.seats||{}).map(uid=>[uid,true]));
  await D.set(D.ref(db,roomPath(state.roomCode,'toast/latest')),{uid:state.uid,name:state.profile.name,avatar:state.profile.avatar,text,audience,at:D.serverTimestamp()});
  state.toastAcks={};
  $('#toast-text').value='';
  setSection('table');
  notice('Тост прозвучал! Возвращаемся к столу.');
 }catch(e){notice(fbError(e))}
}
async function sendToast(){await publishToast($('#toast-text').value)}
async function generateToast(){const text=TOASTS[Math.floor(Math.random()*TOASTS.length)];$('#toast-text').value=text;await publishToast(text)}
function renderLatestToast(){const t=state.toast;$('#last-toast-text').textContent=t?.text||'Здесь появятся добрые слова, которыми поделятся за вашим столом.';$('#last-toast-author').textContent=t?.name?'Предложил(а): '+t.name:''}
async function clink(){
 markRoomActivity(true);
 if(!inRoom())return notice('Сначала соберёмся за общим столом.');
 if(Object.keys(state.seats).length<2)return notice('Нужно хотя бы двое за столом.');
 try{
  const {D,db}=state.fb;
  if(state.toast?.at){
   const at=Number(state.toast.at),audience=toastAudience();
   if(!audience.includes(state.uid))return notice('Этот тост прозвучал до вашего прихода — просто присоединяйтесь к разговору.');
   if(Number(state.toastAcks[state.uid])===at)return notice('Ты уже чокнулся. Ждём остальных.');
   await D.set(D.ref(db,roomPath(state.roomCode,'toast/acks/'+state.uid)),at);
  }
  const r=D.ref(db,roomPath(state.roomCode,'clink'));
  await D.runTransaction(r,old=>({seq:(old?.seq||0)+1,uid:state.uid,at:Date.now()+state.serverOffset}),{applyLocally:false});
 }catch(e){notice(fbError(e))}
}
function playClinkSound(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C(),now=ctx.currentTime;[880,1320].forEach((hz,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.13,now+.012);g.gain.exponentialRampToValueAtTime(.0001,now+.7+i*.08);o.connect(g).connect(ctx.destination);o.start(now);o.stop(now+.8)});setTimeout(()=>ctx.close(),1000)}catch{}}
async function addAiFriend(){const f={uid:'ai-buharik',name:'Бухарик AI',alias:'Бухарик AI',avatar:'assets/ai-avatar.svg',isAI:true};state.profile.friends['ai-buharik']=f;persistProfile();await saveFriend(f).catch(()=>{});renderProfile();notice('Бухарик AI добавлен в собутыльники!')}
async function addAiToTable(){
  markRoomActivity(true);
  if(!isHost())return notice('Позвать ИИ может создатель застолья.');
  if(Object.keys(state.seats).length>=6)return notice('За столом уже шесть мест.');
  if(state.seats['ai-buharik'])return notice('Бухарик AI уже с нами.');
  try{
    const aiSlot=await claimSeatSlot(state.roomCode,{uid:'ai-buharik',name:'Бухарик AI',avatar:'assets/ai-avatar.svg',drink:{id:'ai-tea',name:'Чай',brand:'Виртуальный',glass:'tumbler',color:'#b8782d',emoji:'🍵'},isAI:true,joinedAt:Date.now()+state.serverOffset});
    state.seatKeys['ai-buharik']=aiSlot;await addAiFriend();notice('Бухарик AI занял место за столом.');
  }catch(e){notice(fbError(e))}
}
async function transferRoomHost(code,next){
 const {D,db}=state.fb;
 await D.update(D.ref(db),{
  [`buhariki/v1/activeCodes/${code}/hostUid`]:next.uid,
  [roomPath(code,'meta/hostUid')]:next.uid,
  [roomPath(code,'meta/hostName')]:next.name||'Гость'
 });
}
async function closeEmptyRoom(code){
 const {D,db}=state.fb;
 await D.update(D.ref(db,roomPath(code,'meta')),{status:'closed',closedAt:D.serverTimestamp()});
 await D.remove(D.ref(db,roomPath(code)));
 await D.remove(D.ref(db,`buhariki/v1/activeCodes/${code}`));
}
async function leaveRoom(options={}){
 if(!state.roomCode)return;
 const reason=options.reason||'manual',code=state.roomCode;
 state.leavingRoom=true;
 stopIdleMonitor();stopStalePrune();stopVoiceHeartbeat();
 await voiceController.leave({silent:true});
 let finalMessage=reason==='idle'?'15 минут без активности — вы автоматически покинули застолье.':'Вы покинули застолье.';
 try{
  if(state.fb){
   const {D,db}=state.fb;
   try{const metaSnap=await D.get(D.ref(db,roomPath(code,'meta')));if(metaSnap.exists())state.roomMeta=metaSnap.val()}catch{}
   await releasePresenceConnection(code);
   const ownPresence=(await D.get(D.ref(db,roomPath(code,`presence/${state.uid}`)))).val()||{};
   const otherConnections=Object.keys(ownPresence).length>0;
   if(!otherConnections){
    let rawSeats=(await D.get(D.ref(db,roomPath(code,'seats')))).val()||{};
    const presence=(await D.get(D.ref(db,roomPath(code,'presence')))).val()||{};
    await pruneStaleSeats(code,rawSeats,presence,true);
    rawSeats=(await D.get(D.ref(db,roomPath(code,'seats')))).val()||{};state.seats=mapSeatSlots(rawSeats);
    const ownEntry=Object.entries(rawSeats).find(([,seat])=>seat?.uid===state.uid);
    if(ownEntry){
     const remaining=Object.values(rawSeats).filter(seat=>seat?.uid!==state.uid&&!seat?.isAI);
     let meta=(await D.get(D.ref(db,roomPath(code,'meta')))).val()||state.roomMeta;
     const hostIsSeated=Object.values(rawSeats).some(seat=>seat?.uid===meta.hostUid&&!seat?.isAI);
     if(meta.hostUid!==state.uid&&!hostIsSeated){
      await claimOrphanedHost();
      meta=(await D.get(D.ref(db,roomPath(code,'meta')))).val()||meta;
     }
     if(meta.hostUid===state.uid){
      const next=remaining.sort((a,b)=>(a.joinedAt||0)-(b.joinedAt||0))[0];
      if(next)await transferRoomHost(code,next);
      else{await closeEmptyRoom(code);}
     }
     const currentSeats=(await D.get(D.ref(db,roomPath(code,'seats')))).val()||{};
     const currentOwn=Object.entries(currentSeats).find(([,seat])=>seat?.uid===state.uid);
     if(currentOwn)await D.remove(D.ref(db,roomPath(code,'seats/'+currentOwn[0])));
    }
   }
  }
 }catch(e){console.warn('Leave room cleanup',e);finalMessage+=' Не все данные удалось очистить из-за потери связи.'}
 leaveLocalRoom(finalMessage);
}
function leaveLocalRoom(message='Вы покинули застолье.'){
 const oldCode=state.roomCode;
 stopIdleMonitor();stopStalePrune();stopVoiceHeartbeat();
 if(oldCode&&state.presenceKey)releasePresenceConnection(oldCode).catch(()=>{});
 voiceController.leave({silent:true}).catch(()=>{});
 for(const u of state.unsubs.splice(0))try{u()}catch{}
 $('#shared-audio').pause();state.music=null;state.localMusicMuted=false;
 if(state.chatUnsub){state.chatUnsub();state.chatUnsub=null}
 state.chatMessages=[];state.chatPeer=null;state.chatMode='public';state.roomCode='';state.roomMeta=null;state.seats={};state.seatKeys={};state.seatsReady=false;state.lastPruneAt=0;state.presence={};state.presenceReady=false;state.presenceKey='';state.lastActivityAt=0;state.lastActivityWriteAt=0;state.lastPruneAt=0;state.toast=null;state.toastAcks={};state.clink=null;state.music=null;state.leavingRoom=false;state.hostRecoveryInFlight=false;
 save(STORE.room,'');
 try{const url=new URL(location.href);url.searchParams.delete('room');history.replaceState({},'',url.pathname+url.search+url.hash)}catch{}
 setConnection('Не за столом',false);$('#room-code-display').classList.add('hidden');state.section='table';showWelcome();renderTable();notice(message);
}
async function invite(){if(!state.roomCode)return showRoomModal('create');const link=location.origin+location.pathname+'?room='+state.roomCode;try{await navigator.clipboard.writeText(`Присоединяйся к Бухарикам! Код: ${state.roomCode}\n${link}`);notice('Приглашение скопировано.')}catch{showRoomModal('waiting')}}
function pairPath(peer){const a=[state.uid,peer].sort();return `buhariki/v1/directMessages/${a[0]}/${a[1]}`}
function openChat(peer=null){state.chatMode=peer?'private':'public';state.chatPeer=peer;$('#chat-modal-title').textContent=peer?(state.profile.friends[peer]?.alias||state.profile.friends[peer]?.name||'Личное сообщение'):'Наш разговор';openModal('chat-modal');subscribeChat();}
function subscribeChat(){if(state.chatUnsub){state.chatUnsub();state.chatUnsub=null}const sw=$('#chat-switch');sw.innerHTML=`<button class="chat-switch-button ${state.chatMode==='public'?'active':''}" data-chat="public" type="button">Общий чат</button>`;if(state.chatMode==='private'){const f=state.profile.friends[state.chatPeer]||{};sw.innerHTML+=`<button class="chat-switch-button active" data-chat="private" type="button">${esc(f.alias||f.name||'Личное')}</button>`}else{Object.values(state.seats).filter(s=>s.uid&&s.uid!==state.uid&&!s.isAI).forEach(s=>{sw.innerHTML+=`<button class="chat-switch-button" data-dm="${esc(s.uid)}" type="button">${esc(s.name)}</button>`})}if(state.chatMode==='public'){if(!inRoom()){state.chatMessages=[];renderChatMessages();return}const {D,db}=state.fb;state.chatUnsub=D.onValue(D.ref(db,roomPath(state.roomCode,'messages/public')),snap=>{state.chatMessages=Object.values(snap.val()||{}).sort((a,b)=>(a.at||0)-(b.at||0)).slice(-100);renderChatMessages()})}else if(state.chatPeer==='ai-buharik'){state.chatMessages=load(STORE.aiChat,[]);renderChatMessages()}else if(state.fb){const {D,db}=state.fb;state.chatUnsub=D.onValue(D.ref(db,pairPath(state.chatPeer)),snap=>{state.chatMessages=Object.values(snap.val()||{}).sort((a,b)=>(a.at||0)-(b.at||0)).slice(-100);renderChatMessages()})}else{state.chatMessages=[];renderChatMessages()}}
function renderChatMessages(){const box=$('#chat-messages');box.innerHTML=state.chatMessages.length?state.chatMessages.map(m=>`<div class="chat-message ${m.uid===state.uid&&m.name!=='Бухарик AI'?'mine':''}"><strong>${esc(m.name||'Гость')}</strong><p>${esc(m.text)}</p><time>${m.at?new Date(m.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):''}</time></div>`).join(''):'<div class="empty-friends">Здесь пока тихо. Начни разговор первым!</div>';box.scrollTop=box.scrollHeight}
async function sendMessage(text){text=text.trim();if(!text)return;markRoomActivity(true);if(state.chatMode==='public'){if(!inRoom())return notice('Для общего чата нужно быть за столом.');const {D,db}=state.fb;await D.push(D.ref(db,roomPath(state.roomCode,'messages/public')),{uid:state.uid,name:state.profile.name,text,at:D.serverTimestamp()});if(state.seats['ai-buharik'])maybeAiReply(text)}else if(state.chatPeer==='ai-buharik'){const msgs=load(STORE.aiChat,[]);msgs.push({uid:state.uid,name:state.profile.name,text,at:Date.now()});save(STORE.aiChat,msgs);state.chatMessages=msgs;renderChatMessages();setTimeout(()=>{const reply={uid:'ai-buharik',name:'Бухарик AI',text:aiReply(text),at:Date.now()};const next=load(STORE.aiChat,[]);next.push(reply);save(STORE.aiChat,next);if(state.chatPeer==='ai-buharik'){state.chatMessages=next;renderChatMessages()}},850)}else{if(!state.fb){await ensureFirebase();subscribeChat()}const {D,db}=state.fb;await D.push(D.ref(db,pairPath(state.chatPeer)),{uid:state.uid,name:state.profile.name,text,at:D.serverTimestamp()})}}
function aiReply(text){const t=text.toLowerCase();if(t.includes('тост'))return 'За дружбу, которая не боится ни расстояний, ни обновлений!';if(t.includes('как дела')||t.includes('как ты'))return 'У меня всё виртуально прекрасно. А у вас, судя по компании, вечер удался!';if(t.includes('?'))return 'Интересный вопрос. Предлагаю не торопиться с ответом и сначала выслушать всех за столом.';return AI_LINES[Math.floor(Math.random()*AI_LINES.length)]}
function maybeAiReply(text){setTimeout(async()=>{if(!inRoom()||!state.seats['ai-buharik'])return;try{const {D,db}=state.fb;await D.push(D.ref(db,roomPath(state.roomCode,'messages/public')),{uid:'ai-buharik',name:'Бухарик AI',text:aiReply(text),at:D.serverTimestamp()})}catch{}},1200)}
function renameFriend(uid){const f=state.profile.friends[uid];if(!f)return;const alias=prompt('Как будем называть этого собутыльника в твоём списке?',f.alias||f.name||'');if(alias===null)return;f.alias=alias.trim()||f.name;saveFriend(f).catch(()=>{});renderProfile();notice('Имя в твоём списке изменено.')}
function renderMusic(){const tracks=state.tracks;$('#music-empty').classList.toggle('hidden',tracks.length>0);$('#music-track-list').innerHTML=tracks.map((t,i)=>`<button class="music-track" data-track="${i}" type="button"><span>💿</span><span><strong>${esc(t.title)}</strong><small>${i===state.selectedTrack?'Выбрано для воспроизведения':'Музыкальная полка'}</small></span></button>`).join('');const t=tracks[state.selectedTrack];if(t){$('#music-track-title').textContent=t.title;$('#music-track-subtitle').textContent='Композиция из вашей музыкальной полки.'}else{$('#music-track-title').textContent='Пока пластинка ждёт';$('#music-track-subtitle').textContent='Позже добавим сюда ваши любимые композиции.'}}
async function playTrack(index){if(!state.tracks.length)return notice('Сначала добавим музыку в музыкальную полку.');if(inRoom()&&!isHost())return notice('Общую музыку переключает ведущий застолья.');state.selectedTrack=(index+state.tracks.length)%state.tracks.length;const track=state.tracks[state.selectedTrack],audio=$('#shared-audio');audio.src=track.url;audio.volume=Number($('#music-volume').value);try{await audio.play();state.localPlaying=true;$('.vinyl')?.classList.add('playing');$('#music-play').textContent='Ⅱ';if(inRoom()&&isHost()){const {D,db}=state.fb;await D.update(D.ref(db,roomPath(state.roomCode,'meta/music')),{trackUrl:track.url,title:track.title,playing:true,startedAt:Date.now()+state.serverOffset,by:state.uid})}renderMusic()}catch(e){notice('Браузер не разрешил воспроизведение. Нажми ещё раз.') }}
async function toggleMusic(){const audio=$('#shared-audio');if(inRoom()&&!isHost()){if(audio.paused){if(!state.music?.trackUrl)return notice('Ведущий ещё не включил музыку.');state.localMusicMuted=false;const elapsed=Math.max(0,((Date.now()+state.serverOffset)-(state.music.startedAt||Date.now()))/1000);if(audio.src!==state.music.trackUrl)audio.src=state.music.trackUrl;audio.currentTime=elapsed;try{await audio.play();$('#music-play').textContent='Ⅱ';$('.vinyl')?.classList.add('playing')}catch{notice('Нажми ещё раз, чтобы разрешить звук.')}}else{state.localMusicMuted=true;audio.pause();$('#music-play').textContent='▶';$('.vinyl')?.classList.remove('playing')}return}if(audio.paused){if(!audio.src)return playTrack(state.selectedTrack);await audio.play();state.localPlaying=true;$('#music-play').textContent='Ⅱ';$('.vinyl')?.classList.add('playing');if(inRoom()&&isHost()){const {D,db}=state.fb;await D.update(D.ref(db,roomPath(state.roomCode,'meta/music')),{playing:true,startedAt:Date.now()+state.serverOffset,by:state.uid})}}else{audio.pause();state.localPlaying=false;$('#music-play').textContent='▶';$('.vinyl')?.classList.remove('playing');if(inRoom()&&isHost()){const {D,db}=state.fb;await D.update(D.ref(db,roomPath(state.roomCode,'meta/music')),{playing:false,by:state.uid})}}}
function syncRoomMusic(music){state.music=music;if(!music?.trackUrl)return;const audio=$('#shared-audio');if(inRoom()&&!isHost()&&state.localMusicMuted)return;if(audio.src!==music.trackUrl)audio.src=music.trackUrl;if(music.playing){const elapsed=Math.max(0,((Date.now()+state.serverOffset)-(music.startedAt||Date.now()))/1000);if(Math.abs(audio.currentTime-elapsed)>2)audio.currentTime=elapsed;audio.play().then(()=>{$('#music-play').textContent='Ⅱ';$('.vinyl')?.classList.add('playing')}).catch(()=>notice('Нажми воспроизведение, чтобы разрешить звук.'))}else{audio.pause();state.localMusicMuted=false;$('#music-play').textContent='▶';$('.vinyl')?.classList.remove('playing')}if(music.title)$('#music-track-title').textContent=music.title}
function showProfilePhotoPicker(){$('#profile-photo-input').click()}
function updateVoiceSpeakerCards(){
 $$('.seat-card').forEach(card=>card.classList.toggle('speaking',state.voiceSpeakers.has(String(card.dataset.uid))));
}
function renderVoiceControls(){
 const panel=$('#voice-panel');if(!panel)return;
 const activeRoom=inRoom();panel.classList.toggle('hidden',!activeRoom);
 const voice=state.voice||{};
 const status=$('#voice-status-text'),detail=$('#voice-status-detail'),dot=$('#voice-status-dot');
 const join=$('#voice-join'),mute=$('#voice-mute'),leave=$('#voice-leave'),video=$('#video-toggle'),cameraSwitch=$('#video-switch');
 if(!activeRoom){join.disabled=true;mute.disabled=true;leave.disabled=true;video.disabled=true;cameraSwitch.disabled=true;return}
 const labels={
  idle:['Голосовой чат выключен','Подключитесь, чтобы разговаривать с участниками.'],
  loading:['Загружаем голосовой модуль…','Это делается один раз на устройстве.'],
  joining:['Подключаемся к голосу…','Разрешите доступ к микрофону, если браузер спросит.'],
  ready:['Голосовой модуль готов','Можно подключаться к разговору.'],
  'ready-retry':['Голосовой модуль готов','Нажмите «Подключить голос» ещё раз, чтобы включить микрофон.'],
  connected:['Голосовой чат подключён',`В голосе сейчас: ${voice.participantCount||1}`],
  reconnecting:['Восстанавливаем связь…','Пока не закрывайте приложение.'],
  warning:['Проблема с голосовой связью',voice.message||'Попробуйте переподключиться.'],
  autoplay:['Нужно разрешить воспроизведение звука',voice.message||'Коснитесь экрана и проверьте звук.'],
  unavailable:['Голосовой модуль пока недоступен',voice.message||'Проверьте интернет и повторите.'],
  error:['Не удалось подключить голос',voice.message||'Попробуйте ещё раз.']
 };
 const [title,description]=labels[voice.status]||labels.idle;
 status.textContent=title;detail.textContent=voice.message&&['warning','autoplay','unavailable','error'].includes(voice.status)?voice.message:description;
 dot.classList.toggle('connected',!!voice.connected);dot.classList.toggle('busy',!!voice.joining||voice.status==='reconnecting');
 join.disabled=!!voice.joining||!!voice.connected;join.textContent=voice.joining?'Подключаемся…':'Подключить голос';join.dataset.short=voice.joining?'Ждём…':'Голос +';join.setAttribute('aria-label',join.textContent);
 mute.disabled=!voice.connected;mute.textContent=voice.muted?'Включить микрофон':'Выключить микрофон';mute.dataset.short=voice.muted?'Звук +':'Микрофон';mute.setAttribute('aria-label',mute.textContent);
 leave.disabled=!voice.connected&&!voice.joining;
 video.disabled=!!voice.joining;video.textContent=voice.cameraEnabled?'Выключить камеру':'Включить камеру';video.dataset.short=voice.cameraEnabled?'Стоп':'Камера';video.setAttribute('aria-label',video.textContent);video.title=voice.cameraEnabled?'Выключить видеопоток':'Включить видеосвязь';
 cameraSwitch.disabled=!voice.connected||!voice.cameraEnabled;cameraSwitch.dataset.short='↻';cameraSwitch.setAttribute('aria-label','Переключить камеру');leave.dataset.short='Выйти';leave.setAttribute('aria-label','Отключиться');
}
function voiceErrorText(error){
 const name=error?.name||'',code=error?.code||'',message=error?.message||'';
 if(name==='NotAllowedError'||name==='PermissionDeniedError'||/PERMISSION_DENIED|NOT_ALLOWED/i.test(code+' '+message))return 'Браузер не разрешил доступ к камере или микрофону. Разрешите доступ для verseshub.github.io в настройках сайта.';
 if(name==='NotFoundError'||/DEVICE_NOT_FOUND/i.test(code))return 'Не найден микрофон. Проверьте подключение устройства.';
 if(/NotReadableError|TrackStartError/i.test(name))return 'Микрофон занят другим приложением. Закройте его и попробуйте снова.';
 return message||'Не удалось подключиться к голосовому чату.';
}
async function joinVoiceCall(){
 markRoomActivity(true);
 if(!inRoom())return notice('Сначала зайдите за общий стол.');
 try{await voiceController.join()}catch(error){notice(voiceErrorText(error));console.warn('Agora join failed',error)}
}
async function toggleVideo(){markRoomActivity(true);if(!inRoom())return notice('Сначала зайдите за общий стол.');try{if(!voiceController.isConnected()){let result=await voiceController.join();if(result?.needsRetry)result=await voiceController.join();if(!voiceController.isConnected())return}const enabled=await voiceController.toggleCamera();state.voice={...state.voice,cameraEnabled:enabled};renderVoiceControls();notice(enabled?'Камера включена':'Камера выключена')}catch(error){notice(voiceErrorText(error));console.warn('Agora camera toggle',error)}}
async function switchVideoCamera(){try{const label=await voiceController.switchCamera();notice(label)}catch(error){notice(voiceErrorText(error))}}
async function toggleVoiceMute(){
 markRoomActivity(true);
 try{const muted=await voiceController.toggleMute();notice(muted?'Микрофон выключен':'Микрофон включён')}catch(error){notice(voiceErrorText(error))}
}
function bindEvents(){document.addEventListener('click',async e=>{if(inRoom())markRoomActivity();const nav=e.target.closest('[data-section]');if(nav){setSection(nav.dataset.section);return}const seatCard=e.target.closest('.seat-card');if(seatCard){const uid=seatCard.dataset.uid;if(uid&&uid!==state.uid)openChat(uid);return}const cat=e.target.closest('[data-category]');if(cat){state.category=cat.dataset.category;renderDrinks();return}const drink=e.target.closest('[data-drink]');if(drink){await selectDrink(drink.dataset.drink);return}const avatar=e.target.closest('[data-avatar]');if(avatar){state.profile.avatar=avatar.dataset.avatar+'.webp';state.profile.avatar='assets/avatars/'+state.profile.avatar;state.profile.avatarId=avatar.dataset.avatar;persistProfile();if(state.fb)await saveProfileCloud();await updateMySeat();renderProfile();renderTable();return}const dm=e.target.closest('[data-dm]');if(dm){openChat(dm.dataset.dm);return}const rename=e.target.closest('[data-rename]');if(rename){renameFriend(rename.dataset.rename);return}const chat=e.target.closest('[data-chat]');if(chat){if(chat.dataset.chat==='public'){state.chatMode='public';state.chatPeer=null;subscribeChat()}return}const track=e.target.closest('[data-track]');if(track){await playTrack(Number(track.dataset.track));return}if(e.target.closest('[data-close-modal]')){e.target.closest('.modal-backdrop').classList.add('hidden');return}});
$('#create-room-open').onclick=()=>showRoomModal('create');$('#join-room-open').onclick=()=>showRoomModal('join');$('#profile-open').onclick=()=>{state.section='profile';showApp()};$('#table-create').onclick=()=>showRoomModal('create');$('#table-join').onclick=()=>showRoomModal('join');$('#invite-button').onclick=invite;$('#room-modal-body').addEventListener('click',async e=>{if(e.target.id==='room-create-confirm')await createRoom();if(e.target.id==='room-join-confirm')await joinRoom();if(e.target.id==='room-edit-profile'){closeModal('room-modal');state.section='profile';showApp()}if(e.target.id==='room-wait-done')closeModal('room-modal');if(e.target.id==='copy-room-code')await invite()});$('#room-modal-body').addEventListener('input',e=>{if(e.target.id==='room-code-input')e.target.value=e.target.value.replace(/\D/g,'').slice(0,3)});
$('#clink-button').onclick=clink;$('#voice-join').onclick=joinVoiceCall;$('#voice-mute').onclick=toggleVoiceMute;$('#video-toggle').onclick=toggleVideo;$('#video-switch').onclick=switchVideoCamera;$('#voice-leave').onclick=()=>voiceController.leave().catch(e=>notice(voiceErrorText(e)));$('#chat-open').onclick=()=>openChat(null);$('#add-ai-table').onclick=addAiToTable;$('#toast-send').onclick=sendToast;$('#toast-generate').onclick=generateToast;$('#custom-drink-open').onclick=()=>openModal('custom-drink-modal');$('#custom-drink-form').onsubmit=async e=>{e.preventDefault();try{await addCustomDrink(e.target)}catch(err){$('#drink-modal-error').textContent=fbError(err)}};$('#profile-photo-button').onclick=showProfilePhotoPicker;$('#profile-photo-input').onchange=e=>uploadProfilePhoto(e.target.files?.[0]);$('#profile-save').onclick=saveProfile;$('#profile-drink-open').onclick=()=>setSection('drinks');$('#add-ai-friend').onclick=addAiFriend;$('#leave-room').onclick=leaveRoom;$('#chat-form').onsubmit=async e=>{e.preventDefault();const input=$('#chat-input'),text=input.value;input.value='';try{await sendMessage(text)}catch(err){notice(fbError(err))}};$('#music-play').onclick=toggleMusic;$('#music-prev').onclick=()=>playTrack(state.selectedTrack-1);$('#music-next').onclick=()=>playTrack(state.selectedTrack+1);$('#music-volume').oninput=e=>$('#shared-audio').volume=Number(e.target.value);$('#shared-audio').ontimeupdate=()=>{const a=$('#shared-audio');if(a.duration)$('#music-progress-fill').style.width=(a.currentTime/a.duration*100)+'%'};$('#sound-toggle').onclick=()=>{state.sound=!state.sound;$('#sound-toggle').classList.toggle('muted',!state.sound);notice(state.sound?'Звук включён':'Звук выключен')};$('#shared-audio').onended=()=>{if(inRoom()&&isHost())playTrack(state.selectedTrack+1).catch(()=>{})};document.addEventListener('keydown',()=>{if(inRoom())markRoomActivity()},{passive:true});document.addEventListener('input',()=>{if(inRoom())markRoomActivity()},{passive:true});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&inRoom()){checkIdleTimeout();pruneStaleSeats().then(()=>claimOrphanedHost()).catch(()=>{})}});window.addEventListener('pageshow',()=>{if(inRoom())checkIdleTimeout()});window.addEventListener('online',()=>{if(state.roomCode)ensureFirebase().then(async()=>{await checkIdleTimeout();if(!state.roomCode)return;await armPresenceConnection(state.roomCode);subscribeRoom(state.roomCode);markRoomActivity(true)}).catch(()=>{});else setConnection('На связи',true)});window.addEventListener('offline',()=>setConnection('Нет интернета',false));window.addEventListener('pagehide',()=>voiceController.leave({silent:true}).catch(()=>{}));}
async function init(){save(STORE.room,'');state.roomCode='';bindEvents();renderDrinks();renderProfile();renderMusic();showWelcome();const roomParam=new URLSearchParams(location.search).get('room');if(roomParam&&/^\d{3}$/.test(roomParam)){showRoomModal('join');setTimeout(()=>{const input=$('#room-code-input');if(input)input.value=roomParam},80)}if('serviceWorker'in navigator){navigator.serviceWorker.register('./service-worker.js').catch(e=>console.warn('SW registration',e))}}
init();
