// School-specific eligibility and permanent legacy records.
requiredGpa=function(id){
  let s=schools[id];if(!s)return 2;
  return ({Public:2,Private:2.3,Academy:2.5,Prep:2.7,Independent:0})[s.type]??2;
};
starsFor=function(p){
  let n=p.ovr*.75+p.pot*.25;
  return n>=90?5:n>=82?4:n>=74?3:n>=65?2:n>=58?1:0;
};
function legacyScore(p,id){
  let t=schoolTrophies(id).filter(x=>x.player===p.id);
  let stat=p.seasons||[],extra=stat.reduce((a,s)=>a+(s.to||0)+(s.foul||0),0);
  let score=p.pts+p.reb*1.2+p.ast*1.5+p.stl*2+p.blk*2-extra;
  for(let x of t)score+=/World|National/.test(x.title)?150:/State/.test(x.title)?100:/Conference/.test(x.title)?50:30;
  return Math.round(score);
}
// Require sustained production and honors before retiring a number.
function legacyEligible(p,id){
  return p.gp>=40&&legacyScore(p,id)>=1800&&
    schoolTrophies(id).some(t=>t.player===p.id&&/Champion|Player of|All-State|All-American/.test(t.title));
}
autoRetireSchoolStars=function(){
  let candidates=new Set((S.trophies||[]).filter(t=>t.kind==="Player"&&/Champion|Player of|All-State|All-American/.test(t.title)).map(t=>t.school));
  for(let id of candidates){
    let s=schools[id],data=schoolRecords(id);
    let best=data.players.filter(p=>legacyEligible(p,s.id)).sort((a,b)=>legacyScore(b,s.id)-legacyScore(a,s.id))[0];
    if(!best||hubRetired(s.id).some(x=>x.id===best.id))continue;
    let parts=best.id.split("-").map(Number),p=localPlayers(s.id).find(x=>x.id===best.id)||
      S.graduateProfiles?.[best.id]||S.playerArchive?.[best.id]||
      (parts.length===4?makePlayer(s.id,parts[1],parts[2],parts[3]):null);
    if(!p||p.grade!==12)continue;
    if(hubRetire(s.id,{...p,stats:{gp:best.gp,pts:best.pts}},seasonYear()+1)){
      let r=hubRetired(s.id).at(-1);r.pos=p.pos;r.score=legacyScore(best,s.id);
    }
  }
};
// Retired numbers are selected from the best qualifying graduating careers.
const legacyHall= livingHall;
livingHall=function(id){
  let d=schoolRecords(id),a=S.schoolHall?.[id]||[];
  let players=d.players.map(p=>({p,score:legacyScore(p,id)})).sort((a,b)=>b.score-a.score).slice(0,25);
  let coaches=d.coaches.map(c=>({...c,titles:schoolTrophies(id).filter(t=>t.kind==="Coach"&&t.coach===c.name)}));
  return '<section class="card"><h3>Player Hall of Fame</h3>'+players.map(({p,score})=>
    '<div class="hub-person"><button onclick="schoolRecordPlayer('+id+',\''+p.id+'\')">'+esc(p.name)+'</button><strong>'+score+' HOF pts</strong>'+
    (id===S.school&&legacyEligible(p,id)&&!a.some(x=>x.id===p.id)?'<button onclick="livingInduct('+id+',\'Player\',\''+p.id+'\')">Induct</button>':"")+'</div>').join("")+
    '<p class="muted">Points, rebounds, assists, steals, blocks and honors add value. Recorded turnovers and fouls reduce it.</p></section>'+
    '<section class="card"><h3>Coach Hall of Fame</h3>'+coaches.map(c=>'<div class="log">'+esc(c.name)+' · '+c.w+'–'+c.l+' · '+c.titles.length+' honors</div>').join("")+'</section>'+
    '<section class="card"><h3>School honors</h3>'+hubTrophyMarkup(id,"School")+'<h3>Retired jerseys</h3>'+hubRetiredMarkup(id)+'</section>'+
    '<section class="card"><h3>Inductees</h3>'+a.map(x=>'<div class="log">'+esc(x.name)+' · '+x.type+' · '+x.year+'</div>').join("")+'</section>';
};
function legacyBracket(rounds,title){
  if(!rounds?.length)return '<p>No games recorded.</p>';
  let n=rounds[0].length,unit=76,height=Math.max(120,n*unit);
  let width=rounds.length*190,lines="",boxes="";
  rounds.forEach((games,r)=>{
    let step=height/Math.max(1,games.length);
    games.forEach((g,i)=>{
      let y=step*(i+.5),x=r*190;
      if(r<rounds.length-1){
        let next=height/rounds[r+1].length*(Math.floor(i/2)+.5);
        lines+='<path d="M'+(x+168)+' '+y+' H'+(x+178)+' V'+next+' H'+(x+190)+'"/>';
      }
      let team=(id,score,seed)=>id==null?'<div class="legacy-team legacy-bye">Bye / TBD</div>':
        '<div class="legacy-team" style="--entry-color:'+esc(schools[id]?.colors?.[0]||"#000000")+'"><button onclick="teamDetail('+id+')">'+(seed?'#'+seed+' ':'')+esc(schools[id]?.name||"Team")+'</button><b>'+(score??"")+'</b></div>';
      boxes+='<div class="legacy-match" style="left:'+x+'px;top:'+(y-31)+'px">'+team(g.a,g.x,g.seedA||(!r?i*2+1:null))+team(g.b,g.y,g.seedB||(!r?i*2+2:null))+'</div>';
    });
  });
  return '<section class="card legacy-bracket"><h2>'+esc(title)+'</h2><div class="legacy-scroll"><div class="legacy-round-heads" style="width:'+width+'px">'+rounds.map((g,i)=>'<strong>'+(i===rounds.length-1?"Championship":i===rounds.length-2?"Semifinals":i===rounds.length-3?"Quarterfinals":"Round "+(i+1))+'</strong>').join("")+'</div>'+
    '<div class="legacy-court" style="width:'+width+'px;height:'+height+'px"><svg width="'+width+'" height="'+height+'" style="position:absolute;inset:0;pointer-events:none" fill="none" stroke="#8795a6">'+lines+'</svg>'+boxes+'</div></div></section>';
}
let legacyYear=0,legacyKey="";
function legacyBrackets(){
  let years=Object.keys(S.leaguePostseason||{}).map(Number).sort((a,b)=>b-a);
  if(!years.includes(legacyYear))legacyYear=years[0]||0;
  let d=S.leaguePostseason?.[legacyYear],keys=Object.keys(d?.states||{}).sort();
  if(!keys.includes(legacyKey))legacyKey=keys[0]||"";
  if(!d)return '<h1>Playoff brackets</h1><p class="empty">Complete a season to archive its regional and state brackets.</p>';
  let [state,div]=legacyKey.split(" · "),regions=Object.entries(d.regions||{}).filter(([k])=>k.startsWith(state+" · "+div+" · "));
  let stateResult=d.states[legacyKey];
  if(!stateResult)return '<h1>Playoff brackets</h1><p class="empty">No state bracket was recorded for this season.</p>';
  let [champState,champDiv]=legacyKey.split(" · "),champ=schools[stateResult.champ];
  let conferences=Object.entries(d.conferences||{}).filter(([name])=>schools.some(s=>s.conf===name&&s.state===champState&&s.division===champDiv));
  return '<h1>Playoff brackets</h1><p class="muted">Archived scores and seeds · '+esc(champState)+' · '+esc(champDiv)+'</p><div class="formgrid"><label>Season<select onchange="legacyYear=+this.value;legacyKey=\'\';render()">'+years.map(y=>'<option value="'+y+'" '+(y===legacyYear?"selected":"")+'>'+(baseYear+y-1)+'–'+baseYear+y+'</option>').join("")+'</select></label>'+
    '<label>State and classification<select onchange="legacyKey=this.value;render()">'+keys.map(k=>'<option value="'+esc(k)+'" '+(k===legacyKey?"selected":"")+'>'+esc(k)+'</option>').join("")+'</select></label></div>'+
    '<section class="card"><div class="eyebrow">State champion</div><button class="namebutton" onclick="teamDetail('+stateResult.champ+')">'+logo(stateResult.champ,38)+' '+esc(champ?.name||"Champion")+'</button></section>'+
    '<section class="card"><h2>Conference tournaments</h2><div class="legacy-regions">'+conferences.map(([k,v])=>legacyBracket(v.rounds,k)).join("")+'</div></section>'+
    '<section class="card"><h2>Regional tournaments</h2><div class="legacy-regions">'+regions.map(([k,v])=>legacyBracket(v.rounds,k.split(" · ").at(-1))).join("")+'</div></section>'+
    legacyBracket(stateResult.rounds,champState+" "+champDiv+" state championship");
}
function legacyCommitments(id){
  let list=new Map();
  let changed=false;for(let p of Object.values(S.graduateProfiles||{}))if(p.schoolAtGraduation===id&&!p.commitment){let division=p.ovr>=65?"D3":"JUCO",pool=collegeDirectory.filter(c=>c[1]===division),index=Math.abs(Number(p.id.split("-").at(-1))||0)%Math.max(1,pool.length),college=pool[index];if(college){p.commitment=college[0];p.commitmentDivision=division;p.commitmentYear=p.graduationYear||seasonYear();p.commitmentAuto=true;p.commitmentType="Walk-on pathway";changed=true}}
  for(let p of [...Object.values(S.graduateProfiles||{}),...(S.teams[id]?.players||[])])
    if((p.schoolAtGraduation??p.school)===id&&p.commitment)list.set(p.id,p);
  if(changed)save();
  let rows=[...list.values()].map(p=>({p,division:p.commitmentDivision||collegeDirectory.find(c=>c[0]===p.commitment)?.[1]||Object.keys(extraColleges).find(k=>extraColleges[k].includes(p.commitment))||"Unknown"}));
  return '<section class="card"><h3>College commitments</h3><p>'+rows.length+' total · '+["D1","D2","D3","JUCO"].map(d=>d+" "+rows.filter(x=>x.division===d).length).join(" · ")+'</p>'+
    rows.map(({p,division})=>'<div class="log"><button onclick="showPlayer('+id+',\''+p.id+'\')">'+esc(p.name)+'</button> · '+p.pos+' · Class of '+(p.graduationYear||classYear(p))+' · '+esc(p.commitment)+' · '+division+(p.commitmentAuto?' · Auto-committed at graduation':p.commitmentYear?' · Committed '+p.commitmentYear:"")+'</div>').join("")+'</section>';
}
const collegeBaseRatings={"Duke University":99,"University of North Carolina":98,"University of Kansas":97,"University of Kentucky":96,"Michigan State University":94,"University of Arizona":92,"Appalachian State University":78,"Northwest Missouri State University":91,"West Liberty University":89,"University of Alabama in Huntsville":87,"Missouri Southern State University":85,"Williams College":92,"Amherst College":90,"University of Rochester":87,"South Plains College":90,"John A. Logan College":87,"Moberly Area Community College":84};
let collegeRankDivision="D1";
function collegeDivisionRanks(division){let players=[...Object.values(S.graduateProfiles||{}),...schools.flatMap(s=>S.teams[s.id]?.players||[])],commits=new Map();for(let p of new Map(players.filter(p=>p.commitment).map(p=>[p.id,p])).values())commits.set(p.commitment,(commits.get(p.commitment)||0)+1);return collegeDirectory.filter(c=>c[1]===division).map(([school,div,location,url])=>({school,division:div,location,url,commits:commits.get(school)||0,score:Math.min(99,(collegeBaseRatings[school]||72)+(commits.get(school)||0))})).sort((a,b)=>b.score-a.score||b.commits-a.commits||a.school.localeCompare(b.school))}
function collegeRankNumber(school,division){let list=collegeDivisionRanks(division);let i=list.findIndex(c=>c.school===school);return i<0?null:i+1}
function collegeRankingsPage(){
  let rows=collegeDivisionRanks(collegeRankDivision);
  return '<h1>College rankings</h1><p class="muted">Friday Hardwood program ratings. Recruiting commitments can raise a program’s dynasty score.</p><div class="hub-tabs">'+["D1","D2","D3","JUCO"].map(d=>'<button class="'+(d===collegeRankDivision?"primary":"")+'" onclick="collegeRankDivision=\''+d+'\';render()">'+d+'</button>').join("")+'</div><section class="card"><h2>'+collegeRankDivision+' programs</h2>'+(rows.map((c,i)=>'<div class="hub-person"><strong>#'+(i+1)+'</strong><div><strong>'+esc(c.school)+'</strong><small>'+esc(c.location)+'</small></div><span>'+c.commits+' commits</span><span class="tag">'+c.score+' rating</span>'+(c.url?'<a href="'+esc(c.url)+'" target="_blank" rel="noopener">School ↗</a>':"")+'</div>').join("")||'<p>No programs in this division.</p>')+'</section>';
}
const offerCardBeforeCollegeRank=offerCard;
offerCard=function(o){let rank=collegeRankNumber(o.school,o.division);return (rank?'<div class="row between"><span class="tag">'+esc(o.division)+' Rank #'+rank+'</span></div>':"")+offerCardBeforeCollegeRank(o)};
const legacyHub=hubOpen;
hubOpen=function(id,tab){
  if(tab==="Commitments"){openModal(livingHubHeader(id,"History")+legacyCommitments(id));return}
  legacyHub(id,tab);
  let d=document.getElementById("modal");
  if(tab==="History"||tab==="Overview")d.insertAdjacentHTML("beforeend",'<button onclick="hubOpen('+id+',\'Commitments\')">College commitment history</button>'+legacyCommitments(id));
};
function promotionWindow(){return S.phase==="Season complete"||S.phase==="Tryouts"}
function promoteAssistantToHead(role){
  if(!promotionWindow())return;
  let t=staffData(),p=t.members.find(x=>x.role===role);
  if(!p||![0,1,2,8,9,10].includes(role))return;
  let id=S.school,s=schools[id],old={...s.coach};
  S.coachHistories=S.coachHistories||{};S.coachHistories[id]=S.coachHistories[id]||[];
  let pastSeason=S.phase==="Season complete"?S.season:S.season-1,pastRecords=S.phase==="Season complete"?team().records:S.history?.[0]?.records;
  if(pastSeason>0&&pastRecords&&!S.coachHistories[id].some(x=>x.name===old.name&&x.season===pastSeason))
    S.coachHistories[id].push({name:old.name,season:pastSeason,year:baseYear+pastSeason-1,records:JSON.parse(JSON.stringify(pastRecords)),role:"Head coach",reason:"Replaced by an assistant promotion"});
  let year=baseYear+S.season-1;
  let skill=clamp(Number(p.skill)||65,50,99),plus=role===0?6:role===2?-2:0;
  let next={name:p.name,age:p.age??(31+(role*3)%18),offense:clamp(skill+plus,50,99),defense:clamp(skill+(role===1?6:0),50,99),development:clamp(skill+(role===2?7:0),50,99),appearance:p.appearance||{skin:2,hair:0},bio:"Promoted from "+staffRoles[role]+" at "+s.name+"."};
  t.members=t.members.filter(x=>x!==p);s.coach=next;S.coaches=S.coaches||{};S.coaches[id]={...next};
  S.contract={salary:Math.max(S.contract?.salary||0,Math.round((35000+skill*250)/1000)*1000),years:3,expectation:S.contract?.expectation??.5};
  S.coachMoves=S.coachMoves||[];S.coachMoves.unshift({school:id,name:p.name,from:staffRoles[role],to:"Head coach",season:S.season,year});
  S.careerNews=S.careerNews||[];S.careerNews.unshift({msg:p.name+" promoted to varsity head coach at "+s.name,season:S.season});
  log(p.name+" promoted from "+staffRoles[role]+" to varsity head coach.");save();render();
}
function promoteJvToVarsityAssistant(){
  if(!promotionWindow())return;
  let t=staffData(),jv=t.members.find(x=>x.role===6),slot=t.members.find(x=>x.role===8);
  if(!jv||slot)return;
  jv.role=8;S.coachMoves=S.coachMoves||[];S.coachMoves.unshift({school:S.school,name:jv.name,from:"JV coach",to:"Head assistant coach",season:S.season,year:baseYear+S.season-1});
  log(jv.name+" promoted from JV head coach to varsity head assistant.");save();render();
}
const legacyStaffOffice=staffOffice;
staffOffice=function(){
  let t=staffData(),open=promotionWindow(),assistants=t.members.filter(p=>[0,1,2,8,9,10].includes(p.role));
  let history=S.coachHistories?.[S.school]||[],jv=t.members.find(x=>x.role===6),slot=t.members.some(x=>x.role===8);
  let h='<section class="card"><h2>Staff promotions</h2><p class="muted">Promotions are available after a season or before tryouts.</p>'+
    (assistants.map(p=>'<div class="row between log"><span>'+esc(p.name)+' · '+esc(staffRoles[p.role])+'</span><button '+(!open?"disabled":"")+' onclick="promoteAssistantToHead('+p.role+')">Promote to varsity head coach</button></div>').join("")||'<p class="muted">Hire an offensive, defensive, player development, or assistant coach to open a promotion path.</p>')+
    (jv?'<div class="row between log"><span>'+esc(jv.name)+' · JV head coach</span><button '+(!open||slot?"disabled":"")+' onclick="promoteJvToVarsityAssistant()">Promote to varsity assistant</button></div>':'<p class="muted">Hire a JV coach to make a varsity assistant promotion available.</p>')+
    (jv&&slot?'<p class="muted">Open the varsity assistant position before moving the JV coach up.</p>':"")+'</section>'+
    '<section class="card"><h2>Head coach history</h2>'+(history.map(x=>'<div class="log"><strong>'+x.year+' · '+esc(x.name)+'</strong><div>'+(x.records?.[0]?.w||0)+'–'+(x.records?.[0]?.l||0)+' · '+esc(x.reason||"Coaching appointment")+'</div></div>').join("")||'<p class="muted">Promotions and past head coaches will be recorded here.</p>')+'</section>';
  let directory='<section class="card"><h2>Staff directory</h2>'+
    (t.members.map(p=>'<div class="hub-person"><button class="namebutton" onclick="livingStaffProfile('+S.school+','+p.role+')">'+personArt(p,true,40)+' <span>'+esc(p.name)+'<small>'+esc(staffRoles[p.role]||"Assistant coach")+' · '+(p.seasonsCoached||0)+' seasons on staff</small></span></button><strong>'+p.skill+' OVR</strong></div>').join("")||'<p class="muted">Hire an assistant to build the staff directory.</p>')+'</section>';
  return legacyStaffOffice()+h+directory;
};
const legacyNewSeason=newSeason;
newSeason=function(){
  if(S.phase==="Season complete"){
    let members=staffData().members||[],coach=schools[S.school].coach;
    for(let p of members){
      p.seasonsCoached=(p.seasonsCoached||0)+1;
      p.experience=p.experience||[];
      p.experience.unshift({season:S.season,year:baseYear+S.season-1,role:staffRoles[p.role],record:{...team().records[0]}});
      if((p.skill||0)<99&&((coach.development||60)>=80||p.seasonsCoached%2===0))p.skill++;
    }
    if(members.length)log("Staff gained experience from the completed season.");
  }
  return legacyNewSeason();
};
const legacySchoolRecords=schoolRecords;
schoolRecords=function(id){
  let data=legacySchoolRecords(id),map=new Map(data.coaches.map(c=>[c.name,c]));
  for(let h of S.coachHistories?.[id]||[]){let year=h.year??baseYear+(h.season||1)-1,r=h.records?.[0]||{w:0,l:0},c=map.get(h.name);
    if(!c){c={name:h.name,w:0,l:0,seasons:[]};map.set(h.name,c)}
    if(!c.seasons.some(x=>x.year===year)){c.w+=r.w||0;c.l+=r.l||0;c.seasons.push({year,w:r.w||0,l:r.l||0})}
  }
  return {...data,coaches:[...map.values()]};
};
const legacyCoachProfile=coachProfile;
coachProfile=function(id){
  legacyCoachProfile(id);
  let current=schools[id]?.coach?.name,history=(S.coachHistories?.[id]||[]).map(h=>({name:h.name,role:h.role||"Head coach",year:h.year,record:h.records?.[0]}));
  let moves=(S.coachMoves||[]).filter(m=>m.school===id&&(m.name===current||m.name===schools[id]?.coach?.name)).map(m=>({name:m.name,role:m.to,year:m.year,from:m.from}));
  let rows=[...history,...moves];
  document.getElementById("modal")?.insertAdjacentHTML("beforeend",'<section class="card"><h3>Past coaching roles</h3>'+
    (rows.map(x=>'<div class="log"><strong>'+esc(x.name)+'</strong><div>'+esc(x.role)+' · '+x.year+(x.record?' · '+(x.record.w||0)+'–'+(x.record.l||0):x.from?' · Promoted from '+esc(x.from):'')+'</div></div>').join("")||'<p class="muted">Past coaching roles will appear here as seasons and promotions are recorded.</p>')+'</section>');
};
function playerArchetype(p){
  if(p.archetype)return p.archetype;
  let x=p.stats?.extra||{},g=Math.max(1,p.stats?.gp||0),reb=(x.reb||0)/g,ast=(x.ast||0)/g,blk=(x.blk||0)/g,three=(x.three||0)/g;
  if(g>1){
    if(three>=3.2)return "Sharpshooter";
    if(ast>=5)return "Playmaker";
    if(blk>=1.7)return "Rim Protector";
    if(reb>=7)return "Rebounder";
    if((x.stl||0)/g>=1.7)return "Two-Way Defender";
    if(three>=1.5&&reb>=4)return "Stretch Forward";
  }
  return ({PG:"Playmaker",SG:"Sharpshooter",SF:"Two-Way Wing",PF:"Rebounder",C:"Rim Protector"})[p.pos]||"All-Around";
}
function universePulse(){
  let teams=teamRankings(),players=worldPlayers().slice(0,10),year=Object.keys(S.leaguePostseason||{}).map(Number).sort((a,b)=>b-a)[0],post=year?S.leaguePostseason[year]:null;
  let growth=Object.entries(S.programGrowth||{}).map(([id,p])=>({id:+id,...p})).sort((a,b)=>b.strength-a.strength).slice(0,10);
  let commits=[...Object.values(S.graduateProfiles||{}),...schools.flatMap(s=>localPlayers(s.id,0))].filter(p=>p.commitment).slice(0,10);
  let card=(title,body)=>'<section class="card"><h2>'+title+'</h2>'+body+'</section>';
  let rankRows=teams.slice(0,10).map((x,i)=>'<div class="hub-person"><b>#'+(i+1)+'</b><button class="namebutton" onclick="teamDetail('+x.s.id+')">'+logo(x.s.id,30)+' '+esc(x.s.name)+'</button><strong>'+x.wins+'–'+x.loss+'</strong></div>').join("");
  let prospectRows=players.map((x,i)=>'<div class="hub-person"><b>#'+(i+1)+'</b><button class="namebutton" onclick="showPlayer('+x.s.id+',\''+x.p.id+'\')">'+esc(x.p.name)+'</button><span>'+starsFor(x.p)+'★ · '+x.p.pos+' · '+esc(x.s.name)+'</span></div>').join("");
  let champs=type=>Object.entries(post?.[type]||{}).slice(0,10).map(([k,v])=>'<div class="log">'+esc(k)+' · <button class="namebutton" onclick="teamDetail('+v.champ+')">'+esc(schools[v.champ]?.name||"Champion")+'</button></div>').join("")||'<p class="muted">No completed brackets yet.</p>';
  let news=(kind)=>{let a=(S.worldNews||[]).filter(x=>x.kind===kind).slice(0,8);return a.map(x=>'<div class="log">'+esc(x.title||x.msg||x.text||kind)+'</div>').join("")||'<p class="muted">No '+kind.toLowerCase()+' updates yet.</p>'};
  return '<h1>Basketball universe</h1><p class="muted">A league-wide look at the schools, players, results, and moves shaping this season.</p><div class="grid">'+
    card("National team rankings",rankRows)+card("Top prospects",prospectRows)+card("State champions",champs("states"))+card("Conference champions",champs("conferences"))+
    card("Transfer wire",news("Transfers"))+card("Reclassification tracker",(S.cpuReclassLog||[]).slice(-8).reverse().map(x=>'<div class="log"><button class="namebutton" onclick="showPlayer('+x.school+',\''+x.id+'\')">'+esc(x.name)+'</button> · '+esc(schools[x.school]?.name||"School")+' · '+(x.medical?"Medical":"Reclassified")+'</div>').join("")||'<p class="muted">No moves recorded yet.</p>')+
    card("College commitments",commits.map(p=>'<div class="log"><button class="namebutton" onclick="showPlayer('+p.school+',\''+p.id+'\')">'+esc(p.name)+'</button> · '+esc(p.commitment)+'</div>').join("")||'<p class="muted">No commitments recorded yet.</p>')+
    card("Program growth",growth.map(x=>'<div class="hub-person"><button class="namebutton" onclick="teamDetail('+x.id+')">'+esc(schools[x.id]?.name||"School")+'</button><span>Program '+x.strength+' · Facilities '+x.facilities+'</span></div>').join("")||'<p class="muted">Program changes appear after seasons finish.</p>')+
    card("Coaching moves",(S.coachMoves||[]).slice(0,8).map(x=>'<div class="log">'+esc(x.name)+' · '+esc(x.from)+' → '+esc(x.to)+' · '+x.year+'</div>').join("")||'<p class="muted">No coaching moves yet.</p>')+
    card("League headlines",news("Championship")+news("Recruiting"))+'</div>';
}
const legacyPlayerProfile=profilePlayer;
profilePlayer=function(id,pid){
  legacyPlayerProfile(id,pid);
  let p=localPlayers(id).find(x=>x.id===pid)||S.teams[id]?.players.find(x=>x.id===pid)||team().candidates.find(x=>x.id===pid);
  if(p)document.getElementById("modal")?.insertAdjacentHTML("beforeend",'<section class="card"><h3>Player type</h3><span class="tag">'+esc(playerArchetype(p))+'</span><p class="muted">Based on position and season production.</p></section>');
};
const legacyPlayerTable=playerTable;
playerTable=function(ps){
  return '<div class="tablewrap"><table><thead><tr><th>Player</th><th>Captain</th><th>Type</th><th>Stars</th><th>Pos</th><th>Class</th><th>OVR</th><th>PPG</th><th>RPG</th><th>APG</th><th>GPA</th><th>Availability</th></tr></thead><tbody>'+
    ps.map(p=>{let g=Math.max(1,p.stats?.gp||0),x=p.stats?.extra||{},captains=S.teamCaptains?.[S.season]||[],available=p.injury?"Injured"+(p.injuryWeeks?" · "+p.injuryWeeks+" wk":""):p.susp?"Suspended":"Available";return '<tr><td><button class="namebutton" onclick="showPlayer('+p.school+',\''+p.id+'\')">'+personArt(p,false,38)+' '+esc(p.name)+'</button></td><td>'+(captains.includes(p.id)?'<span class="tag gold">Captain</span>':'—')+'</td><td><span class="tag">'+esc(playerArchetype(p))+'</span></td><td>'+starsFor(p)+'★</td><td>'+p.pos+'</td><td>'+classYear(p)+'</td><td>'+p.ovr+'</td><td>'+((p.stats?.pts||0)/g).toFixed(1)+'</td><td>'+((x.reb||0)/g).toFixed(1)+'</td><td>'+((x.ast||0)/g).toFixed(1)+'</td><td>'+p.gpa.toFixed(2)+'</td><td>'+esc(available)+' · '+status(p)+'</td></tr>'}).join("")+'</tbody></table></div>';
};
function setTeamCaptain(){
  let select=document.getElementById("captainChoice"),pid=select?.value;if(!pid)return;
  S.teamCaptains=S.teamCaptains||{};S.teamCaptains[S.season]=S.teamCaptains[S.season]||[];
  let list=S.teamCaptains[S.season],p=team().players.find(x=>x.id===pid);
  if(!p)return;
  if(list.includes(pid))list=list.filter(x=>x!==pid);
  else if(list.length<2)list=[...list,pid];
  else {log("A team can have up to two captains.");return}
  S.teamCaptains[S.season]=list;
  S.captainHistory=S.captainHistory||[];S.captainHistory=S.captainHistory.filter(x=>!(x.season===S.season&&x.player===pid));
  if(list.includes(pid))S.captainHistory.unshift({season:S.season,player:pid,name:p.name,school:S.school,team:levels[p.team]});
  save();render();
}
function captainPanel(){
  let list=S.teamCaptains?.[S.season]||[],players=team().players.filter(p=>!p.removed&&p.team===level);
  return '<section class="card"><h2>Team captains</h2><p class="muted">Choose up to two active players. Captain selections stay in the season history.</p><div class="row"><select id="captainChoice">'+players.map(p=>'<option value="'+p.id+'">'+esc(p.name)+' · '+levels[p.team]+'</option>').join("")+'</select><button onclick="setTeamCaptain()">Add / remove captain</button></div>'+
    '<p>Current: '+(list.map(id=>{let p=team().players.find(x=>x.id===id);return p?esc(p.name):""}).filter(Boolean).join(" · ")||"No captains selected")+'</p>'+
    '<h3>Past captains</h3>'+(S.captainHistory||[]).filter(x=>x.school===S.school).slice(0,12).map(x=>'<div class="log">'+esc(x.name)+' · '+esc(x.team)+' · '+(baseYear+x.season-1)+'</div>').join("")+'</section>';
}
const legacyBody=body;
body=function(){
  if(page==="College rankings")return collegeRankingsPage();
  if(page==="Roster")return legacyBody()+captainPanel();
  if(page==="Basketball universe")return universePulse();
  if(page==="Regional and state brackets"||page==="Championship brackets")return legacyBrackets();
  if(page==="Coach rankings"){
    let map=new Map();
    for(let t of S.trophies||[])if(t.kind==="Coach"){
      let c=map.get(t.coach)||{name:t.coach,id:t.school,conf:0,state:0,nat:0};
      if(/Conference/.test(t.title))c.conf++;else if(/State/.test(t.title))c.state++;else if(/National|World/.test(t.title))c.nat++;
      map.set(t.coach,c);
    }
    return '<h1>Coach championship leaderboard</h1><section class="card">'+[["Conference titles","conf"],["State titles","state"],["National and world titles","nat"]].map(([label,k])=>'<h2>'+label+'</h2>'+[...map.values()].filter(c=>c[k]).sort((a,b)=>b[k]-a[k]).slice(0,25).map(c=>'<div class="hub-person"><button onclick="coachProfile('+c.id+')">'+esc(c.name)+'</button><strong>'+c[k]+'</strong></div>').join("")).join("")+'</section>';
  }
  return legacyBody();
};
pages.push("Regional and state brackets");
pages.push("Basketball universe");
pages.push("College rankings");
const rivalryWeekNumber=9, baseScheduleWithRivalry=schedule;
function rivalryOpponent(){
  S.rivalryOpponents=S.rivalryOpponents||{};let saved=S.rivalryOpponents[S.season];if(saved&&schools[saved])return schools[saved];
  let me=schools[S.school],peers=schools.filter(s=>s.id!==me.id&&(s.conf===me.conf||s.state===me.state));
  peers.sort((a,b)=>Math.abs(a.strength-me.strength)-Math.abs(b.strength-me.strength)||a.id-b.id);
  let rival=peers[0]||schools[(me.id+1)%schools.length];S.rivalryOpponents[S.season]=rival.id;return rival;
}
function isRivalryWeek(w){return Number(w)===rivalryWeekNumber}
schedule=function(w){return isRivalryWeek(w)?rivalryOpponent():baseScheduleWithRivalry(w)};
const playBeforeRivalry=playGame;
playGame=function(level,opp,label){if(S.week===rivalryWeekNumber&&opp?.id===rivalryOpponent().id)label="Rivalry Week";return playBeforeRivalry(level,opp,label)};
const playerGoalChoices=[["PPG",15],["Rebounds per game",6],["Assists per game",4],["Steals per game",1.5],["Minutes per game",20]];
function playerGoalValue(p,g){let gp=Math.max(1,p.stats?.gp||0),x=p.stats?.extra||{};return g==="PPG"?(p.stats?.pts||0)/gp:g==="Rebounds per game"?(x.reb||0)/gp:g==="Assists per game"?(x.ast||0)/gp:g==="Steals per game"?(x.stl||0)/gp:(x.min||0)/gp}
function savePlayerGoal(pid){let p=findPlayer(pid),i=Number(document.getElementById("playerGoalChoice")?.value);if(!p||!playerGoalChoices[i])return;let [type,target]=playerGoalChoices[i];p.goal={type,target,season:S.season};log(p.name+" set a season goal: "+target+" "+type+".");save();render();playerModal(pid)}
function playerGoalPanel(p){let g=p.goal,history=p.goalHistory||[];return '<section class="card"><h3>Player goal</h3>'+(g?'<p>'+esc(g.target+' '+g.type)+' · '+(g.season===S.season?'In progress':g.met?'Met':'Missed')+'</p>':'<p>No active goal set.</p>')+(p.transferInterest?'<p class="warning">Considering a transfer · '+esc(p.transferReason||"Unmet goal")+'</p>':"")+'<div class="row"><select id="playerGoalChoice">'+playerGoalChoices.map(([n,v],i)=>'<option value="'+i+'">'+v+' '+esc(n)+'</option>').join("")+'</select><button onclick="savePlayerGoal(\''+p.id+'\')">Set goal</button></div>'+(history.slice(-4).reverse().map(x=>'<div class="log">'+(baseYear+x.season-1)+' · '+esc(x.goal)+' · '+(x.met?'Met':'Missed')+'</div>').join("")||'<p class="muted">Goals appear here after each season.</p>')+'</section>'}
function assessPlayerGoals(){for(let p of team().players){if(!p.goal||p.goal.season!==S.season)continue;let met=playerGoalValue(p,p.goal.type)>=p.goal.target;p.goal.met=met;p.goalHistory=p.goalHistory||[];p.goalHistory.push({season:S.season,goal:p.goal.target+" "+p.goal.type,met});if(!met&&p.grade<12){let r=rng(S.seed+S.season*117+Number(p.id.split("-").at(-1))*29);if(r()<.35){p.transferInterest=true;p.transferReason="Player goal missed";log(p.name+" is considering a transfer after missing a season goal.")}}else if(met)log(p.name+" reached the goal of "+p.goal.target+" "+p.goal.type+".");p.goal=null}}
const playerModalBeforeGoals=playerModal;
playerModal=function(pid){playerModalBeforeGoals(pid);let p=findPlayer(pid);if(p)document.getElementById("modal")?.insertAdjacentHTML("beforeend",playerGoalPanel(p))};
const advanceBeforeGoals=advance;
advance=function(){let season=S.season,phase=S.phase; if(phase==="Season complete")assessPlayerGoals();return advanceBeforeGoals()};
const transferBeforeHistory=transfer,receiveBeforeHistory=receiveTransfer;
function addTransferHistory(p,from,to){p.transferHistory=p.transferHistory||[];let entry={from,to,year:seasonYear(),reason:p.transferReason||"Player transfer"};p.transferHistory.push(entry);p.history=p.history||[];p.history.push("Transferred from "+schools[from].name+" to "+schools[to].name+" · "+entry.year);S.transferLog=S.transferLog||[];S.transferLog.unshift({player:p.id,name:p.name,...entry});p.transferInterest=false;p.transferReason=""}
transfer=function(p,id){if(!p)return;let from=p.school,result=transferBeforeHistory(p,id);if(p.school===id&&from!==id){addTransferHistory(p,from,id);save();render()}return result};
receiveTransfer=function(id,i){let p=ensure(id).players[i],from=id,result=receiveBeforeHistory(id,i);if(p&&p.school===S.school&&from!==S.school){addTransferHistory(p,from,S.school);save();render()}return result};
const bodyBeforeGoals=body;
body=function(){if(page==="Rivalry week"){let rival=rivalryOpponent(),game=S.results.find(g=>g.season===S.season&&g.week===rivalryWeekNumber&&g.l===0&&g.label==="Rivalry Week");return '<h1>Rivalry week</h1><p class="muted">Week '+rivalryWeekNumber+' · '+seasonYear()+'–'+(seasonYear()+1)+'</p><section class="card"><div class="row between"><button class="namebutton" onclick="teamDetail('+S.school+')">'+logo(S.school,48)+' '+esc(schools[S.school].name)+'</button><strong>VS</strong><button class="namebutton" onclick="teamDetail('+rival.id+')">'+logo(rival.id,48)+' '+esc(rival.name)+'</button></div><p>'+esc(schools[S.school].conf)+' · '+(locationFor(rivalryWeekNumber)?'Home rivalry game':'Away rivalry game')+'</p><p>'+(game?'Final · '+game.a+'–'+game.b:'Scheduled')+'</p></section>'}let content=bodyBeforeGoals();if(page==="Transfers"){let rows=team().players.filter(p=>p.transferInterest);return '<section class="card"><h2>Players considering a transfer</h2>'+(rows.map(p=>'<div class="hub-person"><button class="namebutton" onclick="showPlayer('+S.school+',\''+p.id+'\')">'+esc(p.name)+'</button><span>'+esc(p.transferReason||"Considering options")+'</span></div>').join("")||'<p class="muted">No players are considering a transfer.</p>')+'</section>'+content}return content};
const profileBeforeTransferHistory=profilePlayer;
profilePlayer=function(id,pid){profileBeforeTransferHistory(id,pid);let p=S.graduateProfiles?.[pid]||S.teams[id]?.players.find(x=>x.id===pid)||localPlayers(id).find(x=>x.id===pid);if(p){let rows=p.transferHistory||[];document.getElementById("modal")?.insertAdjacentHTML("beforeend",'<section class="card"><h3>Transfer history</h3>'+(rows.map(x=>'<div class="log">'+x.year+' · '+esc(schools[x.from]?.name||"Unknown school")+' → '+esc(schools[x.to]?.name||"Unknown school")+' · '+esc(x.reason)+'</div>').join("")||'<p class="muted">No transfers recorded.</p>')+'</section>')}};
pages.push("Rivalry week");
function toggleColorMode(){
  S.uiTheme=(S.uiTheme||"dark")==="dark"?"light":"dark";
  let themeMeta=document.querySelector('meta[name="theme-color"]');if(themeMeta)themeMeta.content=S.uiTheme==="light"?"#f1f4f8":"#000000";
  save();render();
}
const themeRender=render;
let quickSearchIndex=null,quickSearchSeason=0;
function buildQuickSearchIndex(){if(quickSearchIndex&&quickSearchSeason===S.season)return quickSearchIndex;quickSearchSeason=S.season;quickSearchIndex=[];for(let s of schools){quickSearchIndex.push({type:"School",label:s.name+" "+s.mascot,name:s.name+" "+s.mascot+" "+s.state,id:s.id,school:s.id});quickSearchIndex.push({type:"Coach",label:s.coach.name,name:s.coach.name+" "+s.name,id:s.id,school:s.id});for(let l=0;l<(s.fresh?3:2);l++)for(let p of localPlayers(s.id,l))quickSearchIndex.push({type:"Player",label:p.name,name:p.name+" "+s.name+" "+p.pos,id:p.id,school:s.id})}return quickSearchIndex}
function quickSearch(value){let out=document.getElementById("quickSearchResults"),q=(value||"").trim().toLowerCase();if(!out)return;if(q.length<2){out.innerHTML='<p class="muted">Type at least two letters.</p>';return}let rows=buildQuickSearchIndex().filter(x=>x.name.toLowerCase().includes(q)).slice(0,40);out.innerHTML=rows.map(x=>'<div class="hub-person"><span class="tag">'+x.type+'</span><button class="namebutton" onclick="'+(x.type==="School"?'teamDetail('+x.school+')':x.type==="Coach"?'coachProfile('+x.school+')':'showPlayer('+x.school+',\''+x.id+'\')')+'">'+esc(x.label)+'</button><small>'+esc(schools[x.school].name)+'</small></div>').join("")||'<p class="muted">No matches found.</p>'}
function openQuickSearch(){openModal('<h2>Search Friday Hardwood</h2><p class="muted">Find schools, players, and coaches across the basketball world.</p><input id="quickSearchInput" type="search" placeholder="Search names, schools, or states" oninput="quickSearch(this.value)" autocomplete="off"><div id="quickSearchResults"><p class="muted">Type at least two letters.</p></div>')}
render=function(){
  themeRender();
  if(document.body?.classList)document.body.classList.toggle("light-mode",S.uiTheme==="light");
  let themeMeta=document.querySelector('meta[name="theme-color"]');if(themeMeta)themeMeta.content=S.uiTheme==="light"?"#f1f4f8":"#000000";
  let header=document.querySelector("header");
  if(header&&!document.getElementById("themeToggle"))
    header.insertAdjacentHTML("beforeend",'<button id="themeToggle" class="theme-toggle" aria-pressed="'+(S.uiTheme!=="light")+'" onclick="toggleColorMode()">'+(S.uiTheme==="light"?"Dark mode":"Dark mode · On")+'</button>');
  if(header&&!document.getElementById("quickSearchButton"))header.insertAdjacentHTML("beforeend",'<button id="quickSearchButton" class="theme-toggle" onclick="openQuickSearch()">Search</button>');
};
render();
