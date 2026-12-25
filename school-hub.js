// School pages keep every achievement attached to the school that earned it.
let hubSchool=0, hubTab="Overview", hubRosterLevel=0;
function hubRank(id) {
  const all=teamRankings(), s=schools[id], index=a=>{let i=a.findIndex(x=>x.s.id===id);return i<0?null:i+1};
  const city=x=>x.city||x.name.replace(/\s+(High|Academy|Prep|Christian.*)$/i,"").toLowerCase();
  return {world:index(all),national:index(all.filter(x=>states.includes(x.s.state))),
    state:index(all.filter(x=>x.s.state===s.state)),conference:index(all.filter(x=>x.s.conf===s.conf)),
    city:index(all.filter(x=>x.s.state===s.state&&city(x.s)===city(s)))};
}
function hubPlayerName(id,pid) {
  return localPlayers(id).find(p=>p.id===pid)?.name || S.playerArchive?.[pid]?.name ||
    S.graduateProfiles?.[pid]?.name || (S.allStarSelections||[]).find(p=>p.id===pid&&p.school===id)?.name || "Archived player";
}
function schoolTrophies(id) {
  return (S.trophies||[]).filter(t=>t.school===id).sort((a,b)=>b.season-a.season);
}
function hubTrophyMarkup(id,kind="All") {
  const list=schoolTrophies(id).filter(t=>kind==="All"||t.kind===kind);
  return list.map(t=>'<div class="hub-award">'+trophyIcon(t.title)+'<div><strong>'+esc(t.title)+'</strong><small>'+esc(t.kind)+' · '+(baseYear+t.season-1)+'–'+(baseYear+t.season)+'</small></div>'+
    (t.kind==="Player"&&t.player?'<button onclick="showPlayer('+id+',\''+t.player+'\')">'+esc(hubPlayerName(id,t.player))+'</button>':
    t.kind==="Coach"?'<button onclick="coachProfile('+id+')">'+esc(t.coach)+'</button>':"")+'</div>').join("")||'<p class="empty">No recorded trophies in this category yet.</p>';
}
function hubRetired(id) { return (S.retiredBySchool?.[id]||[]); }
function hubJersey(p) { return p.number??(Number(p.id?.split("-")[2])%55+1||0); }
function hubRetire(id,p,year) {
  S.retiredBySchool=S.retiredBySchool||{};
  let a=S.retiredBySchool[id]||(S.retiredBySchool[id]=[]),number=hubJersey(p);
  if(a.some(x=>x.number===number))return false;
  let st=p.stats||{};
  a.push({id:p.id,name:p.name,number,year,gp:st.gp||p.gp||0,pts:st.pts||p.pts||0,
    awards:schoolTrophies(id).filter(t=>t.player===p.id).map(t=>t.title)});
  return true;
}
function hubRetiredMarkup(id) {
  return hubRetired(id).map((p,i)=>'<button class="hub-jersey" onclick="hubJerseyDetail('+id+','+i+')"><b>#'+p.number+'</b><span>'+esc(p.name)+'<small>Class of '+p.year+'</small></span></button>').join("")||'<p class="empty">No jerseys retired at this school yet.</p>';
}
function hubJerseyDetail(id,i) {
  const p=hubRetired(id)[i];if(!p)return;
  openModal('<div class="eyebrow">Retired jersey · '+esc(schools[id].name)+'</div><h2>#'+p.number+' · '+esc(p.name)+'</h2><p>Class of '+p.year+' · '+p.gp+' games · '+p.pts+' points</p><p>'+esc((p.awards||[]).join(" · "))+'</p><button onclick="teamDetail('+id+')">School profile</button>');
}
function hubRoster(id,level=0) {
  let ps=localPlayers(id,level),teamGpa=ps.length?ps.reduce((n,p)=>n+(p.gpa||0),0)/ps.length:0;
  return '<section class="card"><strong>'+levels[level]+' team GPA</strong><span class="tag">'+teamGpa.toFixed(2)+'</span></section>'+ps.map(p=>{let s=p.stats||{},g=s.gp||0;return '<div class="hub-person"><button class="namebutton" onclick="showPlayer('+id+',\''+p.id+'\')">'+personArt(p,false,42)+'<span>'+esc(p.name)+'<small>'+p.pos+' · Class of '+classYear(p)+' · GPA '+p.gpa.toFixed(2)+'</small></span></button><span>'+g+' GP</span><strong>'+(g?(s.pts/g).toFixed(1):"0.0")+' PPG</strong></div>'}).join("")||'<p class="empty">No roster recorded.</p>';
}
function hubHistory(id) {
  let data=schoolRecords(id).players,years=new Set();
  for(let p of data)for(let s of p.seasons)years.add(s.year);
  return [...years].sort((a,b)=>b-a).map(year=>'<details class="hub-year"><summary>'+year+'–'+(year+1)+' · Archived roster</summary>'+
    data.filter(p=>p.seasons.some(s=>s.year===year)).map(p=>{let s=p.seasons.find(s=>s.year===year);return '<div class="hub-person"><button class="namebutton" onclick="hubArchivePlayer('+id+',\''+p.id+'\')">'+esc(p.name)+'</button><span>'+s.gp+' GP</span><strong>'+(s.pts/s.gp).toFixed(1)+' PPG</strong></div>'}).join("")+'</details>').join("")||'<p class="empty">Completed games will populate this school’s history.</p>';
}
function hubArchivePlayer(id,pid) {
  const p=schoolRecords(id).players.find(x=>x.id===pid);if(!p)return;
  openModal('<div class="eyebrow">School archive · '+esc(schools[id].name)+'</div><h2>'+esc(p.name)+'</h2><p>'+p.gp+' games · '+p.pts+' points · '+(p.pts/(p.gp||1)).toFixed(1)+' PPG</p>'+
    p.seasons.map(s=>'<div class="log">'+s.year+'–'+(s.year+1)+' · '+s.gp+' GP · '+s.pts+' PTS · '+s.reb+' REB · '+s.ast+' AST · '+s.stl+' STL · '+s.blk+' BLK</div>').join("")+
    '<p>'+esc(schoolTrophies(id).filter(t=>t.player===pid).map(t=>t.title).join(" · "))+'</p><button onclick="hubOpen('+id+',\'History\')">School history</button>');
}
teamDetail=function(id){hubOpen(id,"Overview")};
function hubOpen(id,tab) {
  const s=schools[id];if(!s)return;hubSchool=id;hubTab=tab;
  let r=hubRank(id),p=program(s),content="";
  if(tab==="Overview")content='<div class="hub-metrics">'+[["World",r.world],["National",r.national],["State",r.state],["Conference",r.conference],["City",r.city]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+(v?"#"+v:"—")+'</strong></div>').join("")+'</div>'+
    '<div class="hub-metrics">'+[["Program",p.rating],["Academics",p.academics],["Prestige",p.prestige],["Facilities",s.facilities]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join("")+'</div>'+
    '<div class="hub-person"><button class="namebutton" onclick="coachProfile('+id+')">'+personArt(s.coach,true,42)+'<span>'+esc(s.coach.name)+'<small>Head coach</small></span></button><span>'+s.type+'</span></div>'+
    (id===S.school?'<button onclick="editSchool()">Edit school</button>':'<button onclick="switchSchool('+id+')">Start career at this school</button>');
  if(tab==="Roster"){let count=s.fresh?3:2;if(hubRosterLevel>=count)hubRosterLevel=0;content='<div class="hub-tabs">'+levels.slice(0,count).map((l,i)=>'<button class="'+(i===hubRosterLevel?"primary":"")+'" onclick="hubRosterLevel='+i+';hubOpen('+id+',\'Roster\')">'+l+'</button>').join("")+'</div>'+hubRoster(id,hubRosterLevel)}
  if(tab==="History")content=hubHistory(id);
  if(tab==="Trophies")content='<h3>School trophies</h3>'+hubTrophyMarkup(id,"School")+'<h3>Player and coach honors</h3>'+hubTrophyMarkup(id,"Player")+hubTrophyMarkup(id,"Coach")+'<h3>Retired jerseys</h3>'+hubRetiredMarkup(id);
  if(tab==="Staff")content='<div class="hub-person"><button class="namebutton" onclick="coachProfile('+id+')">'+personArt(s.coach,true,42)+'<span>'+esc(s.coach.name)+'<small>Head coach</small></span></button></div>'+
    (id===S.school?staffData().members.map(x=>'<div class="hub-person"><span>'+esc(x.name)+'<small>'+esc(staffRoles[x.role])+'</small></span><strong>'+x.skill+'</strong></div>').join("")+'<button onclick="closeModal();go(\'Coaching staff\')">Manage staff</button>':'<p class="muted">No assistants recorded.</p>');
  openModal('<div class="hub-banner" style="--school-color:'+esc(s.colors?.[0]||"#245ea8")+'">'+logo(id,64)+'<div><small>'+esc(s.state+' · '+s.division+' · '+s.type)+'</small><h2>'+esc(s.name+' '+s.mascot)+'</h2><span>'+esc(s.conf)+'</span></div></div>'+
    '<div class="hub-tabs">'+["Overview","Roster","History","Trophies","Staff"].map(t=>'<button class="'+(tab===t?"primary":"")+'" onclick="hubOpen('+id+',\''+t+'\')">'+t+'</button>').join("")+'</div>'+content);
}
schoolHistory=function(id){hubOpen(id,"History")};
teamStats=function(id){hubOpen(id,"Roster")};
trophyRoom=function(){return '<h1>School trophy room</h1><section class="card"><div class="row">'+logo(S.school,52)+'<h2>'+esc(schools[S.school].name)+'</h2></div>'+hubTrophyMarkup(S.school,"School")+'<h3>Player honors</h3>'+hubTrophyMarkup(S.school,"Player")+'<h3>Coach honors</h3>'+hubTrophyMarkup(S.school,"Coach")+'<h3>Retired jerseys</h3>'+hubRetiredMarkup(S.school)+'</section><button onclick="go(\'Schools and Academies\')">Browse other schools</button>'};
retiredList=function(){return hubRetiredMarkup(S.school)};
retirePlayer=function(i){let p=S.alumni?.[i];if(!p)return;let a=(S.schoolArchives||[]).filter(x=>x.school===S.school).flatMap(x=>x.roster).find(x=>x.name===p.name);if(!a)return;hubRetire(S.school,{...a,number:p.number},p.year);closeModal();commit()};
