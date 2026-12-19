const firebaseConfig = {
  apiKey: "AIzaSyAD36Ou9LTgfr8kaPTgBSENipCDdOzs-Bs",
  authDomain: "ipulse-e7193.firebaseapp.com",
  projectId: "ipulse-e7193",
  storageBucket: "ipulse-e7193.firebasestorage.app",
  messagingSenderId: "132158625496",
  appId: "1:132158625496:web:80f0377aaebd7e7fe629ad"
};

let auth = null;
let confirmationResult = null;
let recaptchaVerifier = null;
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
function showApp(user){ currentUser=user; $("#authGate").classList.add("hidden"); document.querySelector("header").style.display="flex"; document.querySelector("main").style.display="block"; document.querySelector(".tabbar").style.display="flex"; if(user && user.displayName){$("#profile h2").textContent=user.displayName; $("#profile .profile p").textContent=user.phoneNumber||"Аккаунт iPulse"; $("#profile .avatar.big").textContent=(user.displayName.trim()[0]||"i").toUpperCase();} }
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

function makeRecaptcha(){
  if(recaptchaVerifier){try{recaptchaVerifier.clear()}catch(e){}}
  recaptchaVerifier = new firebase.auth.RecaptchaVerifier("recaptcha-container", {size:"normal", "expired-callback":()=>authStatus("Проверка истекла. Попробуй ещё раз.")});
  return recaptchaVerifier.render();
}
$("#sendCode").onclick=async()=>{
  const phone=$("#phoneInput").value.trim();
  if(!/^\+[1-9]\d{7,14}$/.test(phone)){authStatus("Введи номер в международном формате, например +31612345678.");return;}
  if(!auth){authStatus("Firebase не загрузился. Обнови страницу и попробуй снова.");return;}
  $("#sendCode").disabled=true; authStatus("Подготавливаем проверку безопасности…");
  try{
    await makeRecaptcha();
    confirmationResult=await auth.signInWithPhoneNumber(phone,recaptchaVerifier);
    $("#codeStep").classList.remove("hidden"); $("#phoneInput").disabled=true; $("#sendCode").classList.add("hidden");
    $("#authTitle").textContent="Проверь SMS"; $("#authSubtitle").textContent="Мы отправили код на "+phone+"."; authStatus("Код отправлен. Проверь сообщения на телефоне.");
  }catch(error){console.error(error);authStatus(authError(error));try{if(recaptchaVerifier)recaptchaVerifier.clear()}catch(e){}recaptchaVerifier=null;}
  finally{$("#sendCode").disabled=false;}
};
$("#verifyCode").onclick=async()=>{
  const code=$("#codeInput").value.trim();
  if(!confirmationResult){authStatus("Сначала запроси SMS-код.");return;}
  if(!/^\d{6}$/.test(code)){authStatus("Введи шестизначный код из SMS.");return;}
  $("#verifyCode").disabled=true;
  try{
    const result=await confirmationResult.confirm(code);
    const name=$("#nameInput").value.trim();
    if(name && !result.user.displayName) await result.user.updateProfile({displayName:name});
    showApp(auth.currentUser); toast("Добро пожаловать в iPulse!");
  }catch(error){console.error(error);authStatus(authError(error));}
  finally{$("#verifyCode").disabled=false;}
};
function authError(error){const map={"auth/invalid-phone-number":"Неверный формат номера телефона.","auth/too-many-requests":"Слишком много попыток. Попробуй позже.","auth/quota-exceeded":"Лимит SMS исчерпан. Проверь тариф и лимиты Firebase.","auth/captcha-check-failed":"Проверка reCAPTCHA не прошла. Попробуй ещё раз.","auth/invalid-verification-code":"Неверный SMS-код. Проверь его и попробуй снова.","auth/code-expired":"Срок действия кода истёк. Запроси новый."};return map[error.code]||("Не удалось выполнить вход: "+(error.message||error.code||"неизвестная ошибка"));}
if(auth){auth.onAuthStateChanged(user=>{if(user)showApp(user);else showAuth()});}else{showAuth();authStatus("Не удалось подключиться к Firebase. Проверь интернет и настройки проекта.");}
renderChats();if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
