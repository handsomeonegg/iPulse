const firebaseConfig = {
  apiKey: "AIzaSyAD36Ou9LTgfr8kaPTgBSENipCDdOzs-Bs",
  authDomain: "ipulse-e7193.firebaseapp.com",
  projectId: "ipulse-e7193",
  storageBucket: "ipulse-e7193.firebasestorage.app",
  messagingSenderId: "132158625496",
  appId: "1:132158625496:web:80f0377aaebd7e7fe629ad"
};

let auth = null, db = null, authMode = "login", currentUser = null;
let chats = [], currentChat = null, stopChats = null, stopMessages = null;
let profileCache = {}, profileUnsubs = {}, presenceTimer = null;
const AVATARS = ["💜","🌙","⭐","🐱","🦋","🐻","🐼","🦊","🐸","🌸","🔥","🎧"];
try {
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
  auth.languageCode = "ru";
} catch (error) { console.error(error); }

const $ = s => document.querySelector(s);
function toast(t) { const x=$("#toast"); x.textContent=t; x.classList.add("show"); setTimeout(()=>x.classList.remove("show"),1800); }
function authStatus(t) { $("#authStatus").textContent=t; }
function showAuth() { $("#authGate").classList.remove("hidden"); document.querySelector("header").style.display="none"; document.querySelector("main").style.display="none"; document.querySelector(".tabbar").style.display="none"; }
function showApp(user) {
  currentUser=user; $("#authGate").classList.add("hidden");
  document.querySelector("header").style.display="flex"; document.querySelector("main").style.display="block"; document.querySelector(".tabbar").style.display="flex";
  const label=user.displayName || (user.email||"iPulse").split("@")[0];
  $("#myName").textContent=label; $("#myEmail").textContent=user.email||"Аккаунт iPulse";
  $("#myAvatar").textContent=(label.trim()[0]||"i").toUpperCase();
}
function showPage(id) { document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===id)); document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("selected",b.dataset.page===id)); $(".tabbar").style.display=id==="thread"?"none":"flex"; }
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>showPage(b.dataset.page));
function escapeHTML(s) { return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function makeCode() { const n=()=>Math.floor(100+Math.random()*900); return `IP-${n()}-${n()}`; }
async function ensureUserProfile(user) {
  const ref=db.collection("users").doc(user.uid), snap=await ref.get();
  if (!snap.exists) {
    await ref.set({displayName:user.displayName||user.email.split("@")[0],friendCode:makeCode(),createdAt:firebase.firestore.FieldValue.serverTimestamp()});
  }
  const data=(await ref.get()).data();
  $("#profile .code").textContent=data.friendCode;
  $("#copyCode").onclick=()=>navigator.clipboard?.writeText(data.friendCode).then(()=>toast("Код скопирован")).catch(()=>toast("Твой код: "+data.friendCode));
  return data;
}
function stopLiveListeners() { if(stopChats) stopChats(); if(stopMessages) stopMessages(); if(window.stopMyProfile){window.stopMyProfile();window.stopMyProfile=null;} stopChats=null; stopMessages=null; Object.values(profileUnsubs).forEach(fn=>fn()); profileUnsubs={}; if(presenceTimer)clearInterval(presenceTimer); presenceTimer=null; }
function avatarMarkup(name, profile={}, extra="") { const content=profile.avatarEmoji||escapeHTML((name||"?")[0]?.toUpperCase()||"?"); return `<div class="avatar ${extra} ${profile.online?"online":""}">${content}</div>`; }
function watchFriendProfiles() {
  const ids=[...new Set(chats.map(otherUid).filter(Boolean))];
  Object.keys(profileUnsubs).forEach(uid=>{if(!ids.includes(uid)){profileUnsubs[uid]();delete profileUnsubs[uid];delete profileCache[uid];}});
  ids.forEach(uid=>{if(profileUnsubs[uid])return; profileUnsubs[uid]=db.collection("users").doc(uid).onSnapshot(doc=>{profileCache[uid]=doc.exists?doc.data():{};renderChats();renderFriends();if(currentChat&&otherUid(currentChat)===uid)renderThreadStatus(uid);},err=>console.warn("Profile status",err));});
}
function setPresence(online) { if(!currentUser||!db)return db; return db.collection("users").doc(currentUser.uid).update({online,lastSeen:firebase.firestore.FieldValue.serverTimestamp()}).catch(err=>console.warn("Presence update",err)); }
function renderThreadStatus(uid) { const p=profileCache[uid]||{}; $("#threadStatus").textContent=p.online?"● В сети":p.lastSeen?.toDate?"Был(а) недавно":"iPulse"; $("#threadStatus").classList.toggle("is-online",!!p.online); }
function setupAvatarPicker(data) {
  $("#myAvatar").textContent=data.avatarEmoji||((currentUser.displayName||currentUser.email.split("@")[0])[0]||"i").toUpperCase();
  if(window.stopMyProfile)window.stopMyProfile();
  window.stopMyProfile=db.collection("users").doc(currentUser.uid).onSnapshot(doc=>{if(!doc.exists)return;const d=doc.data();$("#myAvatar").textContent=d.avatarEmoji||((currentUser.displayName||currentUser.email.split("@")[0])[0]||"i").toUpperCase();$("#avatarPicker").querySelectorAll("button").forEach(b=>b.classList.toggle("chosen",b.dataset.emoji===d.avatarEmoji));$("#profileStatus").textContent=d.online?"● В сети":"○ Не в сети";});
  $("#avatarPicker").innerHTML=AVATARS.map(e=>`<button type="button" class="avatar-choice ${data.avatarEmoji===e?"chosen":""}" data-emoji="${e}">${e}</button>`).join("");
  $("#avatarPicker").querySelectorAll("button").forEach(b=>b.onclick=async()=>{try{await db.collection("users").doc(currentUser.uid).update({avatarEmoji:b.dataset.emoji});toast("Аватар обновлён");}catch(e){console.error(e);toast("Не удалось сохранить аватар. Проверь правила Firestore.");}});
}
function startChats() {
  stopLiveListeners();
  stopChats=db.collection("chats").where("participants","array-contains",currentUser.uid).onSnapshot(snapshot=>{
    chats=snapshot.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.updatedAt?.toMillis?.()||0)-(a.updatedAt?.toMillis?.()||0));
    watchFriendProfiles(); renderChats(); renderFriends();
    if(currentChat && !snapshot.docs.some(d=>d.id===currentChat.id)) { currentChat=null; showPage("chats"); }
  },err=>{console.error(err);toast("Не удалось загрузить чаты. Проверь правила Firestore.");});
}
function renderChats() {
  const q=$("#search").value.toLowerCase();
  $("#chatList").innerHTML=chats.filter(c=>(c.memberNames?.[otherUid(c)]||"Друг").toLowerCase().includes(q)).map(c=>{
    const uid=otherUid(c), name=c.memberNames?.[uid]||"Пользователь iPulse", profile=profileCache[uid]||{};
    const status=profile.online?"В сети":profile.lastSeen?.toDate?"Не в сети":"iPulse";
    return `<div class="chat" data-id="${c.id}">${avatarMarkup(name,profile)}<div class="chatinfo"><div class="chatline"><strong>${escapeHTML(name)}</strong><small class="${profile.online?"is-online":""}">${status}</small></div><div class="preview">${escapeHTML(c.lastMessage||"Начни переписку")}</div></div></div>`;
  }).join("") || '<div class="empty"><div>♡</div><h3>Пока нет чатов</h3><p>Добавь друга по его коду iPulse.</p></div>';
  document.querySelectorAll(".chat[data-id]").forEach(el=>el.onclick=()=>openChat(el.dataset.id));
}
function otherUid(chat) { return (chat.participants||[]).find(uid=>uid!==currentUser.uid)||""; }
function renderFriends() {
  const unique=new Map(); chats.forEach(c=>{const uid=otherUid(c); if(uid) unique.set(uid,c.memberNames?.[uid]||"Пользователь iPulse");});
  $("#friendList").innerHTML=[...unique.entries()].map(([uid,name])=>{const p=profileCache[uid]||{};return `<div class="friend">${avatarMarkup(name,p)}<div><strong>${escapeHTML(name)}</strong><small class="${p.online?"is-online":""}">${p.online?"В сети":"Не в сети"}</small></div></div>`;}).join("") || '<p class="hint">Друзей пока нет.</p>';
}
function openChat(id) {
  const chat=chats.find(c=>c.id===id); if(!chat)return; currentChat=chat;
  const uid=otherUid(chat); $("#threadName").textContent=chat.memberNames?.[uid]||"Пользователь iPulse"; renderThreadStatus(uid);
  if(stopMessages) stopMessages();
  stopMessages=db.collection("chats").doc(id).collection("messages").orderBy("createdAt").onSnapshot(snapshot=>{
    $("#messages").innerHTML=snapshot.docs.map(d=>{const m=d.data();return `<div class="bubble ${m.senderUid===currentUser.uid?"out":""}">${escapeHTML(m.text)}</div>`;}).join("");
    $("#messages").scrollTop=$("#messages").scrollHeight;
  },err=>{console.error(err);toast("Не удалось загрузить сообщения.");});
  showPage("thread");
}
$("#back").onclick=()=>showPage("chats");
async function send(text) {
  const value=text.trim(); if(!value||!currentChat)return;
  const chatRef=db.collection("chats").doc(currentChat.id);
  try {
    await chatRef.collection("messages").add({senderUid:currentUser.uid,text:value,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
    await chatRef.update({lastMessage:value,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
  } catch(error) { console.error(error);toast("Сообщение не отправлено. Проверь подключение."); }
}
$("#send").onclick=()=>{const v=$("#messageInput").value; $("#messageInput").value=""; send(v);};
$("#messageInput").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("#send").click();}});
$("#search").oninput=renderChats;
$("#addFriend").onclick=async()=>{
  const code=$("#friendCode").value.trim().toUpperCase();
  if(!/^(?:IP-[A-Z0-9]{6}|IP-\d{3}-\d{3})$/.test(code)){ $("#friendStatus").textContent="Проверь код. Формат: IP-XXXXXX."; return; }
  $("#addFriend").disabled=true; $("#friendStatus").textContent="Ищем пользователя…";
  try {
    const found=await db.collection("users").where("friendCode","==",code).limit(1).get();
    if(found.empty){$("#friendStatus").textContent="Пользователь с таким кодом не найден.";return;}
    const friend=found.docs[0], friendUid=friend.id;
    if(friendUid===currentUser.uid){$("#friendStatus").textContent="Это твой собственный код 🙂";return;}
    const existing=await db.collection("chats").where("participants","array-contains",currentUser.uid).get();
    let chat=existing.docs.find(d=>(d.data().participants||[]).includes(friendUid));
    if(!chat){
      const myName=currentUser.displayName||currentUser.email.split("@")[0];
      const friendName=friend.data().displayName||"Пользователь iPulse";
      const ref=await db.collection("chats").add({participants:[currentUser.uid,friendUid],memberNames:{[currentUser.uid]:myName,[friendUid]:friendName},lastMessage:"",createdAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
      chat={id:ref.id};
    }
    $("#friendStatus").textContent="Пользователь найден! Чат готов."; $("#friendCode").value=""; toast("Друг добавлен!");
    setTimeout(()=>{const c=chats.find(x=>x.id===chat.id); if(c)openChat(c.id);},500);
  } catch(error){console.error(error);$("#friendStatus").textContent="Ошибка доступа к базе. Проверь правила Firestore.";}
  finally{$("#addFriend").disabled=false;}
};
$("#stickers").onclick=()=>$("#stickerTray").classList.toggle("hidden");
$("#stickerTray").innerHTML=["💜","✨","🥹","😂","🫶","🔥","🐱","🌙"].map(e=>`<button>${e}</button>`).join("");
$("#stickerTray").querySelectorAll("button").forEach(b=>b.onclick=()=>{send(b.textContent);$("#stickerTray").classList.add("hidden");});
$("#photo").onclick=()=>toast("Отправка фото появится в следующем обновлении");
$("#newChat").onclick=()=>{showPage("friends");toast("Добавь друга по коду");};
$("#signOut").onclick=async()=>{await setPresence(false);auth?.signOut().catch(e=>toast(e.message));};
window.addEventListener("beforeunload",()=>{if(currentUser&&db)db.collection("users").doc(currentUser.uid).update({online:false,lastSeen:firebase.firestore.FieldValue.serverTimestamp()}).catch(()=>{});});

function setAuthMode(mode){
  authMode=mode; const registering=mode==="register";
  $("#authTitle").textContent=registering?"Создать аккаунт":"Добро пожаловать";
  $("#authSubtitle").textContent=registering?"Зарегистрируйся в iPulse с помощью электронной почты.":"Войди в свой аккаунт iPulse.";
  $("#nameField").classList.toggle("hidden",!registering); $("#confirmField").classList.toggle("hidden",!registering);
  $("#resetPassword").classList.toggle("hidden",registering); $("#authSubmit").textContent=registering?"Создать аккаунт":"Войти";
  $("#loginMode").classList.toggle("mode-active",!registering); $("#registerMode").classList.toggle("mode-active",registering);
  $("#passwordInput").autocomplete=registering?"new-password":"current-password"; authStatus("");
}
$("#loginMode").onclick=()=>setAuthMode("login"); $("#registerMode").onclick=()=>setAuthMode("register");
$("#authSubmit").onclick=async()=>{
  const email=$("#emailInput").value.trim(), password=$("#passwordInput").value;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){authStatus("Введи корректный адрес электронной почты.");return;}
  if(password.length<6){authStatus("Пароль должен содержать минимум 6 символов.");return;}
  if(!auth){authStatus("Firebase не загрузился. Обнови страницу.");return;}
  const button=$("#authSubmit"); button.disabled=true; authStatus(authMode==="register"?"Создаём аккаунт…":"Выполняем вход…");
  try{
    if(authMode==="register"){
      const name=$("#nameInput").value.trim(), confirm=$("#confirmInput").value;
      if(!name){authStatus("Напиши, как тебя называть.");return;}
      if(password!==confirm){authStatus("Пароли не совпадают.");return;}
      const credential=await auth.createUserWithEmailAndPassword(email,password); await credential.user.updateProfile({displayName:name});
      toast("Аккаунт iPulse создан!");
    }else{await auth.signInWithEmailAndPassword(email,password);toast("С возвращением!");}
  }catch(error){console.error(error);authStatus(authError(error));}finally{button.disabled=false;}
};
$("#resetPassword").onclick=async()=>{const email=$("#emailInput").value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){authStatus("Сначала введи свою электронную почту.");return;}try{await auth.sendPasswordResetEmail(email);authStatus("Если аккаунт существует, письмо для сброса пароля отправлено.");}catch(error){authStatus(authError(error));}};
function authError(error){const map={"auth/invalid-email":"Проверь адрес электронной почты.","auth/user-disabled":"Этот аккаунт отключён.","auth/user-not-found":"Аккаунт не найден. Зарегистрируйся.","auth/wrong-password":"Неверный пароль.","auth/invalid-credential":"Неверная почта или пароль.","auth/email-already-in-use":"Этот адрес уже зарегистрирован. Попробуй войти.","auth/weak-password":"Выбери более надёжный пароль (минимум 6 символов).","auth/too-many-requests":"Слишком много попыток. Попробуй позже.","auth/network-request-failed":"Проблема с интернетом. Проверь подключение."};return map[error.code]||("Не удалось выполнить действие: "+(error.message||error.code||"неизвестная ошибка"));}
if(auth&&db){auth.onAuthStateChanged(async user=>{if(user){showApp(user);try{const data=await ensureUserProfile(user);setupAvatarPicker(data);await setPresence(true);presenceTimer=setInterval(()=>setPresence(true),60000);startChats();}catch(error){console.error(error);toast("Не удалось подготовить профиль. Проверь правила Firestore.");}}else{stopLiveListeners();chats=[];currentChat=null;profileCache={};showAuth();}});}else{showAuth();authStatus("Не удалось подключиться к Firebase.");}
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
