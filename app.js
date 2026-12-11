import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js';
import { getDatabase, ref, get, set, update, onValue, push, off } from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-database.js';

const STORAGE_KEY = 'buhariki-profile-v014';
const DEFAULT_PROFILE = { name: 'Гость', avatarId: 'male-01', avatarData: '', drinkId: 'jack', customDrinks: [], friends: {} };
const TOASTS = [
  'За старых друзей и за новые поводы встречаться!',
  'Пусть расстояния сокращаются хотя бы такими вечерами.',
  'За здоровье, спокойствие и хорошие новости.',
  'Пусть у каждого за этим столом будет свой повод улыбаться.',
  'За тех, кто рядом даже через города и страны!'
];

const state = {
  screen: 'welcome',
  roomTab: 'table',
  profile: loadProfile(),
  uid: null,
  authReady: false,
  roomCode: null,
  roomData: null,
  roomUnsub: null,
  chatUnsub: null,
  chatContext: 'public',
  soundOn: true,
  firebaseError: '',
  chatCache: [],
};

const els = {};
let app, auth, db;
let DRINKS = [];
let AVATARS = { male: [], female: [] };

init();

function init(){
  bindElements();
  AVATARS = buildAvatars();
  DRINKS = buildDrinks(state.profile.customDrinks || []);
  if(!state.profile.avatarData){
    state.profile.avatarData = findAvatarById(state.profile.avatarId)?.src || AVATARS.male[0].src;
  }
  bindEvents();
  renderAvatarGrids();
  renderDrinks();
  renderProfile();
  renderFriends();
  renderSelectedDrink();
  syncProfileToUi();
  initFirebase();
  registerSW();
  render();
  const joinCode = new URLSearchParams(location.search).get('room');
  if(joinCode){
    openJoinModal(joinCode);
  }
}

function bindElements(){
  Object.assign(els, {
    statusPill: document.getElementById('status-pill'),
    welcomeScreen: document.getElementById('welcome-screen'),
    profileScreen: document.getElementById('profile-screen'),
    roomScreen: document.getElementById('room-screen'),
    bottomNav: document.getElementById('bottom-nav'),
    welcomeProfile: document.getElementById('welcome-profile'),
    welcomeCreate: document.getElementById('welcome-create'),
    welcomeJoin: document.getElementById('welcome-join'),
    profileBack: document.getElementById('profile-back'),
    profileAvatarPreview: document.getElementById('profile-avatar-preview'),
    profileNameInput: document.getElementById('profile-name-input'),
    saveProfile: document.getElementById('save-profile'),
    maleAvatarGrid: document.getElementById('male-avatar-grid'),
    femaleAvatarGrid: document.getElementById('female-avatar-grid'),
    drinkGrid: document.getElementById('drink-grid'),
    selectedDrinkCard: document.getElementById('selected-drink-card'),
    friendsList: document.getElementById('friends-list'),
    addAiFriend: document.getElementById('add-ai-friend'),
    profilePhotoOpen: document.getElementById('profile-photo-open'),
    profilePhotoInput: document.getElementById('profile-photo-input'),
    customDrinkOpen: document.getElementById('custom-drink-open'),
    customDrinkModal: document.getElementById('custom-drink-modal'),
    customClose: document.getElementById('custom-close'),
    customDrinkForm: document.getElementById('custom-drink-form'),
    roomStatusText: document.getElementById('room-status-text'),
    roomCodeBadge: document.getElementById('room-code-badge'),
    roomCodeValue: document.getElementById('room-code-value'),
    inviteButton: document.getElementById('invite-button'),
    seatLayer: document.getElementById('seat-layer'),
    emptyTable: document.getElementById('empty-table'),
    toastBubble: document.getElementById('toast-bubble'),
    clinkButton: document.getElementById('clink-button'),
    chatOpen: document.getElementById('chat-open'),
    addAiTable: document.getElementById('add-ai-table'),
    tableHint: document.getElementById('table-hint'),
    toastText: document.getElementById('toast-text'),
    toastSend: document.getElementById('toast-send'),
    toastGenerate: document.getElementById('toast-generate'),
    lastToastText: document.getElementById('last-toast-text'),
    lastToastAuthor: document.getElementById('last-toast-author'),
    soundToggle: document.getElementById('sound-toggle'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalBody: document.getElementById('modal-body'),
    modalClose: document.getElementById('modal-close'),
    notice: document.getElementById('notice'),
    chatModal: document.getElementById('chat-modal'),
    chatClose: document.getElementById('chat-close'),
    chatTabs: document.getElementById('chat-tabs'),
    chatMessages: document.getElementById('chat-messages'),
    chatForm: document.getElementById('chat-form'),
    chatInput: document.getElementById('chat-input'),
    tableView: document.getElementById('table-view'),
    toastView: document.getElementById('toast-view'),
    musicView: document.getElementById('music-view'),
  });
}

function bindEvents(){
  els.welcomeProfile.addEventListener('click', ()=>showScreen('profile'));
  els.profileBack.addEventListener('click', ()=>showScreen(state.roomCode ? 'room' : 'welcome'));
  els.welcomeCreate.addEventListener('click', openCreateModal);
  els.welcomeJoin.addEventListener('click', ()=>openJoinModal());
  els.saveProfile.addEventListener('click', saveProfileFromUi);
  els.profileNameInput.addEventListener('change', saveProfileFromUi);
  els.profilePhotoOpen.addEventListener('click', ()=>els.profilePhotoInput.click());
  els.profilePhotoInput.addEventListener('change', handleProfilePhoto);
  els.customDrinkOpen.addEventListener('click', ()=>els.customDrinkModal.classList.remove('hidden'));
  els.customClose.addEventListener('click', ()=>els.customDrinkModal.classList.add('hidden'));
  els.customDrinkForm.addEventListener('submit', saveCustomDrink);
  els.modalClose.addEventListener('click', closeModal);
  els.modalBackdrop.addEventListener('click', e=>{ if(e.target === els.modalBackdrop) closeModal(); });
  els.chatOpen.addEventListener('click', openChatModal);
  els.chatClose.addEventListener('click', closeChatModal);
  els.chatModal.addEventListener('click', e=>{ if(e.target===els.chatModal) closeChatModal(); });
  els.chatForm.addEventListener('submit', sendChatMessage);
  els.inviteButton.addEventListener('click', openInviteModal);
  els.addAiFriend.addEventListener('click', addAiFriend);
  els.addAiTable.addEventListener('click', addAiToRoom);
  els.clinkButton.addEventListener('click', clinkToast);
  els.toastGenerate.addEventListener('click', ()=>{ els.toastText.value = TOASTS[Math.floor(Math.random()*TOASTS.length)]; });
  els.toastSend.addEventListener('click', sendToast);
  els.soundToggle.addEventListener('click', ()=>{
    state.soundOn = !state.soundOn;
    els.soundToggle.style.opacity = state.soundOn ? '1' : '.55';
  });
  document.querySelectorAll('.nav-item').forEach(btn=>btn.addEventListener('click', ()=>switchRoomTab(btn.dataset.tab)));
}

async function initFirebase(){
  try{
    app = initializeApp(window.BUHARIKI_FIREBASE_CONFIG);
    auth = getAuth(app);
    db = getDatabase(app);
    const cred = await signInAnonymously(auth);
    state.uid = cred.user.uid;
    state.authReady = true;
    showNotice('Подключение к Firebase готово.');
  }catch(err){
    console.error(err);
    state.firebaseError = normalizeErr(err);
    showNotice(`Firebase: ${state.firebaseError}`);
  }
}

function registerSW(){
  if('serviceWorker' in navigator){
    window.addEventListener('load', ()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
  }
}

function loadProfile(){
  try{
    return { ...DEFAULT_PROFILE, ...(JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}) };
  }catch{
    return { ...DEFAULT_PROFILE };
  }
}
function persistProfile(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.profile));
}

