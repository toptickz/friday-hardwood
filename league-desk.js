let deskStarType="State",deskStarState="AL",deskPostType="State",deskPostYear=0,deskPostKey="";
let deskRank="National",deskRankState="AL",deskMetric="Points",deskScope="Season";
function deskStars(){
  let years=Object.keys(S.allStars||{}).map(Number).sort((a,b)=>b-a);
  if(!years.length)return '<h1>All-Star Weekend</h1><section class="card"><p>State, national and world games are selected after the season.</p></section>';
  if(!years.includes(allStarYear))allStarYear=years[0];
  let a=S.allStars[allStarYear],g=deskStarType==="State"?S.stateAllStars?.[allStarYear]?.[deskStarState]:deskStarType==="World"?a.world:a.national;
  let coaches=deskStarType==="State"?g?.coaches:deskStarType==="World"?a.worldCoaches:a.coaches;
  return '<h1>All-Star Weekend</h1><div class="formgrid"><label>Season<select onchange="allStarYear=+this.value;render()">'+years.map(y=>'<option value="'+y+'" '+(y===allStarYear?"selected":"")+'>'+ (baseYear+y-1)+'–'+(baseYear+y)+'</option>').join("")+'</select></label>'+
    '<label>Game<select onchange="deskStarType=this.value;render()">'+["State","National","World"].map(t=>'<option '+(t===deskStarType?"selected":"")+'>'+t+'</option>').join("")+'</select></label>'+
    (deskStarType==="State"?'<label>State<select onchange="deskStarState=this.value;render()">'+states.map(s=>'<option '+(s===deskStarState?"selected":"")+'>'+s+'</option>').join("")+'</select></label>':"")+'</div>'+
    (g?'<section class="card"><div class="eyebrow">'+deskStarType+' All-Star Game</div><div class="score">'+g.score.join(" – ")+'</div>'+
      '<div class="grid">'+g.rosters.map((ps,i)=>'<div><h3>'+(deskStarType==="State"?(i?"Western":"Eastern"):(i?"Team West":"Team East"))+'</h3>'+
        (coaches?.[i]!==undefined?'<button class="namebutton" onclick="coachProfile('+coaches[i]+')">Coach '+esc(schools[coaches[i]].coach.name)+'</button>':"")+
        ps.map(p=>'<div class="hub-person"><button class="namebutton" onclick="showPlayer('+p.school+',\''+p.id+'\')">'+esc(p.name)+'</button><span>'+p.gamePts+' PTS '+(p.id===g.mvp?"· MVP":"")+'</span></div>').join("")+'</div>').join("")+'</div></section>':
      '<p class="empty">No '+deskStarType.toLowerCase()+' game recorded for this season.</p>')+
    '<section class="card"><h2>Season honors</h2>'+a.awards.map(x=>'<div class="hub-person"><span>'+esc(x.award)+'</span><button class="namebutton" onclick="showPlayer('+x.school+',\''+x.player+'\')">'+esc(x.name)+'</button></div>').join("")+'</section>';
}
function deskHonors(){
  let all=allStarCandidates(),me=schools[S.school];
  let groups=[["Conference",all.filter(p=>schools[p.school].conf===me.conf)],["State",all.filter(p=>p.state===me.state)],["National",all]];
  return '<h1>Honors & awards</h1><p class="muted">The five highest-scoring selections in each group are based on season performance.</p>'+
    '<div class="grid">'+groups.map(([name,ps])=>'<section class="card"><h2>'+(name==="National"?"All-American":"All-"+name)+'</h2>'+
      (ps.slice(0,5).map((p,i)=>'<div class="hub-person"><span>#'+(i+1)+'</span><button class="namebutton" onclick="showPlayer('+p.school+',\''+p.id+'\')">'+esc(p.name)+'</button></div>').join("")||'<p class="empty">No games recorded.</p>')+'</section>').join("")+'</div>'+
    '<section class="card"><h2>Recorded honors · '+esc(me.name)+'</h2>'+hubTrophyMarkup(me.id,"Player")+'</section>';
}
function deskPoll(){
  let all=teamRankings(),me=schools[S.school],st=deskRankState;
  let counts={state:{},conf:{},city:{}},rows=[];
  const city=s=>s.city||s.name.replace(/\s+(High|Academy|Prep|Christian.*)$/i,"").toLowerCase();
  for(let [i,x] of all.entries()){
    let s=x.s,sk=s.state,ck=s.conf,tk=s.state+"|"+city(s);
    counts.state[sk]=(counts.state[sk]||0)+1;counts.conf[ck]=(counts.conf[ck]||0)+1;counts.city[tk]=(counts.city[tk]||0)+1;
    if(deskRank==="World"||deskRank==="National"&&states.includes(s.state)||deskRank==="State"&&s.state===st||deskRank==="City"&&s.state===st&&city(s)===city(me))
      rows.push({...x,world:i+1,sr:counts.state[sk],cr:counts.conf[ck]});
  }
  return '<h1>Team rankings</h1><div class="hub-tabs">'+["National","State","City","World"].map(t=>'<button class="'+(t===deskRank?"primary":"")+'" onclick="deskRank=\''+t+'\';render()">'+t+'</button>').join("")+'</div>'+
    (deskRank==="State"?'<label>State<select onchange="deskRankState=this.value;render()">'+states.map(s=>'<option '+(s===st?"selected":"")+'>'+s+'</option>').join("")+'</select></label>':"")+
    (deskRank==="City"?'<p class="muted">City area · '+esc(city(me))+' · '+me.state+'</p>':"")+
    '<section class="card"><h2>'+deskRank+' rankings</h2>'+rows.slice(0,50).map((x,i)=>'<div class="hub-rank '+(i===0?"rank-first":"")+'"><b class="rank-badge">'+(i+1)+'</b>'+
      '<button class="namebutton" onclick="teamDetail('+x.s.id+')">'+logo(x.s.id,38)+'<span>'+esc(x.s.name)+'<small>'+esc(x.s.mascot)+' · '+x.s.state+'</small></span></button>'+
      '<div class="rank-meta"><strong>'+x.wins+'–'+x.loss+'</strong><small>State #'+x.sr+' · Conf #'+x.cr+'</small></div></div>').join("")+'</section>';
}
function hubBracket(rounds,title){
  if(!rounds?.length)return '<section class="card"><h2>'+esc(title)+'</h2><p>One qualifier advanced without a game.</p></section>';
  return '<section class="card"><h2>'+esc(title)+'</h2><p class="muted">Scroll across to see every round.</p><div class="bracket">'+rounds.map((games,i)=>{
    let label=i===rounds.length-1?"Championship":i===rounds.length-2?"Semifinals":i===rounds.length-3?"Quarterfinals":"Round "+(i+1);
    return '<div class="round"><div class="eyebrow">'+label+'</div>'+games.map(g=>'<div class="match">'+
      [g.a,g.b].map((id,j)=>id===null||id===undefined?'<small class="bye">Bye / TBD</small>':
        '<button class="'+(g.win===id?"winner":"")+'" onclick="teamDetail('+id+')">'+(j?g.seedB?"#"+g.seedB+" ":"":g.seedA?"#"+g.seedA+" ":"")+esc(schools[id].name)+' <b>'+(j?g.y??"":g.x??"")+'</b></button>').join("")+'</div>').join("")+'</div>';
  }).join("")+'</div></section>';
}
function deskPost(){
  let years=Object.keys(S.leaguePostseason||{}).map(Number).sort((a,b)=>b-a);
  let current=S.leagueBrackets?.[0],h='<h1>Championship brackets</h1>';
  if(current&&S.phase==="Playoffs")h+=hubBracket(current.conf,"Your conference")+hubBracket(current.regional,"Your regional")+hubBracket(current.state,"Your state");
  if(!years.length)return h+'<p class="empty">Completed brackets appear after the season.</p>';
  if(!years.includes(deskPostYear))deskPostYear=years[0];
  let d=S.leaguePostseason[deskPostYear],key=deskPostType==="State"?"states":deskPostType==="Regional"?"regions":"conferences",map=d[key]||{},keys=Object.keys(map).sort();
  if(!keys.includes(deskPostKey))deskPostKey=keys[0]||"";
  h+='<div class="formgrid"><label>Season<select onchange="deskPostYear=+this.value;deskPostKey=\'\';render()">'+years.map(y=>'<option value="'+y+'" '+(y===deskPostYear?"selected":"")+'>'+ (baseYear+y-1)+'–'+(baseYear+y)+'</option>').join("")+'</select></label>'+
    '<label>Stage<select onchange="deskPostType=this.value;deskPostKey=\'\';render()">'+["State","Regional","Conference"].map(t=>'<option '+(t===deskPostType?"selected":"")+'>'+t+'</option>').join("")+'</select></label>'+
    '<label>Bracket<select onchange="deskPostKey=this.value;render()">'+keys.map(k=>'<option '+(k===deskPostKey?"selected":"")+'>'+esc(k)+'</option>').join("")+'</select></label></div>';
  let b=map[deskPostKey];return h+(b?'<p>Champion · <button class="namebutton" onclick="teamDetail('+b.champ+')">'+esc(schools[b.champ].name)+'</button></p>'+hubBracket(b.rounds,deskPostKey):'<p class="empty">No bracket at this stage was recorded.</p>');
}
function deskTournament(){
  let all=teamRankings(),h=deskPoll()+'<section class="card"><h2>Postseason tournaments</h2><p>National Top 50 · World Top 10</p>';
  for(let [k,n] of [["national","National"],["world","World"]])h+='<button '+(S.phase!=="Season complete"||S[k]?.season===S.season?"disabled":"")+' onclick="'+k+'Tournament()">'+n+' tournament</button> ';
  h+='</section>';
  for(let [k,n,count] of [["national","National",50],["world","World",10]]){
    if(S[k]?.season===S.season)h+=hubBracket(S[k].rounds,n+" playoff");
    else {let ids=all.filter(x=>k==="world"||states.includes(x.s.state)).slice(0,count).map(x=>x.s.id);h+=previewInvitation(ids,n+" playoff preview")}
  }
  return h;
}
function deskArchives(){
  let years=Object.keys(S.invitations||{}).map(Number).sort((a,b)=>b-a);
  if(!years.length)return '<h1>Tournament archives</h1><button onclick="go(\'Championship brackets\')">State and regional brackets</button><p class="empty">No national or world tournaments recorded yet.</p>';
  if(!years.includes(invArchiveYear))invArchiveYear=years[0];
  let b=S.invitations[invArchiveYear][archiveType==="National"?"national":"world"];
  return '<h1>Tournament archives</h1><div class="formgrid"><label>Season<select onchange="invArchiveYear=+this.value;render()">'+years.map(y=>'<option value="'+y+'" '+(y===invArchiveYear?"selected":"")+'>'+ (baseYear+y-1)+'–'+(baseYear+y)+'</option>').join("")+'</select></label>'+
    '<label>Tournament<select onchange="archiveType=this.value;render()">'+["National","World"].map(x=>'<option '+(x===archiveType?"selected":"")+'>'+x+'</option>').join("")+'</select></label></div>'+
    (b?hubBracket(b.rounds,archiveType+" playoff"):'<p class="empty">No tournament recorded.</p>')+'<button onclick="go(\'Championship brackets\')">State and regional brackets</button>';
}
function deskTeamRecords(){
  let keys={Points:"pts",Steals:"stl",Wins:"w"},k=keys[deskMetric],rows=[];
  for(let [year,data] of Object.entries(S.cpu||{}))for(let [id,levels] of Object.entries(data.teams||{})){
    let r=levels[0];if(!r||!(r.w+r.l))continue;
    let st=Object.values(r.players||{}).reduce((n,p)=>n+(p.extra?.stl||0),0);
    rows.push({id:+id,year:baseYear+Number(year)-1,pts:r.pf||0,stl:st,w:r.w||0});
  }
  if(deskScope==="Career"){let map=new Map();for(let r of rows){let t=map.get(r.id)||{id:r.id,pts:0,stl:0,w:0,year:0};for(let k of ["pts","stl","w"])t[k]+=r[k];map.set(r.id,t)}rows=[...map.values()]}
  rows=rows.filter(r=>r[k]>0).sort((a,b)=>b[k]-a[k]).slice(0,10);
  return '<section class="card"><h2>Team record book</h2><div class="formgrid"><label>Category<select onchange="deskMetric=this.value;render()">'+Object.keys(keys).map(x=>'<option '+(x===deskMetric?"selected":"")+'>'+x+'</option>').join("")+'</select></label>'+
    '<label>Scope<select onchange="deskScope=this.value;render()">'+["Season","Career"].map(x=>'<option '+(x===deskScope?"selected":"")+'>'+x+'</option>').join("")+'</select></label></div>'+
    (rows.map((r,i)=>'<div class="hub-person"><span>#'+(i+1)+'</span><button class="namebutton" onclick="teamDetail('+r.id+')">'+esc(schools[r.id].name)+'</button><strong>'+r[k]+'</strong><small>'+(r.year?r.year:"Career")+'</small></div>').join("")||'<p class="empty">No recorded team games.</p>')+'</section>';
}
const oldDeskRecord=recordBook;
recordBook=function(){return '<h1>All-Time Record Book</h1>'+deskTeamRecords()+'<details class="card"><summary>Player and coach records</summary>'+oldDeskRecord()+'</details>'};
const deskBody=body;
body=function(){
  switch(page){
    case "All-Star Weekend":return deskStars();
    case "Honors":return deskHonors();
    case "Team polls":return deskTournament();
    case "Championship brackets":return deskPost();
    case "Tournament archives":return deskArchives();
    case "Training":return trainingPlanPage();
    case "Facilities":return facilitiesPage();
    case "Coach actions":return coachActionsPage();
    case "Schedule":case "Schedules and Results":return weeklySchedule();
    case "School trophy room":case "Trophy room":return trophyRoom();
    default:return deskBody();
  }
};
let trophyNav=pages.indexOf("Trophy room");if(trophyNav>=0)pages[trophyNav]="School trophy room";
pages.push("Facilities","Coach actions");
