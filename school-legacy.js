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
  let n=rounds[0].length,unit=84,height=Math.max(100,n*unit);
  let width=rounds.length*190,lines="",boxes="";
  rounds.forEach((games,r)=>{
    let step=height/Math.max(1,games.length);
    games.forEach((g,i)=>{
      let y=step*(i+.5),x=r*190;
      if(r<rounds.length-1){
        let next=height/rounds[r+1].length*(Math.floor(i/2)+.5);
        lines+='<path d="M'+(x+168)+' '+y+' H'+(x+178)+' V'+next+' H'+(x+190)+'"/>';
      }
      let team=(id,score,seed)=>id==null?'<div>Bye / TBD</div>':
        '<div><button onclick="teamDetail('+id+')">'+(seed?'#'+seed+' ':'')+esc(schools[id]?.name||"Team")+'</button><b>'+(score??"")+'</b></div>';
      boxes+='<div class="legacy-match" style="left:'+x+'px;top:'+(y-30)+'px">'+team(g.a,g.x,g.seedA||(!r?i*2+1:null))+team(g.b,g.y,g.seedB||(!r?i*2+2:null))+'</div>';
    });
  });
  return '<section class="card"><h2>'+esc(title)+'</h2><div style="overflow:auto"><div style="display:flex;width:'+width+'px">'+rounds.map((g,i)=>'<strong style="width:190px;padding:6px">'+(i===rounds.length-1?"Final":i===rounds.length-2?"Semifinals":i===rounds.length-3?"Quarterfinals":"Round "+(i+1))+'</strong>').join("")+'</div>'+
    '<div style="position:relative;width:'+width+'px;height:'+height+'px"><svg width="'+width+'" height="'+height+'" style="position:absolute;inset:0;pointer-events:none" fill="none" stroke="#8795a6">'+lines+'</svg>'+boxes+'</div></div></section>';
}
let legacyYear=0,legacyKey="";
function legacyBrackets(){
  let years=Object.keys(S.leaguePostseason||{}).map(Number).sort((a,b)=>b-a);
  if(!years.includes(legacyYear))legacyYear=years[0]||0;
  let d=S.leaguePostseason?.[legacyYear],keys=Object.keys(d?.states||{}).sort();
  if(!keys.includes(legacyKey))legacyKey=keys[0]||"";
  if(!d)return '<h1>Regional and state brackets</h1><p>Complete a season to archive brackets.</p>';
  let [state,div]=legacyKey.split(" · "),regions=Object.entries(d.regions||{}).filter(([k])=>k.startsWith(state+" · "+div+" · "));
  return '<h1>Regional and state brackets</h1><div class="formgrid"><label>Season<select onchange="legacyYear=+this.value;render()">'+years.map(y=>'<option value="'+y+'" '+(y===legacyYear?"selected":"")+'>'+(baseYear+y-1)+'</option>').join("")+'</select></label>'+
    '<label>State and classification<select onchange="legacyKey=this.value;render()">'+keys.map(k=>'<option '+(k===legacyKey?"selected":"")+'>'+esc(k)+'</option>').join("")+'</select></label></div>'+
    regions.map(([k,v])=>legacyBracket(v.rounds,k)).join("")+legacyBracket(d.states[legacyKey].rounds,legacyKey+" State championship");
}
function legacyCommitments(id){
  let list=new Map();
  for(let p of [...Object.values(S.graduateProfiles||{}),...(S.teams[id]?.players||[])])
    if((p.schoolAtGraduation??p.school)===id&&p.commitment)list.set(p.id,p);
  let rows=[...list.values()].map(p=>({p,division:Object.keys(extraColleges).find(k=>extraColleges[k].includes(p.commitment))||"Unknown"}));
  return '<section class="card"><h3>College commitments</h3><p>'+rows.length+' total · '+["D1","D2","D3","JUCO"].map(d=>d+" "+rows.filter(x=>x.division===d).length).join(" · ")+'</p>'+
    rows.map(({p,division})=>'<div class="log"><button onclick="showPlayer('+id+',\''+p.id+'\')">'+esc(p.name)+'</button> · '+p.pos+' · '+esc(p.commitment)+' · '+division+'</div>').join("")+'</section>';
}
const legacyHub=hubOpen;
hubOpen=function(id,tab){
  if(tab==="Commitments"){openModal(livingHubHeader(id,"History")+legacyCommitments(id));return}
  legacyHub(id,tab);
  let d=document.getElementById("modal");
  if(tab==="History"||tab==="Overview")d.insertAdjacentHTML("beforeend",'<button onclick="hubOpen('+id+',\'Commitments\')">College commitment history</button>'+legacyCommitments(id));
};
const legacyBody=body;
body=function(){
  if(page==="Regional and state brackets")return legacyBrackets();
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
render();