function showScreen(screen){
  state.screen = screen;
  [els.welcomeScreen, els.profileScreen, els.roomScreen].forEach(el=>el.classList.remove('active'));
  [els.welcomeScreen, els.profileScreen, els.roomScreen].forEach(el=>el.classList.add('hidden'));
  if(screen==='welcome'){ els.welcomeScreen.classList.add('active'); els.welcomeScreen.classList.remove('hidden'); }
  if(screen==='profile'){ els.profileScreen.classList.add('active'); els.profileScreen.classList.remove('hidden'); }
  if(screen==='room'){ els.roomScreen.classList.add('active'); els.roomScreen.classList.remove('hidden'); }
  els.bottomNav.classList.toggle('hidden', !state.roomCode);
  render();
}

function switchRoomTab(tab){
  if(tab==='profile'){ showScreen('profile'); return; }
  showScreen('room');
  state.roomTab = tab;
  document.querySelectorAll('.nav-item').forEach(btn=>btn.classList.toggle('active', btn.dataset.tab === tab));
  [els.tableView, els.toastView, els.musicView].forEach(view=>view.classList.add('hidden'));
  [els.tableView, els.toastView, els.musicView].forEach(view=>view.classList.remove('active'));
  const map = { table: els.tableView, toast: els.toastView, music: els.musicView };
  if(map[tab]){
    map[tab].classList.remove('hidden');
    map[tab].classList.add('active');
  }
}

function render(){
  els.statusPill.textContent = state.roomCode ? `За столом ${state.roomCode}` : 'Не за столом';
  renderTable();
  renderToastPanel();
  els.bottomNav.classList.toggle('hidden', !state.roomCode);
}

function syncProfileToUi(){
  els.profileNameInput.value = state.profile.name || 'Гость';
  els.profileAvatarPreview.src = state.profile.avatarData;
}

function renderAvatarGrids(){
  [['male', els.maleAvatarGrid], ['female', els.femaleAvatarGrid]].forEach(([group, container])=>{
    container.innerHTML='';
    AVATARS[group].forEach(item=>{
      const btn = document.createElement('button');
      btn.type='button';
      btn.className='avatar-button' + (state.profile.avatarId === item.id ? ' active' : '');
      btn.innerHTML = `<img src="${item.src}" alt="${item.id}">`;
      btn.addEventListener('click', ()=>{
        state.profile.avatarId = item.id;
        state.profile.avatarData = item.src;
        persistProfile();
        syncProfileToUi();
        renderAvatarGrids();
        updateSelfParticipant();
      });
      container.appendChild(btn);
    });
  });
}

