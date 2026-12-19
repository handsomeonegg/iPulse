const firebaseConfig = {
  apiKey: "AIzaSyAD36Ou9LTgfr8kaPTgBSENipCDdOzs-Bs",
  authDomain: "ipulse-e7193.firebaseapp.com",
  projectId: "ipulse-e7193",
  storageBucket: "ipulse-e7193.firebasestorage.app",
  messagingSenderId: "132158625496",
  appId: "1:132158625496:web:80f0377aaebd7e7fe629ad"
};

let auth = null;
let authMode = "login";
let currentUser = null;
try {
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  auth.languageCode = "ru";
} catch (error) {
  console.error(error);
}

const $=s=>document.querySelector(s);
const initial=[{id:"maya",name:"Maya",initial:"M",online:true,last:"Да! Очень красиво ✨",time:"сейчас",messages:[["Ты видел новые фотографии? ✨",false],["Да! Очень красиво",true]]},{id:"leo",name:"Leo",initial:"L",online:false,last:"Скинь голосовое, когда сможешь",time:"вчера",messages:[["Скинь голосовое, когда сможешь",false]]},{id:"nina",name:"Nina",initial:"N",online:false,last:"Отправила тебе стикеры 💜",time:"вчера",messages:[["Отправила тебе стикеры 💜",false]]}];
let chats=JSON.parse(localStorage.getItem("ipulse-chats")||"null")||initial, current=null;
function save(){localStorage.setItem("ipulse-chats",JSON.stringify(chats))}
function toast(t){let x=$("#toast");x.textContent=t;x.classList.add("show");setTimeout(()=>x.classList.remove("show"),1800)}
function authStatus(t){$("#authStatus").textContent=t}
function showAuth(){ $("#authGate").classList.remove("hidden"); document.querySelector("header").style.display="none"; document.querySelector("main").style.display="none"; document.querySelector(".tabbar").style.display="none"; }
function showApp(user){ currentUser=user; $("#authGate").classList.add("hidden"); document.querySelector("header").style.display="flex"; document.querySelector("main").style.display="block"; document.querySelector(".tabbar").style.display="flex"; if(user){const label=user.displayName||((user.email||"iPulse").split("@")[0]);$("#profile h2").textContent=label; $("#profile .profile p").textContent=user.email||"Аккаунт iPulse"; $("#profile .avatar.big").textContent=(label.trim()[0]||"i").toUpperCase();} }
function showPage(id){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===id));document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("selected",b.dataset.page===id));$(".tabbar").style.display=id==="thread"?"none":"flex"}
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>showPage(b.dataset.page));
function renderChats(){let q=$("#search").value.toLowerCase();$("#chatList").innerHTML=chats.filter(c=>c.name.toLowerCase().includes(q)).map(c=>`<div class="chat" data-id="${c.id}"><div class="avatar ${c.online?"online":""}">${c.initial}</div><div class="chatinfo"><div class="chatline"><strong>${c.name}</strong><small>${c.time||""}</small></div><div class="preview">${c.last||"Начни переписку"}</div></div></div>`).join("");document.querySelectorAll(".chat").forEach(el=>el.onclick=()=>openChat(el.dataset.id))}
function openChat(id){current=chats.find(c=>c.id===id);$("#threadName").textContent=current.name;renderMessages();showPage("thread")}
function renderMessages(){$("#messages").innerHTML=current.messages.map(m=>`<div class="bubble ${m[1]?"out":""}">${escapeHTML(m[0])}</div>`).join("");$("#messages").scrollTop=$("#messages").scrollHeight}
function escapeHTML(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("#back").onclick=()=>{showPage("chats");renderChats()};
function send(t){t=t.trim();if(!t||!current)return;current.messages.push([t,true]);current.last=t;current.time="сейчас";save();renderMessages();renderChats()}
$("#send").onclick=()=>{send($("#messageInput").value);$("#messageInput").value=""};
$("#messageInput").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("#send").click()}});
$("#search").oninput=renderChats;
$("#copyCode").onclick=()=>{navigator.clipboard?.writeText("IP-482-916").then(()=>toast("Код скопирован")).catch(()=>toast("Твой код: IP-482-916"))};
$("#addFriend").onclick=()=>{let code=$("#friendCode").value.trim().toUpperCase();let known={"IP-205-741":["Maya","M"],"IP-638-104":["Leo","L"],"IP-917-332":["Nina","N"]};if(!known[code]){$("#friendStatus").textContent="В демо доступны коды IP-205-741, IP-638-104 и IP-917-332.";return}let [name,initial]=known[code];if(!chats.some(c=>c.name===name)){chats.unshift({id:code,name,initial,online:false,last:"Вы теперь друзья",messages:[]});save();renderChats()}$("#friendStatus").textContent=name+" добавлен(а)!";$("#friendCode").value=""};
$("#friendList").innerHTML=[["Maya","M",true],["Leo","L",false],["Nina","N",false]].map(f=>`<div class="friend"><div class="avatar ${f[2]?"online":""}">${f[1]}</div><div><strong>${f[0]}</strong><small>${f[2]?"В сети":"Недавно"} </small></div></div>`).join("");
$("#stickers").onclick=()=>$("#stickerTray").classList.toggle("hidden");
$("#stickerTray").innerHTML=["💜","✨","🥹","😂","🫶","🔥","🐱","🌙"].map(e=>`<button>${e}</button>`).join("");$("#stickerTray").querySelectorAll("button").forEach(b=>b.onclick=()=>{send(b.textContent);$("#stickerTray").classList.add("hidden")});
$("#photo").onclick=()=>toast("Прикрепление медиа появится в следующей версии");
$("#newChat").onclick=()=>{showPage("friends");toast("Добавь друга по коду")};
$("#signOut").onclick=()=>auth?.signOut().catch(e=>toast(e.message));

