const decisions=[
["Film review","Adds a shot-selection bonus next week.",250],
["Opponent walkthrough","Adds defensive preparation next week.",250],
["Study hall","Raises every active player's GPA.",300],
["Individual tutoring","Raises the lowest GPA on the roster.",200],
["Recovery day","Reduces each injury by one week.",350],
["Light practice","Reduces player fatigue.",150],
["Shooting contest","Develops three-point ratings.",200],
["Passing session","Develops passing ratings.",200],
["Defensive session","Develops perimeter defense.",250],
["Weight session","Develops strength.",250],
["Conditioning circuit","Develops stamina.",250],
["Leadership meeting","Raises team chemistry.",150],
["Team dinner","Raises chemistry and reduces fatigue.",400],
["Scouting trip","Shows the next opponent's rotation.",300],
["Recruiting calls","Records fresh recruiting interest for seniors.",200],
["College visit day","Schedules visits for uncommitted seniors with offers.",350],
["Captain election","Names the highest-rated eligible senior captain.",100],
["Open gym","Adds an eligible tryout prospect in preseason.",300],
["Fan event","Adds program funding from a community event.",250],
["Tactical rehearsal","Improves the next game’s offensive execution.",250]
];
function ops(){S.operations=S.operations||{};return S.operations[S.school]||(S.operations[S.school]={used:{},log:[],effects:{}})}
function opWeek(){return S.season+":"+S.week}
function runDecision(i){let o=ops(),key=opWeek(),f=programFunds(),d=decisions[i];if(!d||o.used[i]===key||f.cash<d[2])return;if(i===17&&S.phase!=="Tryouts")return;let ps=team().players.filter(p=>!p.removed),active=ps.filter(eligible);f.cash-=d[2];o.used[i]=key;let effectKey=S.season+":"+(S.week+1);o.effects[effectKey]=o.effects[effectKey]||[];o.effects[effectKey].push(i);
if(i===2)for(let p of ps)p.gpa=Math.min(4,Math.round((p.gpa+.05)*100)/100);
if(i===3){let p=ps.slice().sort((a,b)=>a.gpa-b.gpa)[0];if(p)p.gpa=Math.min(4,Math.round((p.gpa+.15)*100)/100)}
if(i===4)for(let p of ps)if(p.injury)p.injury--;
if(i===5||i===12)for(let p of ps)p.fatigue=Math.max(0,(p.fatigue||0)-(i===5?8:4));
if(i>=6&&i<=10){let k=["Three-point","Passing","Perimeter defense","Strength","Stamina"][i-6];for(let p of active){let a=ratings(p);if(a[k]<p.pot&&rand()<.35)a[k]++}}
if(i===11||i===12)f.chemistry=clamp(f.chemistry+(i===11?4:6),0,100);
if(i===13){let opp=schedule(Math.min(18,S.week+1));o.scout={school:opp.id,players:localPlayers(opp.id).slice().sort((a,b)=>b.ovr-a.ovr).slice(0,5).map(p=>({name:p.name,pos:p.pos,ovr:p.ovr}))}}
if(i===14||i===15){for(let p of ps.filter(p=>p.grade===12&&!p.commitment)){let offers=offerDetails(p,schools[S.school]).filter(x=>x.status==="Offer");if(i===14)p.recruitingCalls=(p.recruitingCalls||0)+1;else if(offers.length){p.visits=p.visits||[];if(!p.visits.includes(offers[0].school))p.visits.push(offers[0].school)}}}
if(i===16){let p=active.filter(p=>p.grade===12).sort((a,b)=>b.ovr-a.ovr)[0]||active.slice().sort((a,b)=>b.ovr-a.ovr)[0];o.captain=p?.id||null}
if(i===17){let p=makePlayer(S.school,2,100+S.season*100+S.week);p.gpa=Math.max(requiredGpa(S.school),p.gpa);team().candidates.push(p)}
if(i===18)f.cash+=850;
o.log.unshift({week:S.week,season:S.season,name:d[0]});o.log=o.log.slice(0,150);log(d[0]+" completed.");save();render()}
function decisionCenter(){let o=ops(),f=programFunds(),used=decisions.filter((_,i)=>o.used[i]===opWeek()).length,cap=team().players.find(p=>p.id===o.captain);return '<h1>Weekly coaching decisions</h1><div class="grid">'+stat("Program funds","$"+f.cash.toLocaleString(),"Available")+stat("Actions taken",used+"/20","This week")+stat("Captain",cap?.name||"Unassigned","Team leader")+'</div><section class="card"><h2>Coaching actions</h2><p class="muted">Each action can be used once per week. Costs come from program funds.</p><div class="grid">'+decisions.map(([name,desc,cost],i)=>'<div class="card"><h3>'+name+'</h3><p class="muted">'+desc+'</p><button '+(o.used[i]===opWeek()||f.cash<cost||i===17&&S.phase!=="Tryouts"?"disabled":"")+' onclick="runDecision('+i+')">'+(o.used[i]===opWeek()?"Completed":"Run · $"+cost)+'</button></div>').join("")+'</div></section>'+(o.scout?'<section class="card"><h2>Scouting report</h2><button onclick="teamDetail('+o.scout.school+')">'+esc(schools[o.scout.school].name)+'</button>'+o.scout.players.map(p=>'<div class="log">'+esc(p.name)+' · '+p.pos+' · '+p.ovr+'</div>').join("")+'</section>':"")+'<section class="card"><h2>Activity log</h2>'+o.log.map(x=>'<div class="log">'+(baseYear+x.season-1)+' · Week '+x.week+' · '+esc(x.name)+'</div>').join("")+'</section>'}
const opsBody=body;
body=function(){return page==="Weekly decisions"?decisionCenter():opsBody()};
pages.push("Weekly decisions");
render();
const matchBase=makeMatch;
makeMatch=function(l,opp){let m=matchBase(l,opp);m.gameWeek=S.week;return m};
const liveStartBase=startLive;
startLive=function(){liveStartBase();if(live)live.gameWeek=S.week+1};
const callsOffer=offerDetails;
offerDetails=function(p,s){return callsOffer(p,s).map(o=>({...o,interest:Math.min(99,o.interest+(p.recruitingCalls||0)*2)}))};