function renderProfile(){
  syncProfileToUi();
}

function renderDrinks(){
  DRINKS = buildDrinks(state.profile.customDrinks || []);
  els.drinkGrid.innerHTML = '';
  DRINKS.forEach(drink=>{
    const btn = document.createElement('button');
    btn.type='button';
    btn.className='drink-card' + (state.profile.drinkId === drink.id ? ' active' : '');
    btn.innerHTML = `<img class="drink-art" src="${drink.art}" alt="${escapeHtml(drink.name)}"><div class="name">${escapeHtml(drink.name)}</div><div class="cat">${escapeHtml(drink.category)}</div>`;
    btn.addEventListener('click', ()=>{
      state.profile.drinkId = drink.id;
      persistProfile();
      renderDrinks();
      renderSelectedDrink();
      updateSelfParticipant();
    });
    els.drinkGrid.appendChild(btn);
  });
}

function renderSelectedDrink(){
  const drink = getSelectedDrink();
  if(!drink) return;
  els.selectedDrinkCard.innerHTML = `<img src="${drink.art}" alt="${escapeHtml(drink.name)}"><div><div class="mini-title">Сейчас выбран</div><h3>${escapeHtml(drink.name)}</h3><p class="subtle-text">${escapeHtml(drink.category)} · ${glassLabel(drink.glass)}</p></div>`;
}

function renderFriends(){
  const friends = Object.values(state.profile.friends || {});
  if(!friends.length){
    els.friendsList.innerHTML = '<div class="subtle-text">Пока список пуст.</div>';
    return;
  }
  els.friendsList.innerHTML = '';
  friends.sort((a,b)=>(a.alias||a.name).localeCompare(b.alias||b.name,'ru')).forEach(friend=>{
    const row = document.createElement('div');
    row.className='friend-item';
    row.innerHTML = `<img src="${friend.avatar}" alt=""><div><div class="mini-title">Имя у него/неё</div><input value="${escapeAttr(friend.alias || friend.name)}"></div><button class="btn btn-outline btn-small" type="button">Сохранить</button>`;
    const input = row.querySelector('input');
    row.querySelector('button').addEventListener('click', ()=>{
      state.profile.friends[friend.id].alias = input.value.trim() || friend.name;
      persistProfile();
      showNotice('Имя собутыльника обновлено.');
      renderFriends();
    });
    els.friendsList.appendChild(row);
  });
}

function saveProfileFromUi(){
  state.profile.name = (els.profileNameInput.value || 'Гость').trim() || 'Гость';
  persistProfile();
  renderProfile();
  updateSelfParticipant();
  showNotice('Профиль сохранён.');
}

function handleProfilePhoto(e){
  const file = e.target.files?.[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    state.profile.avatarId = 'custom-photo';
    state.profile.avatarData = reader.result;
    persistProfile();
    syncProfileToUi();
    renderAvatarGrids();
    updateSelfParticipant();
  };
  reader.readAsDataURL(file);
  e.target.value = '';
}

function saveCustomDrink(e){
  e.preventDefault();
  const fd = new FormData(e.target);
  const save = art=>{
    const drink = {
      id: 'custom-' + Date.now(),
      name: (fd.get('name') || 'Мой напиток').toString(),
      category: (fd.get('category') || 'Своё').toString(),
      glass: (fd.get('glass') || 'tumbler').toString(),
      color: (fd.get('color') || '#b57b2e').toString(),
      art,
      custom: true,
    };
    state.profile.customDrinks = [...(state.profile.customDrinks || []), drink];
    state.profile.drinkId = drink.id;
    persistProfile();
    renderDrinks();
    renderSelectedDrink();
    updateSelfParticipant();
    els.customDrinkModal.classList.add('hidden');
    e.target.reset();
  };
  const photo = fd.get('photo');
  if(photo && photo.size){
    const reader = new FileReader();
    reader.onload = ()=>save(reader.result);
    reader.readAsDataURL(photo);
  }else{
    save(makeBottleSvgData({ name: fd.get('name').toString(), labelBg: '#f6f1e6', body: '#7d4a1d', accent: fd.get('color').toString(), shape: 'tall' }));
  }
}

function getSelectedDrink(){
  return DRINKS.find(d=>d.id===state.profile.drinkId) || DRINKS[0];
}

function myParticipantData(){
  const drink = getSelectedDrink();
  return {
    name: state.profile.name || 'Гость',
    avatar: state.profile.avatarData,
    avatarId: state.profile.avatarId,
    drink: { id: drink.id, name: drink.name, category: drink.category, art: drink.art, color: drink.color, glass: drink.glass },
    isAI: false,
    updatedAt: Date.now(),
  };
}

async function ensureAuth(){
  if(state.authReady) return true;
  showNotice('Подождите, подключаем Firebase...');
  return false;
}

