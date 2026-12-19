const firebaseConfig = {
  apiKey: "AIzaSyAD36Ou9LTgfr8kaPTgBSENipCDdOzs-Bs",
  authDomain: "ipulse-e7193.firebaseapp.com",
  projectId: "ipulse-e7193",
  storageBucket: "ipulse-e7193.firebasestorage.app",
  messagingSenderId: "132158625496",
  appId: "1:132158625496:web:80f0377aaebd7e7fe629ad"
};

let auth = null, db = null, authMode = "login", currentUser = null;
let chats = [], friends = [], currentChat = null;
let unsubChats = null, unsubFriends = null, unsubMessages = null;
try {
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  auth = firebase.auth(); db = firebase.firestore(); auth.languageCode = "ru";
} catch (error) { console.error(error); }

const $ = s => document.querySelector(s);
function toast(t) { const x = $("#toast"); x.textContent = t; x.classList.add("show"); setTimeout(() => x.classList.remove("show"), 2200); }
function authStatus(t) { $("#authStatus").textContent = t; }
function escapeHTML(s) { return String(s || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function showAuth() { $("#authGate").classList.remove("hidden"); document.querySelector("header").style.display="none"; document.querySelector("main").style.display="none"; document.querySelector(".tabbar").style.display="none"; }
function showApp(user) {
  currentUser = user; $("#authGate").classList.add("hidden");
  document.querySelector("header").style.display="flex"; document.querySelector("main").style.display="block"; document.querySelector(".tabbar").style.display="flex";
  const label = user.displayName || (user.email || "iPulse").split("@")[0];
  $("#profile h2").textContent = label; $("#profile .profile p").textContent = user.email || "Аккаунт iPulse";
  $("#profile .avatar.big").textContent = (label.trim()[0] || "i").toUpperCase();
}
function showPage(id) { document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === id)); document.querySelectorAll(".tab").forEach(b => b.classList.toggle("selected", b.dataset.page === id)); $(".tabbar").style.display = id === "thread" ? "none" : "flex"; }
document.querySelectorAll(".tab").forEach(b => b.onclick = () => showPage(b.dataset.page));

