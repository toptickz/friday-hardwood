let installPrompt=null,phoneMenu=false;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;render()});
window.addEventListener("appinstalled",()=>{installPrompt=null;render()});
function togglePhoneMenu(){phoneMenu=!phoneMenu;document.body.classList.toggle("phoneMenu",phoneMenu)}
function closePhoneMenu(){phoneMenu=false;document.body.classList.remove("phoneMenu")}
async function installGame(){if(installPrompt){await installPrompt.prompt();installPrompt=null;render()}else go("Phone app")}
function phonePage(){return '<h1>Play on your phone</h1><section class="card"><div class="row"><img src="icons/icon-192.png" width="56" height="56" alt="Friday Hardwood icon"><h2>Friday Hardwood</h2></div><p>Install this game from a secure website to launch it from your home screen.</p><button class="primary" onclick="installGame()" '+(installPrompt?"":"disabled")+'>Install app</button><h3>iPhone or iPad</h3><p>Open the game in Safari, tap Share, then Add to Home Screen.</p><h3>Android</h3><p>Open in Chrome and choose Install app from its menu.</p><p class="muted">Offline play is available after the first visit over HTTPS or localhost. A local Wi-Fi address can be used for browser play.</p></section><section class="card"><h2>Save transfer</h2><p>Use Coach Office to export a save on your computer and import it on your phone.</p></section>'}
const phoneBody=body;
body=function(){return page==="Phone app"?phonePage():phoneBody()};
pages.push("Phone app");
const phoneRender=render;
render=function(){phoneRender();let h=document.querySelector("header");if(h&&!h.querySelector(".menuToggle"))h.insertAdjacentHTML("afterbegin",'<button class="menuToggle" aria-label="Toggle navigation" onclick="togglePhoneMenu()">☰</button>')};
const phoneGo=go;
go=function(p){closePhoneMenu();return phoneGo(p)};
if("serviceWorker" in navigator && (location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
render();