function openCreateModal(){
  els.modalBody.innerHTML = `
    <div class="eyebrow">ОБЩИЙ СТОЛ</div>
    <h2>Накрываем стол</h2>
    <p style="margin:10px 0 16px;color:#31515f">Создадим общий стол. Друзья смогут присоединиться по трёхзначному коду или ссылке.</p>
    <div class="profile-card" style="padding:12px;margin-bottom:12px">
      <div class="profile-avatar-wrap" style="width:68px;height:68px"><img src="${state.profile.avatarData}" alt=""></div>
      <div><div class="mini-title">Ваш профиль</div><strong>${escapeHtml(state.profile.name)}</strong><div class="subtle-text">${escapeHtml(getSelectedDrink()?.name || '')}</div></div>
    </div>
    <button id="modal-create-room" class="btn btn-primary" type="button">Создать застолье</button>
  `;
  els.modalBackdrop.classList.remove('hidden');
  document.getElementById('modal-create-room').addEventListener('click', createRoom);
}

function openJoinModal(prefill=''){
  els.modalBody.innerHTML = `
    <div class="eyebrow">ОБЩИЙ СТОЛ</div>
    <h2>Присоединиться</h2>
    <p style="margin:10px 0 16px;color:#31515f">Введите трёхзначный код приглашения.</p>
    <label class="field-label">Код стола<input id="join-code-input" inputmode="numeric" maxlength="3" value="${escapeAttr(prefill)}" placeholder="например, 028"></label>
    <button id="modal-join-room" class="btn btn-primary" type="button">Зайти за стол</button>
  `;
  els.modalBackdrop.classList.remove('hidden');
  document.getElementById('modal-join-room').addEventListener('click', ()=>joinRoom(document.getElementById('join-code-input').value));
}

function openInviteModal(){
  if(!state.roomCode) return;
  const link = `${location.origin}${location.pathname}?room=${state.roomCode}`;
  els.modalBody.innerHTML = `
    <div class="eyebrow">ПРИГЛАШЕНИЕ</div>
    <h2>Позовите друзей</h2>
    <p style="margin:10px 0 14px;color:#31515f">Код для входа: <strong>${state.roomCode}</strong></p>
    <label class="field-label">Ссылка приглашения<textarea rows="3" readonly>${link}</textarea></label>
    <div class="inline-field-row"><button id="copy-link" class="btn btn-primary btn-small" type="button">Скопировать ссылку</button><button id="copy-code" class="btn btn-secondary btn-small" type="button">Скопировать код</button></div>
  `;
  els.modalBackdrop.classList.remove('hidden');
  document.getElementById('copy-link').addEventListener('click', async()=>{ await navigator.clipboard.writeText(link); showNotice('Ссылка скопирована.');});
  document.getElementById('copy-code').addEventListener('click', async()=>{ await navigator.clipboard.writeText(state.roomCode); showNotice('Код скопирован.');});
}

function closeModal(){ els.modalBackdrop.classList.add('hidden'); }

async function createRoom(){
  closeModal();
  if(!await ensureAuth()) return;
  saveProfileFromUi();
  try{
    let code, snap;
    for(let i=0;i<50;i++){
      code = Math.floor(Math.random()*1000).toString().padStart(3,'0');
      snap = await get(ref(db, `rooms/${code}`));
      if(!snap.exists() || snap.val()?.status !== 'active') break;
    }
    const roomRef = ref(db, `rooms/${code}`);
    await set(roomRef, {
      code,
      status: 'active',
      createdAt: Date.now(),
      hostUid: state.uid,
      hostName: state.profile.name,
      participants: {
        [state.uid]: { ...myParticipantData(), joinedAt: Date.now(), clinkCycle: 0 }
      },
      lastToast: null,
      toast: null,
    });
    state.roomCode = code;
    watchRoom(code);
    showScreen('room');
    switchRoomTab('table');
    showNotice(`Стол ${code} создан.`);
  }catch(err){
    showNotice(normalizeErr(err));
    console.error(err);
  }
}

async function joinRoom(inputCode){
  const code = String(inputCode || '').trim().padStart(3,'0').slice(-3);
  if(!/^[0-9]{3}$/.test(code)){ showNotice('Введите трёхзначный код.'); return; }
  if(!await ensureAuth()) return;
  try{
    const roomRef = ref(db, `rooms/${code}`);
    const snap = await get(roomRef);
    if(!snap.exists() || snap.val()?.status !== 'active'){ showNotice('Такого активного стола нет.'); return; }
    await update(ref(db, `rooms/${code}/participants/${state.uid}`), { ...myParticipantData(), joinedAt: Date.now(), clinkCycle: 0 });
    closeModal();
    state.roomCode = code;
    watchRoom(code);
    showScreen('room');
    switchRoomTab('table');
    showNotice(`Вы вошли за стол ${code}.`);
  }catch(err){
    console.error(err);
    showNotice(normalizeErr(err));
  }
}

function watchRoom(code){
  if(state.roomUnsub) state.roomUnsub();
  const roomRef = ref(db, `rooms/${code}`);
  state.roomUnsub = onValue(roomRef, snap=>{
    const data = snap.val();
    if(!data){
      state.roomData = null;
      state.roomCode = null;
      showScreen('welcome');
      showNotice('Стол завершён или удалён.');
      return;
    }
    state.roomData = data;
    els.roomCodeValue.textContent = code;
    els.roomCodeBadge.classList.remove('hidden');
    mergeFriendsFromRoom();
    autoClinkAi();
    resolveToastIfEveryoneClinked();
    render();
  });
}

