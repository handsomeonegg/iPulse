const $=s=>document.querySelector(s);
const initial=[{id:"maya",name:"Maya",initial:"M",online:true,last:"Да! Очень красиво ✨",time:"сейчас",messages:[["Ты видел новые фотографии? ✨",false],["Да! Очень красиво",true]]},{id:"leo",name:"Leo",initial:"L",online:false,last:"Скинь голосовое, когда сможешь",time:"вчера",messages:[["Скинь голосовое, когда сможешь",false]]},{id:"nina",name:"Nina",initial:"N",online:false,last:"Отправила тебе стикеры 💜",time:"вчера",messages:[["Отправила тебе стикеры 💜",false]]}];
let chats=JSON.parse(localStorage.getItem("ipulse-chats")||"null")||initial, current=null;
function save(){localStorage.setItem("ipulse-chats",JSON.stringify(chats))}
function toast(t){let x=$("#toast");x.textContent=t;x.classList.add("show");setTimeout(()=>x.classList.remove("show"),1800)}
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
renderChats();if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));