async function ensureUserProfile(user) {
  const ref = db.collection("users").doc(user.uid), snap = await ref.get();
  if (snap.exists) return snap.data();
  let code = "";
  for (let i=0; i<8; i++) {
    code = "IP-" + Math.random().toString(36).slice(2,8).toUpperCase();
    const collision = await db.collection("users").where("friendCode", "==", code).limit(1).get();
    if (collision.empty) break;
  }
  const profile = { displayName: user.displayName || (user.email || "Пользователь").split("@")[0], friendCode: code, createdAt: firebase.firestore.FieldValue.serverTimestamp() };
  await ref.set(profile); return profile;
}
function stopLive() { if (unsubChats) unsubChats(); if (unsubFriends) unsubFriends(); if (unsubMessages) unsubMessages(); unsubChats=unsubFriends=unsubMessages=null; }
async function startLive() {
  stopLive();
  const uid = currentUser.uid;
  const profileSnap = await db.collection("users").doc(uid).get();
  const profile = profileSnap.data() || {};
  $("#friendCodeDisplay").textContent = profile.friendCode || "Код загружается…";
  $("#profile .code").textContent = profile.friendCode || "iPulse";
  unsubFriends = db.collection("friendships").where("participants", "array-contains", uid).onSnapshot(async snap => {
    const rows = await Promise.all(snap.docs.map(async d => {
      const otherUid = d.data().participants.find(x => x !== uid);
      const u = await db.collection("users").doc(otherUid).get();
      return { id: otherUid, name: u.exists ? u.data().displayName : "Пользователь", initial: (u.exists ? u.data().displayName : "П").charAt(0).toUpperCase() };
    }));
    friends = rows; renderFriends();
  }, err => toast("Ошибка друзей: " + err.message));
  unsubChats = db.collection("chats").where("participants", "array-contains", uid).onSnapshot(async snap => {
    const rows = await Promise.all(snap.docs.map(async d => {
      const data = d.data(), otherUid = data.participants.find(x => x !== uid);
      const u = await db.collection("users").doc(otherUid).get();
      return { id:d.id, otherUid, name:u.exists?u.data().displayName:"Пользователь", initial:(u.exists?u.data().displayName:"П").charAt(0).toUpperCase(), last:data.lastMessage||"Начни переписку", time:data.updatedAt?.toDate ? data.updatedAt.toDate().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}) : "" };
    }));
    chats = rows.sort((a,b)=>(b.time||"").localeCompare(a.time||"")); renderChats();
  }, err => toast("Ошибка чатов: " + err.message));
}
function renderChats() {
  const q = $("#search").value.toLowerCase();
  $("#chatList").innerHTML = chats.filter(c => c.name.toLowerCase().includes(q)).map(c => `<div class="chat" data-id="${escapeHTML(c.id)}"><div class="avatar">${escapeHTML(c.initial)}</div><div class="chatinfo"><div class="chatline"><strong>${escapeHTML(c.name)}</strong><small>${escapeHTML(c.time)}</small></div><div class="preview">${escapeHTML(c.last)}</div></div></div>`).join("") || '<p class="hint">Пока нет чатов. Добавь друга по его коду.</p>';
  document.querySelectorAll(".chat").forEach(el => el.onclick = () => openChat(el.dataset.id));
}
function renderFriends() {
  $("#friendList").innerHTML = friends.map(f => `<div class="friend"><div class="avatar">${escapeHTML(f.initial)}</div><div><strong>${escapeHTML(f.name)}</strong><small>Друг iPulse</small></div></div>`).join("") || '<p class="hint">Пока нет друзей. Поделись своим кодом или добавь друга.</p>';
}
function openChat(id) {
  currentChat = chats.find(c => c.id === id); if (!currentChat) return;
  $("#threadName").textContent = currentChat.name;
  if (unsubMessages) unsubMessages();
  unsubMessages = db.collection("chats").doc(id).collection("messages").orderBy("createdAt","asc").onSnapshot(snap => {
    $("#messages").innerHTML = snap.docs.map(d => { const m=d.data(); return `<div class="bubble ${m.senderUid===currentUser.uid?"out":""}">${escapeHTML(m.text)}</div>`; }).join("");
    $("#messages").scrollTop = $("#messages").scrollHeight;
  }, err => toast("Не удалось загрузить сообщения: " + err.message));
  showPage("thread");
}
$("#back").onclick = () => showPage("chats");
async function sendMessage(text) {
  const value = text.trim(); if (!value || !currentChat) return;
  if (value.length > 4000) { toast("Сообщение слишком длинное"); return; }
  const chatRef = db.collection("chats").doc(currentChat.id), now = firebase.firestore.FieldValue.serverTimestamp();
  try {
    await chatRef.collection("messages").add({ senderUid:currentUser.uid, text:value, createdAt:now });
    await chatRef.update({ lastMessage:value, updatedAt:now });
  } catch (e) { toast("Не удалось отправить: " + e.message); }
}
$("#send").onclick = () => { const input=$("#messageInput"), value=input.value; input.value=""; sendMessage(value); };
$("#messageInput").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("#send").click();}});
$("#search").oninput = renderChats;
$("#copyCode").onclick = async () => { const code=$("#friendCodeDisplay").textContent; try { await navigator.clipboard.writeText(code); toast("Код скопирован"); } catch { toast("Твой код: "+code); } };
$("#addFriend").onclick = async () => {
  const code=$("#friendCode").value.trim().toUpperCase(); if (!/^IP-[A-Z0-9]{6}$/.test(code)) { $("#friendStatus").textContent="Проверь код. Формат: IP-XXXXXX."; return; }
  const button=$("#addFriend"); button.disabled=true; $("#friendStatus").textContent="Ищем пользователя…";
  try {
    const found=await db.collection("users").where("friendCode","==",code).limit(1).get();
    if(found.empty){$("#friendStatus").textContent="Пользователь с таким кодом не найден.";return;}
    const other=found.docs[0]; if(other.id===currentUser.uid){$("#friendStatus").textContent="Это твой собственный код 🙂";return;}
    const ids=[currentUser.uid,other.id].sort(), pairId=ids.join("_");
    const batch=db.batch();
    batch.set(db.collection("friendships").doc(pairId),{participants:ids,createdAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
    batch.set(db.collection("chats").doc(pairId),{participants:ids,lastMessage:"Вы начали общение в iPulse",updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
    await batch.commit(); $("#friendStatus").textContent=(other.data().displayName||"Пользователь")+" добавлен(а) в друзья!"; $("#friendCode").value="";
  } catch(e) { $("#friendStatus").textContent="Ошибка: "+e.message; }
  finally { button.disabled=false; }
};
$("#stickers").onclick=()=>$("#stickerTray").classList.toggle("hidden");
$("#stickerTray").innerHTML=["💜","✨","🥹","😂","🫶","🔥","🐱","🌙"].map(e=>`<button>${e}</button>`).join("");
$("#stickerTray").querySelectorAll("button").forEach(b=>b.onclick=()=>{sendMessage(b.textContent);$("#stickerTray").classList.add("hidden");});
$("#photo").onclick=()=>toast("Фото добавим следующим обновлением");
$("#newChat").onclick=()=>{showPage("friends");toast("Добавь друга по его коду");};
$("#signOut").onclick=()=>auth?.signOut().catch(e=>toast(e.message));

function setAuthMode(mode) {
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
  if(!auth||!db){authStatus("Firebase не загрузился. Обнови страницу.");return;}
  const button=$("#authSubmit");button.disabled=true;authStatus(authMode==="register"?"Создаём аккаунт…":"Выполняем вход…");
  try {
    if(authMode==="register") {
      const name=$("#nameInput").value.trim(), confirm=$("#confirmInput").value;
      if(!name){authStatus("Напиши, как тебя называть.");return;} if(password!==confirm){authStatus("Пароли не совпадают.");return;}
      const credential=await auth.createUserWithEmailAndPassword(email,password);
      await credential.user.updateProfile({displayName:name}); await ensureUserProfile(credential.user);
      showApp(auth.currentUser); toast("Аккаунт iPulse создан!");
    } else {
      await auth.signInWithEmailAndPassword(email,password); const profile=await ensureUserProfile(auth.currentUser);
      if(!auth.currentUser.displayName && profile.displayName) await auth.currentUser.updateProfile({displayName:profile.displayName});
      showApp(auth.currentUser); toast("С возвращением!");
    }
  } catch(error) { console.error(error); authStatus(authError(error)); }
  finally { button.disabled=false; }
};
$("#resetPassword").onclick=async()=>{const email=$("#emailInput").value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){authStatus("Сначала введи свою электронную почту.");return;}try{await auth.sendPasswordResetEmail(email);authStatus("Если аккаунт существует, письмо для сброса пароля отправлено.");}catch(e){authStatus(authError(e));}};
function authError(e){const map={"auth/invalid-email":"Проверь адрес электронной почты.","auth/user-disabled":"Этот аккаунт отключён.","auth/user-not-found":"Аккаунт не найден. Зарегистрируйся.","auth/wrong-password":"Неверный пароль.","auth/invalid-credential":"Неверная почта или пароль.","auth/email-already-in-use":"Этот адрес уже зарегистрирован. Попробуй войти.","auth/weak-password":"Выбери более надёжный пароль.","auth/too-many-requests":"Слишком много попыток. Попробуй позже.","auth/network-request-failed":"Проверь подключение к интернету."};return map[e.code]||("Не удалось выполнить действие: "+(e.message||e.code||"неизвестная ошибка"));}
if(auth){auth.onAuthStateChanged(async user=>{if(user){try{await ensureUserProfile(user);showApp(user);await startLive();}catch(e){console.error(e);showApp(user);toast("Не удалось подключить базу. Проверь Firestore Rules.");}}else{stopLive();showAuth();}});}else{showAuth();authStatus("Не удалось подключиться к Firebase.");}
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
