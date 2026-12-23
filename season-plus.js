function setSchoolConferences() {
  for(let st of states) {
    const privateSchools=schools.filter(s=>s.state===st&&s.type!=="Public").sort((a,b)=>b.size-a.size||a.id-b.id);
    privateSchools.forEach((s,i)=>{s.conf=st+" Private Conference "+(Math.floor(i/8)+1)});
  }
  S.schoolRulesVersion=2;
}
if(S.schoolRulesVersion===2||(S.phase==="Tryouts"&&S.week===0))setSchoolConferences();
const nextSchoolSeason=newSeason;
newSeason=function(){let y=S.season;let out=nextSchoolSeason();if(S.season!==y){setSchoolConferences();protectJerseys();save();render()}return out};
function protectJerseys() {
  for(let p of team().players) {
    let taken=hubRetired(S.school).map(x=>x.number);
    if(!taken.includes(hubJersey(p)))continue;
    const used=new Set([...taken,...team().players.filter(x=>x!==p&&x.team===p.team).map(hubJersey)]);
    for(let n=0;n<100;n++)if(!used.has(n)){p.number=n;break}
  }
}
function regionGroups(st,div) {
  let a=schools.filter(s=>s.state===st&&s.division===div).sort((x,y)=>schoolLongitude(x.id)-schoolLongitude(y.id)||x.id-y.id);
  let n=a.length>=16?4:a.length>=6?2:1;
  return Array.from({length:n},(_,i)=>a.filter((_,j)=>Math.floor(j*n/a.length)===i));
}
function regionalField(group,forced=null) {
  const rank=new Map(teamRankingsCached.length?teamRankingsCached.map((x,i)=>[x.s.id,i]):[]);
  let a=group.slice().sort((x,y)=>(rank.get(x.id)??-x.strength)-(rank.get(y.id)??-y.strength)).map(x=>x.id);
  if(forced!==null)a=[forced,...a.filter(id=>id!==forced)];
  return a.slice(0,16);
}
function regionSeed(st,div,i) {return S.season*971+states.indexOf(st)*79+parseInt(div)*23+i*113}
function finishRegional(rounds,l,seed) {
  if(!rounds.length)return rounds;
  while(true) {
    let last=rounds.at(-1);
    if(last.some(g=>g.win===undefined))runRound(last,l,"Regional playoffs");
    let w=last.map(g=>g.win).filter(x=>x!==undefined&&x!==null);
    if(w.length<=1)break;
    rounds.push(makeRound(w));
  }
  return rounds;
}
beginBrackets=function(){
  let s=schools[S.school];teamRankingsCached=teamRankings();S.leagueBrackets={};
  for(let l=0;l<(s.fresh?3:2);l++){
    let others=standings(s.conf,l).filter(x=>x.s.id!==S.school).slice(0,15).map(x=>x.s.id);
    S.leagueBrackets[l]={conf:[makeRound([S.school,...others])],regional:[],state:[],stage:"conf"};
    if(!S.brackets.some(b=>b.l===l))S.brackets.push({l,round:0,done:false});
  }
};
playoff=function(){
  if(!S.leagueBrackets)beginBrackets();S.week++;
  for(let b of S.brackets){
    if(b.done)continue;
    let d=S.leagueBrackets[b.l],stage=d.stage||(d.state.length?"state":"conf"),rounds=d[stage];
    if(!rounds?.length){b.done=true;continue}
    let label=stage==="conf"?"Conference playoffs":stage==="regional"?"Regional playoffs":"State playoffs";
    let winners=runRound(rounds.at(-1),b.l,label);
    if(!winners.includes(S.school)){b.done=true;continue}
    b.round++;
    if(winners.length>1){rounds.push(makeRound(winners));continue}
    const s=schools[S.school];
    if(stage==="conf"){
      S.awards.unshift({season:S.season,name:s.name,award:levels[b.l]+" Conference Champion"});
      if(b.l!==0){b.done=true;continue}
      let groups=regionGroups(s.state,s.division),ri=groups.findIndex(g=>g.some(x=>x.id===s.id));
      if(ri<0){b.done=true;continue}
      d.regionIndex=ri;d.regional=[makeRound(regionalField(groups[ri],s.id))];d.stage="regional";
    } else if(stage==="regional"){
      S.awards.unshift({season:S.season,name:s.name,award:"Regional Champion"});
      let groups=regionGroups(s.state,s.division),ids=[s.id];
      groups.forEach((g,i)=>{if(i===d.regionIndex)return;let field=regionalField(g);if(!field.length)return;
        let r=simulateBracket(field,0,regionSeed(s.state,s.division,i));ids.push(r.length?r.at(-1)[0].win:field[0]);});
      d.state=[makeRound(ids)];d.stage="state";
    } else {
      b.done=true;S.awards.unshift({season:S.season,name:s.name,award:"Varsity State Champion"});
    }
  }
  if(S.brackets.every(b=>b.done)){
    S.phase="Season complete";let top=roster(0).slice().sort((a,b)=>b.stats.pts-a.stats.pts)[0];
    if(top)S.awards.unshift({season:S.season,name:top.name,award:"Team MVP"});
    S.history.unshift({season:S.season,school:schools[S.school].name,records:JSON.parse(JSON.stringify(team().records)),rounds:S.brackets.map(b=>b.round)});
  }
  commit();
};
// Archive the regional qualifiers and the state finals for every classification.
leagueChampionships=function(){
  if(S.leaguePostseason?.[S.season])return;
  S.leaguePostseason=S.leaguePostseason||{};
  let data={conferences:{},regions:{},states:{}};
  for(let c of new Set(schools.filter(s=>states.includes(s.state)).map(s=>s.conf))){
    let rounds=finishConference(c);if(!rounds.length)continue;
    let champ=rounds.at(-1)[0].win;if(champ===undefined)continue;
    data.conferences[c]={rounds,champ};trophy("School","Varsity Conference Champion Trophy",champ);trophy("Coach","Conference Championship Coach Trophy",champ);
  }
  const me=schools[S.school],own=S.leagueBrackets?.[0];
  for(let st of states)for(let div of new Set(schools.filter(s=>s.state===st).map(s=>s.division))){
    let groups=regionGroups(st,div),qual=[];
    groups.forEach((g,i)=>{
      let isOwn=st===me.state&&div===me.division&&own?.regionIndex===i&&own.regional?.length;
      let field=regionalField(g),rounds=isOwn?finishRegional(JSON.parse(JSON.stringify(own.regional)),0,0):simulateBracket(field,0,regionSeed(st,div,i));
      let champ=rounds.length?rounds.at(-1)[0].win:field[0];
      if(champ===undefined)return;
      data.regions[st+" · "+div+" · Region "+(i+1)]={rounds,champ};qual.push(champ);
    });
    if(!qual.length)continue;
    let isOwn=st===me.state&&div===me.division&&own?.state?.length;
    let rounds=isOwn?finishRegional(JSON.parse(JSON.stringify(own.state)),0,0):simulateBracket(qual,0,regionSeed(st,div,8));
    let champ=rounds.length?rounds.at(-1)[0].win:qual[0];
    data.states[st+" · "+div]={rounds,champ};
    trophy("School","State Champion Trophy · "+div,champ);trophy("Coach","State Championship Coach Trophy · "+div,champ);
    if(!S.awards.some(a=>a.season===S.season&&a.name===schools[champ].name&&a.award==="Varsity State Champion"))
      S.awards.push({season:S.season,name:schools[champ].name,award:"Varsity State Champion"});
  }
  S.leaguePostseason[S.season]=data;save();
};
extraHonors=function(){
  if(S.phase!=="Season complete"||S.honorSeason===S.season)return;
  S.honorSeason=S.season;let confs=new Map(),st=new Map(),all=allStarCandidates();
  for(let p of all){let c=schools[p.school].conf;if(!confs.has(c))confs.set(c,[]);confs.get(c).push(p);if(!st.has(p.state))st.set(p.state,[]);st.get(p.state).push(p)}
  const add=(title,p)=>{trophy("Player",title,p.school,p.id);S.awards.push({season:S.season,name:p.name,award:title})};
  for(let a of confs.values())for(let p of a.slice(0,5))add("All-Conference",p);
  for(let a of st.values())for(let p of a.slice(0,5))add("All-State",p);
  for(let p of all.slice(0,5))add("All-American",p);
  save();
};
const oldAllStarGames=runAllStars;
function bestAllStarCoaches(state=null) {
  let ledger=S.cpu?.[S.season]?.teams||{};
  return schools.filter(s=>(state===null||s.state===state)&&(ledger[s.id]?.[0]?.w||0)+(ledger[s.id]?.[0]?.l||0)>=8)
    .map(s=>{let r=ledger[s.id][0],gp=r.w+r.l,c=s.coach;
      return {id:s.id,score:100*r.w/gp+(c.offense+c.defense+c.development)/6+Math.min(10,gp/2)}})
    .sort((a,b)=>b.score-a.score||a.id-b.id).map(x=>x.id);
}
function worldStarCandidates(){
  let all=allStarCandidates(),ledger=S.cpu?.[S.season]?.teams||{};
  for(let s of schools.filter(s=>!states.includes(s.state)))for(let p of localPlayers(s.id,0)){
    let t=ledger[s.id]?.[0]?.players?.[p.id];if(!t?.gp||p.gpa<requiredGpa(s.id))continue;
    let e=t.extra||{},score=(t.pts+(e.reb||0)*1.15+(e.ast||0)*1.5+(e.stl||0)*2+(e.blk||0)*1.7)/t.gp;
    all.push({id:p.id,name:p.name,school:s.id,state:s.state,coach:s.coach.name,gp:t.gp,pts:t.pts,reb:e.reb||0,ast:e.ast||0,stl:e.stl||0,blk:e.blk||0,score});
  }
  return all.sort((a,b)=>b.score-a.score||b.pts-a.pts);
}
runAllStars=function(){
  let had=!!S.allStars?.[S.season];oldAllStarGames();
  let a=S.allStars?.[S.season];if(had||!a)return;
  S.stateAllStars=S.stateAllStars||{};S.stateAllStars[S.season]=stateEastWest();
  S.trophies=(S.trophies||[]).filter(t=>t.season!==S.season||!(t.kind==="Coach"&&/National All-Star Coach Recognition|State All-Star Coach/.test(t.title)));
  let best=bestAllStarCoaches();a.coaches=best.slice(0,2);
  for(let id of a.coaches)trophy("Coach","National All-Star Coach Recognition",id);
  for(let [st,g] of Object.entries(S.stateAllStars[S.season])){
    g.coaches=bestAllStarCoaches(st).slice(0,2);
    for(let id of g.coaches)trophy("Coach","State All-Star Coach · "+st,id);
  }
  let world=worldStarCandidates().slice(0,24);
  if(world.length>=2){
    a.world=allStarGame([world.filter((_,i)=>i%2===0),world.filter((_,i)=>i%2===1)],S.seed+619);
    a.worldCoaches=best.slice(2,4);
    for(let id of a.worldCoaches)if(id!==undefined)trophy("Coach","World All-Star Coach",id);
    for(let p of world){S.allStarSelections.push({...p,season:S.season,selection:"World All-Star"});trophy("Player","World All-Star Medal",p.school,p.id)}
    let m=world.find(p=>p.id===a.world.mvp);if(m){trophy("Player","World All-Star MVP Trophy",m.school,m.id);a.awards.push({award:"World All-Star MVP",player:m.id,school:m.school,name:m.name})}
  }
  save();render();
};
awardSeason=function(){
  let a=S.allStars?.[S.season];if(!a||S.phase!=="Season complete")return;
  for(let sel of (S.allStarSelections||[]).filter(x=>x.season===S.season)){
    let medal=sel.selection==="National All-Star"?"National All-Star Medal":sel.selection==="World All-Star"?"World All-Star Medal":"State All-Star Medal";
    trophy("Player",medal,sel.school,sel.id);
  }
  for(let p of a.awards)trophy("Player",p.award+" Trophy",p.school,p.player);
  save();
};
function autoRetireSchoolStars() {
  const ledger=S.cpu?.[S.season]?.teams||{};
  for(let s of schools){
    let ps=localPlayers(s.id,0),lines=ledger[s.id]?.[0]?.players||{};
    let seniors=ps.filter(p=>p.grade===12).map(p=>({...p,stats:s.id===S.school?p.stats:lines[p.id]}))
      .filter(p=>p.stats?.gp>=8).sort((a,b)=>b.stats.pts-a.stats.pts);
    if(seniors[0]&&seniors[0].stats.pts/seniors[0].stats.gp>=12)hubRetire(s.id,seniors[0],seasonYear()+1);
  }
}
const endSeasonPlus=advance;
advance=function(){let phase=S.phase,y=S.season;endSeasonPlus();if(phase!=="Season complete"&&S.phase==="Season complete"&&S.season===y){autoRetireSchoolStars();save();render()}};
function makeInvite(kind){
  if(S.phase!=="Season complete")return;
  let key=kind==="National"?"national":"world";if(S[key]?.season===S.season)return;
  let ids=teamRankings().filter(x=>key==="world"||states.includes(x.s.state)).slice(0,key==="world"?10:50).map(x=>x.s.id);
  if(ids.length<2)return;
  let rounds=invitationBracket(ids,S.seed+S.season+(key==="world"?71:0)),champ=rounds.at(-1)[0].win;
  S[key]={season:S.season,rounds,champ};S.awards.unshift({season:S.season,name:schools[champ].name,award:kind+" Champion"});
  trophy("School",kind+" Championship Trophy",champ);trophy("Coach",kind+" Championship Coach Trophy",champ);
  championshipRings(champ,kind+" Championship Ring");
  S.invitations=S.invitations||{};let a=S.invitations[S.season]||(S.invitations[S.season]={});a[key]=S[key];
  worldStory(schools[champ].name+" wins the "+kind+" championship","Championship",champ);
  save();render();
}
nationalTournament=function(){makeInvite("National")};
worldTournament=function(){makeInvite("World")};