async function updateSelfParticipant(){
  if(!state.roomCode || !db || !state.uid) return;
  try{
    const existing = state.roomData?.participants?.[state.uid] || {};
    await update(ref(db, `rooms/${state.roomCode}/participants/${state.uid}`), { ...myParticipantData(), joinedAt: existing.joinedAt || Date.now(), clinkCycle: existing.clinkCycle || 0 });
  }catch(err){
    console.error(err);
  }
}

function mergeFriendsFromRoom(){
  const participants = state.roomData?.participants || {};
  let changed = false;
  Object.entries(participants).forEach(([id,p])=>{
    if(id===state.uid) return;
    if(!state.profile.friends[id]){
      state.profile.friends[id] = { id, name: p.name, avatar: p.avatar, alias: '' };
      changed = true;
    }else{
      const friend = state.profile.friends[id];
      if(p.avatar && friend.avatar !== p.avatar){ friend.avatar = p.avatar; changed = true; }
      if(p.name && friend.name !== p.name){ friend.name = p.name; changed = true; }
    }
  });
  if(changed){ persistProfile(); renderFriends(); }
}

function renderTable(){
  const room = state.roomData;
  const participants = Object.entries(room?.participants || {}).map(([id,p])=>({ id, ...p }));
  els.emptyTable.classList.toggle('hidden', participants.length > 0);
  els.roomStatusText.textContent = room ? `${participants.length} участник(ов) за столом` : 'Пока никого нет за столом';
  els.addAiTable.disabled = !state.roomCode;
  if(!room){
    els.seatLayer.innerHTML='';
    els.toastBubble.classList.add('hidden');
    els.tableHint.textContent = state.firebaseError ? `Firebase: ${state.firebaseError}` : 'Сначала настройте себя в профиле, а потом собирайте друзей.';
    els.clinkButton.disabled = true;
    return;
  }
  const toast = room.toast;
  if(toast?.text){
    els.toastBubble.classList.remove('hidden');
    els.toastBubble.innerHTML = `<strong>${escapeHtml(toast.authorName)}</strong><br>${escapeHtml(toast.text)}<div class="subtle-text" style="margin-top:8px">Тост исчезнет, когда все чокнутся.</div>`;
  }else{
    els.toastBubble.classList.add('hidden');
  }
  const positions = seatLayout(participants.length || 1);
  const cycle = toast?.cycle || 0;
  const self = room.participants?.[state.uid];
  const selfClinked = toast ? (self?.clinkCycle || 0) >= cycle : false;
  els.clinkButton.disabled = !toast || selfClinked;
  els.tableHint.textContent = toast ? (selfClinked ? 'Вы уже чокнулись. Ждём остальных.' : 'Нажмите «Чокнуться», чтобы поддержать тост.') : 'Когда кто-то скажет тост, он появится здесь и исчезнет только после общего чокания.';
  participants.sort((a,b)=>(a.joinedAt||0)-(b.joinedAt||0));
  els.seatLayer.innerHTML = participants.map((p, idx)=>{
    const pos = positions[idx] || positions[positions.length-1];
    const clinked = toast ? ((p.clinkCycle||0) >= cycle) : false;
    const glass = glassEmoji(p.drink?.glass);
    return `
      <div class="seat" style="left:${pos[0]}%;top:${pos[1]}%">
        <div class="hand-glass ${clinked ? 'clinked' : ''}">${glass}</div>
        <div class="plate"></div>
        <div class="participant-card">
          <img class="avatar-small" src="${p.avatar}" alt="${escapeAttr(p.name)}">
          <div class="participant-name">${escapeHtml(displayFriendName(p.id,p.name))}</div>
          <div class="participant-drink"><img src="${p.drink?.art || getSelectedDrink().art}" alt="">${escapeHtml(p.drink?.name || '')}</div>
        </div>
      </div>`;
  }).join('');
}

function renderToastPanel(){
  const room = state.roomData;
  const lastToast = room?.lastToast;
  if(lastToast){
    els.lastToastText.textContent = lastToast.text;
    els.lastToastAuthor.textContent = `${lastToast.authorName}`;
  }else{
    els.lastToastText.textContent = 'Пока здесь тихо.';
    els.lastToastAuthor.textContent = '';
  }
}

async function sendToast(){
  const text = (els.toastText.value || '').trim();
  if(!state.roomCode){ showNotice('Сначала зайдите за стол.'); return; }
  if(!text){ showNotice('Сначала напишите тост.'); return; }
  try{
    const cycle = Date.now();
    await update(ref(db, `rooms/${state.roomCode}`), {
      toast: { id: 'toast-' + cycle, text, authorUid: state.uid, authorName: state.profile.name, cycle, createdAt: cycle }
    });
    await update(ref(db, `rooms/${state.roomCode}/participants/${state.uid}`), { clinkCycle: 0 });
    els.toastText.value = '';
    showNotice('Тост поднят над столом.');
  }catch(err){
    console.error(err);
    showNotice(normalizeErr(err));
  }
}

async function clinkToast(){
  const toast = state.roomData?.toast;
  if(!toast || !state.roomCode) return;
  try{
    await update(ref(db, `rooms/${state.roomCode}/participants/${state.uid}`), { clinkCycle: toast.cycle });
  }catch(err){
    console.error(err);
    showNotice(normalizeErr(err));
  }
}

