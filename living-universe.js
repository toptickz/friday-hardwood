// Persistent school and player systems.
const livingLocalPlayers=localPlayers;
let livingCacheSeason=0, livingRosterCache=new Map();
function livingCpuPlayer(id,l,j) {
  const epoch=S.cpuCohortEpoch||1, elapsed=Math.max(0,S.season-epoch);
  let first=makePlayer(id,l,j,epoch-1);
  const initial=first.grade, cycle=Math.floor((initial-9+elapsed)/4);
  let p=cycle?makePlayer(id,l,j,epoch-1+cycle*4):first;
  p.grade=9+(initial-9+elapsed)%4;
  const saved=S.cpuReclassSlots?.[id+"-"+l+"-"+j];
  if(saved && saved.season<=S.season) {
    const grade=saved.player.grade+S.season-saved.season;
    if(grade<=12) p={...saved.player,grade,stats:{pts:0,gp:0}};
  }
  const line=S.cpu?.[S.season]?.teams?.[id]?.[l]?.players?.[p.id];
  if(line)p.stats=line;
  return p;
}
localPlayers=function(id,l=0) {
  if(S.teams[id])return livingLocalPlayers(id,l);
  if(livingCacheSeason!==S.season){livingRosterCache.clear();livingCacheSeason=S.season}
  let key=id+"-"+l;
  if(!livingRosterCache.has(key))livingRosterCache.set(key,Array.from({length:12},(_,j)=>livingCpuPlayer(id,l,j)));
  let ps=livingRosterCache.get(key),lines=S.cpu?.[S.season]?.teams?.[id]?.[l]?.players;
  if(lines)for(let p of ps)if(lines[p.id])p.stats=lines[p.id];
  return ps;
};
function changeClass(p,direction,medical=false) {
  if(!p)return false;
  const grade=p.grade+(direction==="earlier"?1:-1);
  if(grade<9||grade>12)return false;
  if(medical) {
    if(direction==="earlier"||p.exempt>=1||!p.injury||p.injury<Math.max(1,18-S.week))return false;
    p.exempt=(p.exempt||0)+1;p.injury=0;
  } else {
    if((p.reclass||0)>=3)return false;
    p.reclass=(p.reclass||0)+1;
  }
  const old=p.grade;p.grade=grade;p.history=p.history||[];
  p.history.push((medical?"Medical reclassification":"Reclassified "+direction)+" · "+seasonYear());
  log(p.name+" moved from grade "+old+" to "+grade+".");
  return true;
}
reclassify=function(p,medical) {
  if(changeClass(p,"later",medical)){commit();closeModal()}
};
function livingEarly(pid) {
  if(changeClass(findPlayer(pid),"earlier")){commit();closeModal()}
}
const livingPlayerModal=playerModal;
playerModal=function(id) {
  livingPlayerModal(id);
  let p=findPlayer(id);
  if(p&&team().players.includes(p))document.getElementById("modal").insertAdjacentHTML("beforeend",
    '<section class="card"><h3>Graduation class</h3><p>Class of '+classYear(p)+' · '+(p.reclass||0)+'/3 regular reclassifications used.</p>'+
    '<button '+(p.grade>=12||p.reclass>=3?"disabled":"")+' onclick="livingEarly(\''+id+'\')">Move up one grade</button>'+
    '<p class="muted">Repeating a grade uses a regular reclassification. A qualifying season-ending injury can use a separate medical exemption.</p></section>');
};
function livingCpuReclass(season) {
  S.cpuReclassSlots=S.cpuReclassSlots||{};S.cpuReclassLog=S.cpuReclassLog||[];
  for(const s of schools) {
    if(S.teams[s.id])continue;
    const r=rng(s.id*997+season*137+31),eligible=[];
    for(let l=0;l<(s.fresh?3:2);l++)for(let j=0;j<12;j++){
      let p=livingCpuPlayer(s.id,l,j),line=p.stats||{},gp=line.gp||0,ppg=gp?(line.pts||0)/gp:0,mins=gp?(line.extra?.min||0)/gp:0;
      let medical=p.grade>9&&p.injury>=Math.max(1,18-S.week)&&!(p.exempt||0);
      let badSeason=gp>=6&&((p.ovr>=70&&ppg<3.5)||(mins>0&&mins<5))||p.gpa<requiredGpa(s.id);
      let exceptional=p.grade<12&&gp>=8&&ppg>=15&&p.gpa>=3;
      if(medical||p.grade<12&&(p.reclass||0)<3&&(badSeason&&p.grade>9||exceptional))eligible.push({l,j,p,medical,badSeason,exceptional});
    }
    if(!eligible.length)continue;
    let candidates=eligible.filter(x=>x.medical?r()<.12:x.badSeason?r()<.1:r()<.035);if(!candidates.length)continue;
    let {l,j,p,medical,badSeason,exceptional}=candidates[Math.floor(r()*candidates.length)];
    let earlier=!medical&&exceptional&&!badSeason;
    let copy=JSON.parse(JSON.stringify(p));
    copy.history=copy.history||[];
    copy.grade+=earlier?1:-1;
    if(medical){copy.exempt=(copy.exempt||0)+1;copy.history.push("Season-ending injury · "+(baseYear+season-1));copy.injury=0}
    else copy.reclass=(copy.reclass||0)+1;
    copy.history.push((medical?"Medical reclassification":earlier?"Reclassified earlier":"Reclassified later")+" · "+(baseYear+season-1));
    S.cpuReclassSlots[s.id+"-"+l+"-"+j]={season,player:copy};
    S.cpuReclassLog.push({id:p.id,name:p.name,school:s.id,season,medical,grade:copy.grade});
  }
  livingRosterCache.clear();
}
function livingReclassNews() {
  const rows=(S.cpuReclassLog||[]).slice().reverse().slice(0,100);
  return '<h1>Reclassification tracker</h1><section class="card"><p>Changes across the basketball universe. Graduation classes update with each move.</p>'+
    (rows.map(x=>'<div class="hub-person"><div><button onclick="showPlayer('+x.school+',\''+x.id+'\')">'+esc(x.name)+'</button><small>'+esc(schools[x.school].name)+' · '+(baseYear+x.season-1)+'</small></div><span>'+ (x.medical?"Medical":"Reclassified")+' · Grade '+x.grade+'</span></div>').join("")||'<p>No computer-controlled reclassifications yet. Advance through a season to see decisions.</p>')+'</section>';
}
function livingStaff(id) {
  if(id===S.school)return staffData().members;
  const roles=[0,1,6,7,8,9,10],r=rng(id*419+71);
  return roles.map(role=>{
    if(r()<.22||role===7&&!schools[id].fresh)return null;
    return {id:"cpu-"+id+"-"+role,role,name:pick(first,r)+" "+pick(last,r),
      skill:55+Math.floor(r()*39),salary:12000+Math.floor(r()*220)*100,
      age:28+Math.floor(r()*30),hired:1};
  }).filter(Boolean);
}
function livingStaffProfile(id,role) {
  const p=livingStaff(id).find(x=>x.role===role);if(!p)return;
  const s=schools[id],r=rng(id*31+role*79),age=p.age??(28+Math.floor(r()*30));
  let seasons=Object.keys(S.cpu||{}).map(Number).filter(y=>y>=(p.hired||1)).sort((a,b)=>b-a);
  let history=seasons.map(y=>{let row=S.cpu[y].teams[id]?.[0];return row?'<div class="log">'+(baseYear+y-1)+' · Program record '+row.w+'–'+row.l+'</div>':""}).join("");
  openModal('<div class="profilehead">'+personArt(p,true,90)+'<div><div class="eyebrow">'+esc(staffRoles[role]||"Assistant coach")+'</div><h2>'+esc(p.name)+'</h2><button onclick="hubOpen('+id+',\'Staff\')">'+esc(s.name)+'</button></div></div>'+
    '<section class="card"><h3>Staff profile</h3><p>Age '+age+' · Rating '+p.skill+' · Salary $'+(p.salary||0).toLocaleString()+'</p><p>Joined this staff: '+(baseYear+(p.hired||1)-1)+'</p></section>'+
    '<section class="card"><h3>Program seasons during tenure</h3>'+(history||'<p>No seasons recorded yet.</p>')+'</section>');
}
const livingHub=hubOpen;
function livingHubTabs(id,tab) {
  return '<div class="hub-tabs">'+["Overview","Roster","History","Trophies","Staff","Records","Hall of Fame"].map(t=>
    '<button class="'+(tab===t?"primary":"")+'" onclick="hubOpen('+id+',\''+t+'\')">'+t+'</button>').join("")+'</div>';
}
function livingHubHeader(id,tab) {
  const s=schools[id];
  return '<div class="hub-banner" style="--school-color:'+esc(s.colors?.[0]||"#000000")+'">'+logo(id,64)+'<div><small>'+esc(s.state+" · "+s.division+" · "+s.type)+'</small><h2>'+esc(s.name+" "+s.mascot)+'</h2><span>'+esc(s.conf)+'</span></div></div>'+livingHubTabs(id,tab);
}
function livingSchoolRecords(id) {
  const data=schoolRecords(id);
  return '<h3>School player records</h3>'+[["pts","Points"],["reb","Rebounds"],["ast","Assists"],["stl","Steals"],["blk","Blocks"]].map(([k,label])=>{
    const a=data.players.filter(p=>p[k]>0).sort((a,b)=>b[k]-a[k]).slice(0,3);
    return '<section class="card"><h3>'+label+'</h3>'+(a.map((p,i)=>'<div class="hub-person"><button onclick="schoolRecordPlayer('+id+',\''+p.id+'\')">#'+(i+1)+' '+esc(p.name)+'</button><strong>'+p[k]+'</strong></div>').join("")||'<p>No record yet.</p>')+'</section>';
  }).join("")+'<h3>Coaching records</h3>'+(data.coaches.sort((a,b)=>b.w-a.w).map((c,i)=>'<div class="hub-person"><button onclick="schoolCoachRecord('+id+','+i+')">'+esc(c.name)+'</button><strong>'+c.w+'–'+c.l+'</strong></div>').join("")||'<p>No coaching record yet.</p>');
}
function livingHall(id) {
  let a=S.schoolHall?.[id]||[],data=schoolRecords(id);
  let candidates=data.players.filter(p=>p.pts>=500&&!a.some(x=>x.type==="Player"&&x.id===p.id));
  let coaches=data.coaches.filter(c=>c.w>=50&&!a.some(x=>x.type==="Coach"&&x.name===c.name));
  return '<section class="card"><h3>Inductees</h3>'+(a.map((x,i)=>'<div class="hub-award">'+trophyIcon("Hall of Fame")+'<div><button onclick="livingHallDetail('+id+','+i+')">'+esc(x.name)+'</button><small>'+x.type+' · Inducted '+x.year+'</small></div></div>').join("")||'<p>No inductees yet.</p>')+'</section>'+
    (id===S.school?'<section class="card"><h3>Eligible for induction</h3>'+
      candidates.map(p=>'<div class="hub-person"><span>'+esc(p.name)+' · '+p.pts+' points</span><button onclick="livingInduct('+id+',\'Player\',\''+p.id+'\')">Induct</button></div>').join("")+
      coaches.map(c=>'<div class="hub-person"><span>'+esc(c.name)+' · '+c.w+' wins</span><button onclick="livingInduct('+id+',\'Coach\',\''+esc(c.name).replace(/'/g,"&#39;")+'\')">Induct</button></div>').join("")+
      (!candidates.length&&!coaches.length?'<p>Players qualify at 500 school points and coaches at 50 school wins.</p>':"")+'</section>':"");
}
function livingHallDetail(id,i) {
  let x=S.schoolHall?.[id]?.[i];if(!x)return;
  let d=schoolRecords(id),p=x.type==="Player"?d.players.find(p=>p.id===x.id):d.coaches.find(p=>p.name===x.name);
  openModal('<h2>'+esc(x.name)+'</h2><p>'+esc(schools[id].name)+' · Hall of Fame · '+x.year+'</p>'+
    (p?'<p>'+(x.type==="Player"?p.pts+" points · "+p.gp+" games":p.w+" wins · "+p.l+" losses")+'</p>':"")+
    '<button onclick="hubOpen('+id+',\'Hall of Fame\')">Back to Hall of Fame</button>');
}
function livingInduct(id,type,key) {
  if(id!==S.school)return;
  let d=schoolRecords(id),p=type==="Player"?d.players.find(x=>x.id===key):d.coaches.find(x=>x.name===key);
  if(!p||(type==="Player"?p.pts<500:p.w<50))return;
  S.schoolHall=S.schoolHall||{};let a=S.schoolHall[id]||(S.schoolHall[id]=[]);
  if(a.some(x=>x.type===type&&x.id===key))return;
  a.push({type,id:key,name:p.name,year:seasonYear()});trophy(type,"School Hall of Fame",id,type==="Player"?key:null);save();hubOpen(id,"Hall of Fame");
}
hubOpen=function(id,tab) {
  if(!["Staff","Records","Hall of Fame"].includes(tab)) {
    livingHub(id,tab);
    let d=document.getElementById("modal");
    d.innerHTML=d.innerHTML.replace(/<div class="hub-tabs">[\s\S]*?<\/div>/,livingHubTabs(id,tab));
    if(tab==="Overview") {
      let s=schools[id],budget=s.programBudget??Math.round(95000+s.size*28+(s.type==="Public"?0:35000));
      d.insertAdjacentHTML("beforeend",'<section class="card"><h3>Program finances</h3><p>Annual budget $'+budget.toLocaleString()+'</p>'+
        (s.type==="Academy"?'<p>Academy prestige '+(s.academyPrestige??s.strength)+'</p>':"")+'</section>');
    }
    return;
  }
  let s=schools[id];if(!s)return;
  let content=tab==="Records"?livingSchoolRecords(id):tab==="Hall of Fame"?livingHall(id):
    '<div class="hub-person"><button class="namebutton" onclick="coachProfile('+id+')">'+personArt(s.coach,true,42)+' '+esc(s.coach.name)+'</button><small>Head coach</small></div>'+
    [...new Set([0,1,6,7,8,9,10,...livingStaff(id).map(p=>p.role)])].filter(k=>k<staffRoles.length&&(k!==7||s.fresh)).map(role=>{
      let p=livingStaff(id).find(x=>x.role===role);
      return '<div class="hub-person">'+(p?'<button class="namebutton" onclick="livingStaffProfile('+id+','+role+')">'+personArt(p,true,40)+' <span>'+esc(p.name)+'<small>'+esc(staffRoles[role])+'</small></span></button>':'<span>'+esc(staffRoles[role])+'<small>Vacant</small></span>')+'</div>';
    }).join("")+(id===S.school?'<button onclick="closeModal();go(\'Coaching staff\')">Manage staff</button>':"");
  openModal(livingHubHeader(id,tab)+content);
};
const livingHire=hireStaff;
hireStaff=function(role,i){livingHire(role,i);let p=staffData().members.find(x=>x.role===role);if(p){p.hired=S.season;save()}};
const extraColleges={
  D1:["Duke University","Appalachian State University","University of North Carolina","University of Kansas","University of Kentucky","Michigan State University","University of Arizona","Gonzaga University","University of Connecticut","University of Houston","Auburn University","University of Michigan","University of Florida","UCLA","Baylor University","North Carolina State University","Purdue University","University of Alabama","Creighton University","Marquette University","University of Tennessee","Virginia Tech","Wake Forest University","University of Dayton","Saint Mary's College of California"],
  D2:["Missouri Southern State University","Northwest Missouri State University","West Liberty University","University of Alabama in Huntsville","Gannon University","Nova Southeastern University","West Texas A&M University","Colorado School of Mines","Washburn University","University of West Alabama","Lenoir-Rhyne University","St. Cloud State University","West Chester University","Virginia State University","Fairmont State University","Hillsdale College","Kentucky Wesleyan College","Indiana University of Pennsylvania","East Stroudsburg University","Dallas Baptist University"],
  D3:["Williams College","Amherst College","University of Rochester","Babson College","New York University","University of Wisconsin–Platteville","University of Wisconsin–Oshkosh","Randolph-Macon College","Christopher Newport University","Emory University","Gustavus Adolphus College","North Park University","University of Mary Washington","York College of Pennsylvania"],
  JUCO:["Moberly Area Community College","John A. Logan College","South Plains College","Northwest Florida State College","College of Southern Idaho","Utah State University Eastern","Connors State College","East Mississippi Community College","Southwestern Illinois College","Rend Lake College","Highland Community College"]
};
offerDetails=function(p,s) {
  if(p.ovr<62)return [];
  let out=[],tier=p.ovr>=87?0:p.ovr>=77?1:p.ovr>=69?2:3;
  const divs=["D1","D2","D3","JUCO"];
  divs.forEach((division,d)=>extraColleges[division].forEach((school,i)=>{
    if(d<tier)return;
    let seed=Array.from(p.id+school).reduce((a,c)=>((a*31+c.charCodeAt(0))>>>0),17);
    let r=rng(seed),interest=clamp(Math.round(p.ovr-18-d*2+r()*35+(p.recruitingCalls||0)*2),0,99);
    if(interest<58) return;
    let status=interest>=72?"Offer":"Interested";
    out.push({school,division,interest,status,fit:Math.round(50+r()*49),
      role:p.ovr>=90&&interest>=86?"Starter opportunity":p.ovr>=78?"Rotation opportunity":"Development role",
      aid:division==="D3"?"Academic / need-based aid only":division==="JUCO"?"JUCO aid review":"Athletic aid review",
      amount:division==="D3"?0:Math.round((3500+interest*(division==="D1"?430:division==="D2"?230:130))/100)*100,
      needs:p.pos,stars:starsFor(p),visited:(p.visits||[]).includes(school)});
  }));
  return out.sort((a,b)=>b.interest-a.interest||a.school.localeCompare(b.school));
};
const livingOfferCard=offerCard;
offerCard=function(o) {
  return livingOfferCard(o)+'<div class="muted"> '+(o.division==="D3"?"No athletic scholarship":("Simulated annual aid estimate $"+(o.amount||0).toLocaleString()))+
    (o.needs?" · Needs "+esc(o.needs):"")+(o.visited?" · Visit completed":"")+'</div>';
};
function livingInvites() {
  if(S.phase!=="Season complete")return;
  S.eliteInvites=S.eliteInvites||{};
  if(S.eliteInvites[S.season])return;
  const ids=teamRankings().filter(x=>states.includes(x.s.state)).slice(0,36).map(x=>x.s.id);
  if(ids.length<36)return;
  const names=["Hardwood Classic","Capital Invitational","Coast to Coast Invitational"];
  let events=names.map((name,i)=>{
    let field=ids.filter((_,j)=>j%3===i),rounds=invitationBracket(field,S.season*701+i*47);
    let champ=rounds.at(-1)[0].win,awards=field.map(id=>({id,amount:id===champ?30000:20000}));
    for(let a of awards) {
      S.schoolFinances=S.schoolFinances||{};
      let f=S.schoolFinances[a.id]||(S.schoolFinances[a.id]={revenue:0});
      f.revenue+=a.amount;
      if(a.id===S.school)programFunds().cash+=a.amount;
    }
    trophy("School",name+" Champion",champ);trophy("Coach",name+" Coach Trophy",champ);
    worldStory(schools[champ].name+" wins the "+name,"Championship",champ);
    return {name,field,rounds,champ,awards};
  });
  S.eliteInvites[S.season]=events;
}
const livingAdvance=advance;
advance=function() {
  let phase=S.phase,y=S.season;let result=livingAdvance();
  if(phase!=="Season complete"&&S.phase==="Season complete"&&S.season===y){livingInvites();save();render()}
  return result;
};
let livingInviteYear=0;
function livingInvitePage() {
  let years=Object.keys(S.eliteInvites||{}).map(Number).sort((a,b)=>b-a);
  if(!years.includes(livingInviteYear))livingInviteYear=years[0]||0;
  let events=S.eliteInvites?.[livingInviteYear]||[];
  return '<h1>Elite invitationals</h1><section class="card"><p>Three invitationals select 12 top-ranked schools each. Participants receive $20,000 and champions receive $30,000 total.</p>'+
    (years.length?'<label>Season<select onchange="livingInviteYear=+this.value;render()">'+years.map(y=>'<option value="'+y+'" '+(y===livingInviteYear?"selected":"")+'>'+(baseYear+y-1)+'</option>').join("")+'</select></label>':'<p>Invitations are issued when the season ends.</p>')+'</section>'+
    events.map(e=>invitationMarkup(e.rounds,esc(e.name))+'<section class="card"><h3>Program funding</h3>'+e.awards.map(a=>'<div class="hub-person"><button onclick="teamDetail('+a.id+')">'+esc(schools[a.id].name)+'</button><strong>$'+a.amount.toLocaleString()+'</strong></div>').join("")+'</section>').join("");
}
function livingGrowth(season) {
  S.programGrowth=S.programGrowth||{};
  for(const s of schools) {
    let row=S.cpu?.[season]?.teams?.[s.id]?.[0]||(s.id===S.school?team().records[0]:null);
    if(!row||!(row.w+row.l))continue;
    let rate=row.w/(row.w+row.l),r=rng(s.id*83+season*101),change=rate>.65?1:rate<.35?-1:0;
    s.strength=clamp(s.strength+change,40,99);
    s.facilities=clamp(s.facilities+(r()<.2?change:0),30,99);
    s.recruiting=clamp(s.recruiting+change,30,99);
    s.size=Math.max(100,s.size+Math.round(s.size*change*(s.type==="Public"?.005:.015)));
    s.fresh=s.size>=1500;
    s.programBudget=Math.max(25000,Math.round(((s.programBudget??95000+s.size*28)*(1+change*.025)+(S.schoolFinances?.[s.id]?.revenue||0)*.02)/100)*100);
    if(s.type==="Academy")s.academyPrestige=clamp((s.academyPrestige??s.strength)+change,30,99);
    s.academicRating=clamp((s.academicRating??program(s).academics)+(r()<.2?change:0),30,99);
    S.programGrowth[s.id]={strength:s.strength,facilities:s.facilities,recruiting:s.recruiting,size:s.size,fresh:s.fresh,
      programBudget:s.programBudget,academicRating:s.academicRating,academyPrestige:s.academyPrestige};
    let c=s.coach;
    if(c) {
      S.coachDevelopment=S.coachDevelopment||{};
      if(s.id!==S.school)c.age=(c.age??(30+Math.floor(rng(s.id*41+17)()*25)))+1;
      for(let k of ["offense","defense","development"])
        if(r()<.45)c[k]=clamp((c[k]||60)+change,35,99);
      S.coachDevelopment[s.id]={name:c.name,age:c.age,offense:c.offense,defense:c.defense,development:c.development};
    }
  }
}
for(const s of S.addedSchools||[])if(s.id===schools.length)schools.push(s);
if(S.programGrowth)for(let id of Object.keys(S.programGrowth))if(schools[id])Object.assign(schools[id],S.programGrowth[id]);
if(S.coachDevelopment)for(let id of Object.keys(S.coachDevelopment))
  if(schools[id]?.coach.name===S.coachDevelopment[id].name)Object.assign(schools[id].coach,S.coachDevelopment[id]);
function livingAutoHall(season) {
  S.schoolHall=S.schoolHall||{};
  let ledger=S.cpu?.[season]?.teams||{};
  for(let s of schools) {
    if(s.id===S.school)continue;
    let row=ledger[s.id]?.[0];if(!row)continue;
    let hall=S.schoolHall[s.id]||(S.schoolHall[s.id]=[]);
    for(let [pid,stat] of Object.entries(row.players||{})) {
      if(!stat.pts||hall.some(x=>x.type==="Player"&&x.id===pid))continue;
      let pts=Object.values(S.cpu||{}).reduce((n,y)=>n+(y.teams[s.id]?.[0]?.players?.[pid]?.pts||0),0);
      if(pts<500)continue;
      let parts=pid.split("-").map(Number),p=parts.length===4?makePlayer(s.id,parts[1],parts[2],parts[3]):null;
      if(p)hall.push({type:"Player",id:pid,name:p.name,year:baseYear+season-1});
    }
    let name=S.coachAppointments?.[season]?.[s.id]||s.coach.name;
    if(!hall.some(x=>x.type==="Coach"&&x.name===name)) {
      let wins=Object.entries(S.cpu||{}).reduce((n,[y,v])=>n+((S.coachAppointments?.[y]?.[s.id]||s.coach.name)===name?(v.teams[s.id]?.[0]?.w||0):0),0);
      if(wins>=50)hall.push({type:"Coach",id:name,name,year:baseYear+season-1});
    }
    if(!hall.length)delete S.schoolHall[s.id];
  }
}
function livingExpand(season) {
  if(season%5!==0)return;
  S.addedSchools=S.addedSchools||[];
  const places=["Cedar Point","Silver Lake","Summit Ridge","Oak Park","Riverbend","Pine Valley","Westfield","Maple Grove","North Harbor","Stone Creek","Lakeview","East Ridge"];
  for(let i=0;i<12;i++) {
    let id=schools.length,r=rng(id*819+season*19),state=states[Math.floor(r()*states.length)];
    let type=i%4===0?"Academy":i%4===1?"Private":"Public",size=450+Math.floor(r()*1800);
    let peers=schools.filter(s=>s.state===state&&(type==="Public"?s.type==="Public":s.type!=="Public"));
    let peer=peers.sort((a,b)=>Math.abs(a.size-size)-Math.abs(b.size-size))[0];
    let s={id,name:places[i]+" "+(type==="Academy"?"Academy":type==="Private"?"Christian School":"High"),
      state,type,size,mascot:pick(masc,r),strength:50+Math.floor(r()*28),fresh:size>=1500,
      conf:peer?.conf||state+" Conference 1",division:peer?.division||"2A",maxStateClass:peer?.maxStateClass||4,
      region:peer?.region||"South",tier:peer?.tier||"Regional",minGpa:type==="Public"?2:3,
      facilities:50+Math.floor(r()*40),recruiting:50+Math.floor(r()*40),colors:palette[id%palette.length],
      coach:{name:"Coach "+pick(last,r),id,offense:55+Math.floor(r()*35),defense:55+Math.floor(r()*35),development:55+Math.floor(r()*35)}};
    schools.push(s);S.addedSchools.push(s);
  }
  worldStory("Twelve new basketball programs join the universe","League",null);
}
const livingNewSeason=newSeason;
function trimOldBracketArchives(season){let cutoff=season-2;for(let key of Object.keys(S.leaguePostseason||{}))if(Number(key)<cutoff)delete S.leaguePostseason[key];for(let key of Object.keys(S.invitations||{}))if(Number(key)<cutoff)delete S.invitations[key]}
newSeason=function() {
  let y=S.season;
  if(S.phase==="Season complete"){livingAutoHall(y);livingCpuReclass(y);livingGrowth(y);livingExpand(y)}
  let result=livingNewSeason();
  if(S.season!==y){trimOldBracketArchives(S.season);livingRosterCache.clear();save();render()}
  return result;
};
if(!S.cpuCohortEpoch&&S.season>1)S.cpuCohortEpoch=S.season;
const livingProgram=program;
program=function(s) {
  let p=livingProgram(s);
  let roster=levels.slice(0,s.fresh?3:2).flatMap((_,l)=>localPlayers(s.id,l)).filter(x=>!x.removed),teamGpa=roster.length?roster.reduce((n,x)=>n+(x.gpa||0),0)/roster.length:null;
  if(teamGpa!==null){s.teamGpa=Math.round(teamGpa*100)/100;let base=s.academicRating??p.academics;p.academics=Math.round(base*.4+(teamGpa/4*100)*.6)}else if(s.academicRating!==undefined)p.academics=s.academicRating;
  if(s.type==="Academy"&&s.academyPrestige!==undefined)p.prestige=s.academyPrestige;
  return p;
};
let studioBook=0,studioPlay=0,studioMode="Move",studioDrag=null;
function studioData() {
  if(!S.playBooks)S.playBooks=levels.slice(0,schools[S.school].fresh?3:2).map((l,i)=>({
    id:i+1,name:l+" playbook",level:i,plays:[{id:1,name:"Motion",type:"Offense",
      players:[{x:210,y:125},{x:145,y:25},{x:145,y:225},{x:340,y:55},{x:380,y:155}],routes:[]}]
  }));
  return S.playBooks;
}
function studioRegister() {
  let old=new Set(S.studioKeys||[]);
  S.customPlays=(S.customPlays||[]).filter(k=>!old.has(k));S.studioKeys=[];
  S.playAssignments=S.playAssignments||{};
  for(let k of old){
    delete S.playAssignments[k];delete formations[k];delete defShapes[k];
    let i=defensive.indexOf(k);if(i>=0)defensive.splice(i,1);
  }
  for(let b of S.playBooks||[])for(let p of b.plays) {
    let key="Studio "+b.id+"-"+p.id+" "+p.name.replace(/[^a-zA-Z0-9 _-]/g,"");
    let shape=p.players.map(q=>[50+q.x/470*44,q.y/250*50]);
    S.studioKeys.push(key);
    if(p.type==="Defense"){defensive.push(key);defShapes[key]=shape}
    else {S.customPlays.push(key);formations[key]=shape;S.playAssignments[key]={shape:key,handler:0,level:b.level}}
  }
}
if(S.playBooks)studioRegister();
function studioCourt(p) {
  return '<svg id="studioCourt" viewBox="0 0 470 250" style="width:100%;touch-action:none;background:#d8a76d;border-radius:12px" role="img" aria-label="Half court play drawing">'+
    '<defs><marker id="studioArrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 0 6Z" fill="#fff"/></marker></defs>'+
    '<g stroke="#704a2d" stroke-width="2" fill="none"><rect x="2" y="2" width="466" height="246"/><path d="M4 2 V248 M405 77 H468 M405 173 H468 M405 77 V173 M435 108 V142 M440 110 H448 M440 140 H448 M468 18 H426 Q290 125 426 232 H468"/><circle cx="405" cy="125" r="48"/><circle cx="446" cy="125" r="8"/></g>'+
    (p.routes||[]).map(r=>{let a=p.players[r.from];return a?'<path d="M'+a.x+' '+a.y+' L'+r.x+' '+r.y+'" stroke="#fff" stroke-width="3" stroke-dasharray="'+(r.kind==="Pass"?"7 5":"none")+'" marker-end="url(#studioArrow)" fill="none"/>':""}).join("")+
    p.players.map((q,i)=>'<g><circle cx="'+q.x+'" cy="'+q.y+'" r="13" fill="#164a83" stroke="#fff" stroke-width="2"/><text x="'+q.x+'" y="'+(q.y+5)+'" text-anchor="middle" font-size="14" font-weight="bold" fill="white">'+(i+1)+'</text></g>').join("")+'</svg>';
}
function studioSelected() {
  let books=studioData();studioBook=clamp(studioBook,0,books.length-1);
  let b=books[studioBook];studioPlay=clamp(studioPlay,0,b.plays.length-1);
  return [b,b.plays[studioPlay]];
}
function studioPage() {
  let [b,p]=studioSelected();
  return '<h1>Playbook studio</h1><section class="card"><div class="formgrid"><label>Playbook<select onchange="studioBook=+this.value;studioPlay=0;render()">'+
    studioData().map((x,i)=>'<option value="'+i+'" '+(i===studioBook?"selected":"")+'>'+esc(x.name)+'</option>').join("")+'</select></label>'+
    '<label>Team<select onchange="studioSelected()[0].level=+this.value;studioRegister();save();render()">'+levels.slice(0,schools[S.school].fresh?3:2).map((l,i)=>'<option value="'+i+'" '+(b.level===i?"selected":"")+'>'+l+'</option>').join("")+'</select></label></div>'+
    '<button onclick="studioAddBook()">New playbook</button> <button onclick="studioRenameBook()">Rename</button></section>'+
    '<section class="card"><label>Play<select onchange="studioPlay=+this.value;render()">'+b.plays.map((x,i)=>'<option value="'+i+'" '+(i===studioPlay?"selected":"")+'>'+esc(x.name)+'</option>').join("")+'</select></label>'+
    '<label>Formation type<select onchange="studioSelected()[1].type=this.value;studioRegister();save();render()">'+["Offense","Defense"].map(t=>'<option '+(t===(p.type||"Offense")?"selected":"")+'>'+t+'</option>').join("")+'</select></label>'+
    '<div class="hub-tabs"><button onclick="studioAddPlay()">New play</button><button onclick="studioRenamePlay()">Rename play</button></div>'+
    '<p class="muted">Drag players in Move mode. In Pass or Movement mode, drag from a player to draw a route.</p>'+
    '<div class="hub-tabs">'+["Move","Pass","Movement"].map(m=>'<button class="'+(m===studioMode?"primary":"")+'" onclick="studioMode=\''+m+'\';render()">'+m+'</button>').join("")+'</div>'+
    studioCourt(p)+'<div class="hub-tabs"><button onclick="studioSelected()[1].routes=[];save();render()">Clear routes</button>'+
    '<button class="primary" onclick="studioRegister();save();render()">Save to sideline</button></div>'+
    '<p>Choose the saved Studio formation from the live game’s offense or defense menu.</p></section>';
}
function studioAddBook() {
  let name=prompt("Playbook name");if(!name?.trim())return;
  let a=studioData(),id=Math.max(...a.map(x=>x.id))+1;
  a.push({id,name:name.trim().slice(0,40),level:0,plays:[{id:1,name:"Motion",type:"Offense",
    players:[{x:210,y:125},{x:145,y:25},{x:145,y:225},{x:340,y:55},{x:380,y:155}],routes:[]}]});
  studioBook=a.length-1;studioPlay=0;studioRegister();save();render();
}
function studioAddPlay() {
  let name=prompt("Play name");if(!name?.trim())return;
  let [b,p]=studioSelected();
  b.plays.push({...JSON.parse(JSON.stringify(p)),id:Math.max(...b.plays.map(x=>x.id))+1,name:name.trim().slice(0,40),routes:[]});
  studioPlay=b.plays.length-1;studioRegister();save();render();
}
function studioRenameBook() {
  let [b]=studioSelected(),name=prompt("Playbook name",b.name);if(name?.trim()){b.name=name.trim().slice(0,40);save();render()}
}
function studioRenamePlay() {
  let p=studioSelected()[1],name=prompt("Play name",p.name);if(name?.trim()){p.name=name.trim().slice(0,40);studioRegister();save();render()}
}
function studioBind() {
  let svg=document.getElementById("studioCourt");if(!svg?.addEventListener)return;
  const point=e=>{let p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;let q=p.matrixTransform(svg.getScreenCTM().inverse());return {x:clamp(q.x,14,456),y:clamp(q.y,14,236)}};
  const draw=()=>{let tmp=document.createElement("div");tmp.innerHTML=studioCourt(studioSelected()[1]);svg.innerHTML=tmp.firstChild.innerHTML};
  svg.addEventListener("pointerdown",e=>{
    let q=point(e),p=studioSelected()[1],i=p.players.findIndex(v=>Math.hypot(v.x-q.x,v.y-q.y)<24);
    if(i<0)return;studioDrag={i,mode:studioMode};svg.setPointerCapture(e.pointerId);e.preventDefault();
  });
  svg.addEventListener("pointermove",e=>{
    if(!studioDrag||studioDrag.mode!=="Move")return;
    Object.assign(studioSelected()[1].players[studioDrag.i],point(e));draw();
  });
  const end=e=>{
    if(!studioDrag)return;let p=studioSelected()[1],q=point(e);
    if(studioDrag.mode!=="Move")p.routes.push({from:studioDrag.i,...q,kind:studioDrag.mode});
    studioDrag=null;draw();studioRegister();save();
  };
  svg.addEventListener("pointerup",end);
  svg.addEventListener("pointercancel",()=>{studioDrag=null});
}
const livingBody=body;
body=function() {
  if(page==="Playbook studio")return studioPage();
  if(page==="Reclassification tracker")return livingReclassNews();
  if(page==="Elite invitationals")return livingInvitePage();
  if(page==="Coach office")return livingBody()+'<section class="card"><h2>Program management</h2>'+
    [["Staff and contracts","Coaching staff"],["Playbook studio","Playbook studio"],["Facilities and funding","Facilities"],["Elite invitationals","Elite invitationals"]].map(([label,dest])=>'<button onclick="go(\''+dest+'\')">'+label+'</button>').join("")+
    '<button onclick="hubOpen('+S.school+',\'Hall of Fame\')">School Hall of Fame</button><button onclick="hubOpen('+S.school+',\'Records\')">School records</button></section>';
  return livingBody();
};
pages.push("Playbook studio","Reclassification tracker","Elite invitationals");
function livingCareerTotals(pid,id) {
  let out={gp:0,pts:0,reb:0,ast:0,stl:0,blk:0},years=[];
  for(let [y,ledger] of Object.entries(S.cpu||{}))for(let row of Object.values(ledger.teams[id]||{})) {
    let st=row.players?.[pid];if(!st?.gp)continue;
    let line={year:baseYear+Number(y)-1,gp:st.gp,pts:st.pts||0};
    out.gp+=st.gp;out.pts+=st.pts||0;
    for(let k of ["reb","ast","stl","blk"])out[k]+=st.extra?.[k]||0;
    years.push(line);
  }
  return {out,years};
}
const livingProfile=profilePlayer;
profilePlayer=function(id,pid) {
  let parts=pid.split("-").map(Number);
  if(id!==S.school&&!S.teams[id]&&parts.length===4) {
    let p=localPlayers(id,parts[1]).find(x=>x.id===pid),stats=livingCareerTotals(pid,id);
    if(p&&parts[1]===0) {
      let previous=stats.out;
      for(let k of ["gp","pts"])previous[k]-=p.stats?.[k]||0;
      for(let k of ["reb","ast","stl","blk"])previous[k]-=p.stats?.extra?.[k]||0;
      p.careerStats=previous;return livingProfile(id,pid);
    }
    if(p||stats.years.length) {
      let q=p||makePlayer(id,parts[1],parts[2],parts[3]);
      openModal('<div class="profilehead">'+personArt(q)+'<div><h2>'+esc(q.name)+'</h2><button onclick="hubOpen('+id+',\'History\')">'+esc(schools[id].name)+'</button></div></div>'+
        '<section class="card"><h3>School career</h3><p>'+stats.out.gp+' games · '+stats.out.pts+' points · '+stats.out.reb+' rebounds · '+stats.out.ast+' assists · '+stats.out.stl+' steals · '+stats.out.blk+' blocks</p>'+
        stats.years.map(y=>'<div class="log">'+y.year+' · '+y.gp+' GP · '+y.pts+' PTS</div>').join("")+'</section>');
      return;
    }
  }
  return livingProfile(id,pid);
};
const livingCoachProfile=coachProfile;
coachProfile=function(id) {
  livingCoachProfile(id);
  let c=schools[id].coach,awards=schoolTrophies(id).filter(t=>t.kind==="Coach"&&t.coach===c.name);
  document.getElementById("modal").insertAdjacentHTML("beforeend",
    '<section class="card"><h3>Contract and honors</h3><p>Annual salary $'+(c.salary??Math.round((35000+schools[id].strength*650)/100)*100).toLocaleString()+'</p>'+
    (awards.map(t=>'<div class="hub-award">'+trophyIcon(t.title)+'<div><strong>'+esc(t.title)+'</strong><small>'+ (baseYear+t.season-1)+'</small></div></div>').join("")||'<p>No coaching trophies recorded at this school yet.</p>')+'</section>'+
    '<button onclick="hubOpen('+id+',\'Staff\')">School staff</button><button onclick="hubOpen('+id+',\'Records\')">School records</button>');
};
const livingRender=render;
render=function(){livingRender();if(page==="Playbook studio")studioBind()};
// Large multi-season histories are stored in IndexedDB when available.
// Keep a small localStorage copy for fast startup and older browsers.
const legacyLivingSave=save;
let livingDb=null,livingReady=typeof indexedDB==="undefined",livingPending=false,livingTimer=null;
function livingWrite() {
  if(!livingReady){livingPending=true;return}
  let data;
  try{data=JSON.stringify(S)}catch(e){console.warn("Could not prepare save",e);return}
  let stamp=Date.now(),small=data.length<1800000;
  if(small||!livingDb) {
    try{localStorage.setItem("friday-hardwood-v1",data);localStorage.setItem("fh-save-stamp",String(stamp))}
    catch(e){console.warn("Local save unavailable",e)}
  }
  if(livingDb)try{
    let tx=livingDb.transaction("careers","readwrite");
    tx.objectStore("careers").put({stamp,data},"current");
    tx.onerror=()=>console.warn("Career database save failed",tx.error);
  }catch(e){console.warn("Career database save failed",e)}
}
save=function() {
  if(!livingReady){livingPending=true;return}
  if(!livingDb)return legacyLivingSave();
  clearTimeout(livingTimer);livingTimer=setTimeout(livingWrite,200);
};
function livingRestore(data) {
  let x=JSON.parse(data);if(!x?.teams?.[x.school]||!Array.isArray(x.results))return;
  S=x;
  for(let s of S.addedSchools||[])if(s.id===schools.length)schools.push(s);
  for(let table of [S.schoolEdits,S.programGrowth])if(table)
    for(let id of Object.keys(table))if(schools[id])Object.assign(schools[id],table[id]);
  if(S.coaches)for(let id of Object.keys(S.coaches))if(schools[id])schools[id].coach=S.coaches[id];
  if(S.coachDevelopment)for(let id of Object.keys(S.coachDevelopment))
    if(schools[id]?.coach.name===S.coachDevelopment[id].name)Object.assign(schools[id].coach,S.coachDevelopment[id]);
  livingRosterCache.clear();
  if(S.playBooks)studioRegister();
  render();
}
if(typeof indexedDB!=="undefined") {
  try {
    let request=indexedDB.open("FridayHardwood",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("careers");
    request.onsuccess=()=>{
      livingDb=request.result;
      let read=livingDb.transaction("careers","readonly").objectStore("careers").get("current");
      read.onsuccess=()=>{
        try{
          let saved=read.result,localStamp=Number(localStorage.getItem("fh-save-stamp")||0);
          if(saved&&saved.stamp>=localStamp)livingRestore(saved.data);
        }catch(e){console.warn("Career restore failed",e)}
        livingReady=true;if(livingPending){livingPending=false;save()}
      };
      read.onerror=()=>{livingReady=true;if(livingPending)save()};
    };
    request.onerror=()=>{livingReady=true;if(livingPending)save()};
  }catch(e){livingReady=true}
  if(typeof window.addEventListener==="function")window.addEventListener("pagehide",()=>{
    if(livingTimer){clearTimeout(livingTimer);livingWrite();livingTimer=null}
  });
}
render();