function setAuthMode(mode){
  authMode=mode;
  const registering=mode==="register";
  $("#authTitle").textContent=registering?"Создать аккаунт":"Добро пожаловать";
  $("#authSubtitle").textContent=registering?"Зарегистрируйся в iPulse с помощью электронной почты.":"Войди в свой аккаунт iPulse.";
  $("#nameField").classList.toggle("hidden",!registering);
  $("#confirmField").classList.toggle("hidden",!registering);
  $("#resetPassword").classList.toggle("hidden",registering);
  $("#authSubmit").textContent=registering?"Создать аккаунт":"Войти";
  $("#loginMode").classList.toggle("mode-active",!registering);
  $("#registerMode").classList.toggle("mode-active",registering);
  $("#passwordInput").autocomplete=registering?"new-password":"current-password";
  authStatus("");
}
$("#loginMode").onclick=()=>setAuthMode("login");
$("#registerMode").onclick=()=>setAuthMode("register");
$("#authSubmit").onclick=async()=>{
  const email=$("#emailInput").value.trim();
  const password=$("#passwordInput").value;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){authStatus("Введи корректный адрес электронной почты.");return;}
  if(password.length<6){authStatus("Пароль должен содержать минимум 6 символов.");return;}
  if(!auth){authStatus("Firebase не загрузился. Обнови страницу и попробуй снова.");return;}
  const button=$("#authSubmit");button.disabled=true;authStatus(authMode==="register"?"Создаём аккаунт…":"Выполняем вход…");
  try{
    if(authMode==="register"){
      const name=$("#nameInput").value.trim();
      const confirm=$("#confirmInput").value;
      if(!name){authStatus("Напиши, как тебя называть.");return;}
      if(password!==confirm){authStatus("Пароли не совпадают.");return;}
      const credential=await auth.createUserWithEmailAndPassword(email,password);
      await credential.user.updateProfile({displayName:name});
      showApp(auth.currentUser);toast("Аккаунт iPulse создан!");
    }else{
      await auth.signInWithEmailAndPassword(email,password);
      showApp(auth.currentUser);toast("С возвращением!");
    }
  }catch(error){console.error(error);authStatus(authError(error));}
  finally{button.disabled=false;}
};
$("#resetPassword").onclick=async()=>{
  const email=$("#emailInput").value.trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){authStatus("Сначала введи свою электронную почту.");return;}
  try{await auth.sendPasswordResetEmail(email);authStatus("Если аккаунт с таким адресом существует, письмо для сброса пароля отправлено.");}
  catch(error){authStatus(authError(error));}
};
function authError(error){const map={"auth/invalid-email":"Проверь адрес электронной почты.","auth/user-disabled":"Этот аккаунт отключён.","auth/user-not-found":"Аккаунт не найден. Зарегистрируйся.","auth/wrong-password":"Неверный пароль.","auth/invalid-credential":"Неверная почта или пароль.","auth/email-already-in-use":"Этот адрес уже зарегистрирован. Попробуй войти.","auth/weak-password":"Выбери более надёжный пароль (минимум 6 символов).","auth/too-many-requests":"Слишком много попыток. Попробуй позже.","auth/network-request-failed":"Проблема с интернетом. Проверь подключение."};return map[error.code]||("Не удалось выполнить действие: "+(error.message||error.code||"неизвестная ошибка"));}
if(auth){auth.onAuthStateChanged(user=>{if(user)showApp(user);else showAuth()});}else{showAuth();authStatus("Не удалось подключиться к Firebase. Проверь интернет и настройки проекта.");}
renderChats();if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