async function autoClinkAi(){
  const room = state.roomData;
  const toast = room?.toast;
  if(!toast || !state.roomCode) return;
  const participants = room.participants || {};
  const aiEntries = Object.entries(participants).filter(([,p])=>p.isAI);
  for(const [id, p] of aiEntries){
    if((p.clinkCycle || 0) < toast.cycle){
      await update(ref(db, `rooms/${state.roomCode}/participants/${id}`), { clinkCycle: toast.cycle });
    }
  }
}

async function resolveToastIfEveryoneClinked(){
  const room = state.roomData;
  const toast = room?.toast;
  if(!toast || !state.roomCode) return;
  const participants = Object.values(room.participants || {});
  if(participants.length && participants.every(p=>(p.clinkCycle||0) >= toast.cycle)){
    await update(ref(db, `rooms/${state.roomCode}`), { lastToast: toast, toast: null });
  }
}

async function addAiToRoom(){
  if(!state.roomCode){ showNotice('Сначала создайте стол.'); return; }
  const aiId = `ai-${state.roomCode}`;
  const aiAvatar = AVATARS.male[8]?.src || AVATARS.male[0].src;
  const aiDrink = DRINKS.find(d=>d.id==='jameson') || DRINKS[0];
  try{
    await update(ref(db, `rooms/${state.roomCode}/participants/${aiId}`), {
      name: 'ИИ Семёныч',
      avatar: aiAvatar,
      avatarId: 'ai',
      isAI: true,
      drink: { id: aiDrink.id, name: aiDrink.name, category: aiDrink.category, art: aiDrink.art, color: aiDrink.color, glass: aiDrink.glass },
      joinedAt: Date.now(),
      clinkCycle: state.roomData?.toast?.cycle || 0,
      updatedAt: Date.now(),
    });
    showNotice('ИИ подсел за стол.');
  }catch(err){
    console.error(err);
    showNotice(normalizeErr(err));
  }
}

function addAiFriend(){
  const id = 'local-ai-friend';
  state.profile.friends[id] = state.profile.friends[id] || { id, name:'ИИ Семёныч', alias:'', avatar: AVATARS.male[8]?.src || AVATARS.male[0].src };
  persistProfile();
  renderFriends();
  showNotice('ИИ добавлен в собутыльники.');
}

function openChatModal(){
  if(!state.roomCode){ showNotice('Сначала зайдите за стол.'); return; }
  state.chatContext = 'public';
  els.chatModal.classList.remove('hidden');
  renderChatTabs();
  subscribeChat();
}

function closeChatModal(){
  els.chatModal.classList.add('hidden');
  if(state.chatUnsub){ state.chatUnsub(); state.chatUnsub = null; }
}

function renderChatTabs(){
  const participants = Object.entries(state.roomData?.participants || {}).filter(([id])=>id!==state.uid);
  const tabs = [{ id:'public', label:'Общий чат' }, ...participants.map(([id,p])=>({id,label:displayFriendName(id,p.name)}))];
  els.chatTabs.innerHTML = tabs.map(t=>`<button type="button" class="chat-tab ${state.chatContext===t.id?'active':''}" data-id="${t.id}">${escapeHtml(t.label)}</button>`).join('');
  els.chatTabs.querySelectorAll('.chat-tab').forEach(btn=>btn.addEventListener('click', ()=>{
    state.chatContext = btn.dataset.id;
    renderChatTabs();
    subscribeChat();
  }));
}

function subscribeChat(){
  if(state.chatUnsub) state.chatUnsub();
  let path;
  if(state.chatContext === 'public') path = `rooms/${state.roomCode}/chat/public`;
  else path = `rooms/${state.roomCode}/chat/private/${privateKey(state.uid, state.chatContext)}`;
  state.chatUnsub = onValue(ref(db, path), snap=>{
    const val = snap.val() || {};
    const arr = Object.values(val).sort((a,b)=>(a.ts||0)-(b.ts||0));
    state.chatCache = arr;
    renderChatMessages();
  });
}

function renderChatMessages(){
  if(!state.chatCache.length){
    els.chatMessages.innerHTML = '<div class="subtle-text">Пока сообщений нет.</div>';
    return;
  }
  els.chatMessages.innerHTML = state.chatCache.map(msg=>`<div class="chat-msg"><strong>${escapeHtml(displayFriendName(msg.authorUid, msg.authorName))}</strong><div>${escapeHtml(msg.text)}</div><small>${formatTime(msg.ts)}</small></div>`).join('');
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
}

async function sendChatMessage(e){
  e.preventDefault();
  const text = (els.chatInput.value || '').trim();
  if(!text) return;
  const base = { authorUid: state.uid, authorName: state.profile.name, text, ts: Date.now() };
  let path = state.chatContext === 'public' ? `rooms/${state.roomCode}/chat/public` : `rooms/${state.roomCode}/chat/private/${privateKey(state.uid,state.chatContext)}`;
  await push(ref(db, path), base);
  els.chatInput.value='';
}

function seatLayout(count){
  const map = {
    1:[[50,73]],
    2:[[32,73],[68,73]],
    3:[[50,42],[28,77],[72,77]],
    4:[[28,58],[72,58],[38,84],[62,84]],
    5:[[50,40],[21,61],[79,61],[34,86],[66,86]],
    6:[[50,37],[20,56],[80,56],[27,84],[73,84],[50,90]],
  };
  return map[Math.min(6,count)] || map[6];
}

