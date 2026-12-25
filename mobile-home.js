const mobileShortcuts=[["Overview","layout-dashboard"],["Roster","users"],["Schedule","calendar-days"],["Team polls","chart-no-axes-column"]];
function filterMobileNav(value){
  const q=value.toLowerCase();
  for(let b of document.querySelectorAll("aside nav button"))b.hidden=!b.textContent.toLowerCase().includes(q);
}
function openWelcome(){
  let old=document.getElementById("welcomeScreen");if(old?.classList){old.classList.add("open");return}
  let el=document.createElement("div");el.id="welcomeScreen";el.className="welcome-screen open";el.setAttribute("role","dialog");el.setAttribute("aria-label","Friday Hardwood home");
  el.innerHTML='<div class="welcome-panel"><div class="welcome-art"><svg viewBox="0 0 240 125" aria-hidden="true"><g fill="none" stroke="#a9d7ff" stroke-width="1.5" opacity=".6"><path d="M12 103 L68 20 H172 L228 103 Z M42 103 L87 20 M198 103 L153 20 M78 72 Q120 38 162 72 M99 103 Q120 83 141 103"/><ellipse cx="120" cy="55" rx="24" ry="10"/></g><g transform="translate(120 48) rotate(-20)"><circle r="28" fill="#ffad42" stroke="#ffcb77" stroke-width="2"/><g fill="none" stroke="#874612" stroke-width="2"><path d="M-27 0 H27 M0 -27 V27 M-21 -18 Q0 0 -21 18 M21 -18 Q0 0 21 18"/></g></g></svg><h1>Friday Hardwood</h1><p>High school basketball dynasty</p></div>'+
    '<div class="welcome-actions"><button class="primary" onclick="closeWelcome()">Continue career</button><button onclick="document.getElementById(\'welcomeFile\').click()">Import a save</button><input id="welcomeFile" type="file" accept=".json,application/json" hidden onchange="importSave(this.files[0]);closeWelcome()"><button onclick="startNewCareer()">New career</button><small>Current program · '+esc(schools[S.school].name)+' · '+(baseYear+S.season-1)+'</small></div></div>';
  document.body.appendChild(el);
}
function closeWelcome(){let el=document.getElementById("welcomeScreen");if(el?.classList)el.classList.remove("open")}
function startNewCareer(){
  if(!confirm("Start a new career? This replaces the current save. Export your save first to keep it."))return;
  init(0);closeWelcome();render();
}
function mobileControls(){
  let app=document.getElementById("app"),side=document.querySelector("aside"),header=document.querySelector("header");
  if(!app||!side||!header)return;
  if(!side.querySelector(".nav-search"))side.insertAdjacentHTML("afterbegin",'<input class="nav-search" placeholder="Search menu" aria-label="Search menu" oninput="filterMobileNav(this.value)">');
  if(!header.querySelector(".homeBrand"))header.insertAdjacentHTML("beforeend",'<button class="homeBrand" aria-label="Open game home" onclick="openWelcome()">Home</button>');
  app.insertAdjacentHTML("beforeend",'<button class="drawerShade" aria-label="Close menu" onclick="closePhoneMenu()"></button><div class="mobile-nav" aria-label="Quick navigation">'+
    mobileShortcuts.map(([p,icon])=>'<button class="'+(page===p?"active":"")+'" onclick="go(\''+p+'\')">'+(lucideIcons[icon]||"")+'<span>'+({Overview:"Home",Roster:"Roster",Schedule:"Schedule","Team polls":"Rankings"}[p])+'</span></button>').join("")+
    '<button onclick="togglePhoneMenu()" aria-label="More pages"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg><span>More</span></button></div>');
}
const mobileRender=render;
render=function(){mobileRender();mobileControls()};
if(typeof window!=="undefined"&&window.matchMedia&&window.matchMedia("(max-width:760px)").matches){
  try{if(!sessionStorage.getItem("fh-welcome")){sessionStorage.setItem("fh-welcome","1");openWelcome()}}catch(e){}
}
render();

overview=function(){
  let s=schools[S.school],r=team().records[0],next=schedule(Math.min(18,S.week+1)),ps=roster(0).slice().sort((a,b)=>b.ovr-a.ovr).slice(0,5);
  let action=S.phase==="Tryouts"?"Open regular season":S.phase==="Playoffs"?"Simulate playoff round":S.phase==="Season complete"?"Start next season":"Simulate next week";
  return '<div class="desk-heading"><div class="eyebrow">Coach career · '+(baseYear+S.season-1)+'–'+(baseYear+S.season)+'</div><h1>Program dashboard</h1></div>'+
    '<section class="hub-banner dashboard-banner" style="--school-color:'+esc(s.colors?.[0]||"#245ea8")+'">'+logo(s.id,64)+'<div><small>'+esc(s.state+' · '+s.conf)+'</small><h2>'+esc(s.name+' '+s.mascot)+'</h2><span>'+esc(s.coach.name)+' · Head coach</span></div></section>'+
    '<div class="hub-metrics dashboard-metrics">'+[["Varsity",r.w+'–'+r.l],["JV",team().records[1].w+'–'+team().records[1].l],["Team OVR",strength(s.id,0)],["SOS",strengthOfSchedule(0)],["Week",S.week]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join("")+'</div>'+
    '<section class="card"><div class="eyebrow">'+esc(S.phase)+'</div><h2>'+(S.phase==="Regular season"?"Next matchup":"Season control")+'</h2>'+
    (S.phase==="Regular season"&&next?'<div class="row">'+logo(next.id,40)+'<button class="namebutton" onclick="teamDetail('+next.id+')">'+esc(next.name+' '+next.mascot)+'</button></div>':"")+
    '<div class="row dashboard-actions"><button class="primary" onclick="advance()">'+action+' →</button><button onclick="go(\'Live game\')" '+(S.phase!=="Regular season"?"disabled":"")+'>Game day</button></div></section>'+
    '<section class="card"><div class="row between"><h2>Varsity leaders</h2><button onclick="go(\'Roster\')">Roster</button></div>'+
    ps.map(p=>'<div class="hub-person"><button class="namebutton" onclick="showPlayer('+s.id+',\''+p.id+'\')">'+personArt(p,false,38)+'<span>'+esc(p.name)+'<small>'+p.pos+' · Class of '+classYear(p)+'</small></span></button><strong>'+p.ovr+' OVR</strong></div>').join("")+'</section>'+
    '<section class="card"><div class="row between"><h2>Program updates</h2><button onclick="go(\'News\')">News</button></div>'+events(S.events.slice(0,4))+'</section>';
};
render();

for(let s of schools)if(s.coach.id===undefined)s.coach.id=s.id;
const coloredPortrait=personArt;
personArt=function(p,coach=false,size=110){
  let art=coloredPortrait(p,coach,size);
  if(!coach){
    let id=Number.isInteger(p.school)?p.school:Number(String(p.id).split("-")[0]);
    let color=schools[id]?.colors?.[0]||"#000000";
    art=art.replace('fill="#69a9d8"','fill="'+esc(color)+'"');
  }
  let features='<g fill="#342923" opacity=".8"><ellipse cx="41" cy="42" rx="2" ry="2.5"/><ellipse cx="59" cy="42" rx="2" ry="2.5"/></g><path d="M50 44 L47 51 L51 52 M44 58 Q50 62 56 58" fill="none" stroke="#674331" stroke-width="1.6" stroke-linecap="round"/>';
  return art.replace("</svg>",features+"</svg>");
};