function displayFriendName(id, fallback){
  return state.profile.friends?.[id]?.alias || fallback || 'Гость';
}

function privateKey(a,b){ return [a,b].sort().join('__'); }
function glassLabel(g){ return ({shot:'Рюмка',tumbler:'Низкий стакан',wine:'Бокал',flute:'Фужер',beer:'Кружка',highball:'Высокий стакан'})[g] || 'Бокал'; }
function glassEmoji(g){ return ({shot:'🥃',tumbler:'🥃',wine:'🍷',flute:'🥂',beer:'🍺',highball:'🥤'})[g] || '🥃'; }
function showNotice(text){ els.notice.textContent = text; els.notice.classList.add('show'); clearTimeout(showNotice.t); showNotice.t = setTimeout(()=>els.notice.classList.remove('show'), 2600); }
function normalizeErr(err){ return err?.message || 'Неизвестная ошибка'; }
function formatTime(ts){ const d=new Date(ts||Date.now()); return d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}); }
function escapeHtml(str=''){ return String(str).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function escapeAttr(str=''){ return escapeHtml(str); }

function buildAvatars(){
  const male = [];
  const female = [];
  const skins = ['#f1c6a8','#deb18f','#f4cfb2','#c58e68','#e9bb97'];
  const bg = ['#7aa6c4','#e6b865','#b985b9','#71b4a7','#df8d68','#c2aa5c','#6f93cf','#9b87c8','#6fbf90','#d08d91'];
  for(let i=0;i<10;i++) male.push({ id:`male-${String(i+1).padStart(2,'0')}`, src: avatarSvgData({gender:'male', skin:skins[i%skins.length], bg:bg[i], hair:['#50321d','#39271d','#7d5b2e','#292929','#5c4235'][i%5], shirt:['#325c9f','#8a4423','#477046','#6b5084','#9b3c52'][i%5], seed:i}) });
  for(let i=0;i<10;i++) female.push({ id:`female-${String(i+1).padStart(2,'0')}`, src: avatarSvgData({gender:'female', skin:skins[(i+2)%skins.length], bg:bg[(i+4)%bg.length], hair:['#4b2618','#b56d36','#2a2520','#7c4f2d','#553a24'][i%5], shirt:['#975069','#466d93','#5b945f','#c2704a','#7a60a4'][i%5], seed:i}) });
  return { male, female };
}

function findAvatarById(id){
  return [...AVATARS.male, ...AVATARS.female].find(a=>a.id===id);
}

function avatarSvgData({gender='male', skin='#f1c6a8', bg='#7aa6c4', hair='#50321d', shirt='#325c9f', seed=0}){
  const hairPath = gender==='male'
    ? `<path d="M26 41c2-13 15-20 28-20 15 0 25 7 28 21-3-4-8-7-13-8-8 7-20 8-43 7z" fill="${hair}"/>`
    : `<path d="M22 44c0-17 14-27 32-27s31 10 31 27c0 7-2 16-6 23h-10V45c-8 6-31 6-42 0v22H17c-3-6-5-15-5-23z" fill="${hair}"/>`;
  const extra = gender==='female'
    ? `<path d="M19 52c3 18 13 28 13 28H18c-8-8-10-18-10-28 0-8 3-16 8-22l11 8c-5 4-8 8-8 14z" fill="${hair}" opacity=".9"/><path d="M81 52c-3 18-13 28-13 28h14c8-8 10-18 10-28 0-8-3-16-8-22l-11 8c5 4 8 8 8 14z" fill="${hair}" opacity=".9"/>`
    : '';
  const mouth = seed % 2 === 0 ? 'M43 68q7 6 14 0' : 'M42 68q8 2 16 0';
  return dataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${bg}"/><circle cx="50" cy="41" r="24" fill="${skin}"/>${hairPath}${extra}<rect x="23" y="72" width="54" height="28" rx="14" fill="${shirt}"/><circle cx="41" cy="49" r="2.8" fill="#2c2018"/><circle cx="59" cy="49" r="2.8" fill="#2c2018"/><path d="M47 57q3 3 6 0" stroke="#9a6d56" stroke-width="2" fill="none" stroke-linecap="round"/><path d="${mouth}" stroke="#8d5448" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`);
}

function buildDrinks(custom=[]){
  const base = [
    { id:'jack', name:"Jack Daniel's", category:'Виски', color:'#a56d24', glass:'tumbler', art: makeBottleSvgData({name:"Jack Daniel's", labelBg:'#101010', labelText:'#ffffff', body:'#6a4322', cap:'#222', accent:'#f3f1eb', shape:'square'}) },
    { id:'jameson', name:'Jameson', category:'Виски', color:'#b87727', glass:'tumbler', art: makeBottleSvgData({name:'Jameson', labelBg:'#f6f1d7', labelText:'#214f32', body:'#4d7d3d', cap:'#b78222', accent:'#d6e6bb', shape:'round'}) },
    { id:'absolut', name:'Absolut', category:'Водка', color:'#d9ecff', glass:'shot', art: makeBottleSvgData({name:'Absolut', labelBg:'#eaf6ff', labelText:'#2e67a7', body:'#b6d6ed', cap:'#a4adb7', accent:'#ffffff', shape:'absolut'}) },
    { id:'baileys', name:'Baileys', category:'Ликёр', color:'#88552c', glass:'tumbler', art: makeBottleSvgData({name:'Baileys', labelBg:'#1f1b1a', labelText:'#d1b073', body:'#5b3f24', cap:'#b68a50', accent:'#d8c8a4', shape:'baileys'}) },
    { id:'asti', name:'Martini Asti', category:'Игристое', color:'#efd66d', glass:'flute', art: makeBottleSvgData({name:'Asti', labelBg:'#faf5ec', labelText:'#2b3d46', body:'#83996f', cap:'#d9b64a', accent:'#ffffff', shape:'champagne'}) },
    { id:'heineken', name:'Heineken', category:'Пиво', color:'#f0c252', glass:'beer', art: makeBottleSvgData({name:'Heineken', labelBg:'#f2f7ee', labelText:'#2c6c39', body:'#2d7a40', cap:'#d44', accent:'#ffffff', shape:'beer'}) },
    { id:'cola', name:'Coca-Cola', category:'Безалкогольное', color:'#78351f', glass:'highball', art: makeBottleSvgData({name:'Coca-Cola', labelBg:'#c22128', labelText:'#ffffff', body:'#7a3b20', cap:'#f4f4f4', accent:'#c22128', shape:'soda'}) },
    { id:'wine-red', name:'Cabernet', category:'Вино', color:'#8b2339', glass:'wine', art: makeBottleSvgData({name:'Cabernet', labelBg:'#efe6d1', labelText:'#682b39', body:'#3c4a27', cap:'#8d293a', accent:'#ffffff', shape:'wine'}) },
  ];
  return [...base, ...custom];
}

function makeBottleSvgData({name='Bottle', labelBg='#fff', labelText='#111', body='#6a4322', cap='#222', accent='#fff', shape='round'}){
  const bottlePaths = {
    square:{ body:'M28 26h24v61c0 5-4 9-9 9H37c-5 0-9-4-9-9z', neck:'M35 12h10v14H35z' },
    round:{ body:'M30 25c0-4 3-7 7-7h6c4 0 7 3 7 7v60c0 6-5 11-11 11h-2c-6 0-11-5-11-11z', neck:'M36 10h8v12h-8z' },
    absolut:{ body:'M27 28c0-8 6-12 13-12h0c7 0 13 4 13 12v55c0 8-6 13-13 13h0c-7 0-13-5-13-13z', neck:'M36 10h8v10h-8z' },
    baileys:{ body:'M28 24c0-5 5-8 12-8h0c7 0 12 3 12 8v61c0 6-5 11-11 11h-2c-6 0-11-5-11-11z', neck:'M35 9h10v11H35z' },
    champagne:{ body:'M33 18h14v16l5 53c.5 5-3.4 9-8.4 9h-7.2c-5 0-8.9-4-8.4-9l5-53z', neck:'M37 8h6v10h-6z' },
    beer:{ body:'M29 22h22v66c0 4-3 8-8 8H37c-5 0-8-4-8-8z', neck:'M35 10h10v10H35z' },
    soda:{ body:'M31 18h18l-3 10 6 58c.6 6-4 10-10 10h-4c-6 0-10-4-10-10l6-58z', neck:'M36 8h8v10h-8z' },
    wine:{ body:'M33 18h14v18l4 50c.6 6-4 10-10 10h-2c-6 0-10-4-10-10l4-50z', neck:'M36 8h8v10h-8z' }
  };
  const shapeDef = bottlePaths[shape] || bottlePaths.round;
  const fontSize = name.length > 11 ? 6.4 : 7.6;
  return dataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 110"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${lighten(body,24)}"/><stop offset="1" stop-color="${body}"/></linearGradient></defs><rect width="80" height="110" rx="16" fill="transparent"/><path d="${shapeDef.neck}" fill="${cap}"/><rect x="34" y="6" width="12" height="5" rx="2" fill="${lighten(cap,35)}"/><path d="${shapeDef.body}" fill="url(#g)" stroke="${lighten(body,15)}" stroke-width="1.5"/><rect x="20" y="44" width="40" height="24" rx="6" fill="${labelBg}" stroke="${accent}" stroke-width="1.5"/><rect x="24" y="73" width="32" height="11" rx="4" fill="${labelBg}" opacity=".95"/><text x="40" y="57" font-size="${fontSize}" text-anchor="middle" fill="${labelText}" font-weight="700" font-family="Georgia,serif">${xmlEscape(name)}</text><text x="40" y="80" font-size="5" text-anchor="middle" fill="${labelText}" font-weight="700" font-family="Georgia,serif">ORIGINAL LABEL</text></svg>`);
}

function dataUrl(svg){ return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
function xmlEscape(v=''){ return String(v).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[m])); }
function lighten(hex, amt=20){
  const c = hex.replace('#','');
  if(c.length<6) return hex;
  let r = parseInt(c.slice(0,2),16), g = parseInt(c.slice(2,4),16), b = parseInt(c.slice(4,6),16);
  r = Math.min(255, r + amt); g = Math.min(255, g + amt); b = Math.min(255, b + amt);
  return '#' + [r,g,b].map(n=>n.toString(16).padStart(2,'0')).join('');
}
