let unityGameTimer=null;
window.FridayHardwoodUnity.getSnapshot=function(){
  let m=live,home=schools[S.school],opp=m?schools[m.opp]:schedule(Math.min(18,S.week+1));
  if(!opp)opp=schools.find(s=>s.id!==home.id);
  let l=m?m.l:level;
  function teamSnapshot(s,side){
    let ps;
    if(m){
      let lines=side?m.away:m.on.map(i=>m.home[i]).filter(Boolean);
      ps=lines.slice(0,5).map((p,i)=>({name:p.name,number:Number(p.id?.split("-")[2])%55+1||i+1,
        position:p.pos,rating:p.ovr,height:72}));
    }else{
      let ps0=s.id===S.school?roster(l).filter(eligible):localPlayers(s.id,l).filter(p=>p.gpa>=requiredGpa(s.id)&&!p.removed);
      ps=ps0.slice().sort((a,b)=>b.ovr-a.ovr).slice(0,5).map((p,i)=>({name:p.name,
        number:p.number??(Number(p.id?.split("-")[2])%55+1||i+1),position:p.pos,rating:p.ovr,height:p.height}));
    }
    return {name:s.name+" "+s.mascot,primary:s.colors?.[0]||"#000000",secondary:s.colors?.[1]||"#ffffff",players:ps};
  }
  let result=S.results.find(r=>r.season===S.season&&r.l===l&&r.opp===opp.id);
  return {version:1,season:(baseYear+S.season-1)+"–"+(baseYear+S.season),week:S.week,
    poss:m?.poss||0,quarter:m?Math.min(4,Math.floor(m.poss/40)+1):1,period:m?gamePeriod(m).label:"Q1",
    level:levels[l],offense:({"4-out-1-in":"4-out 1-in","3-out-2-in":"3-out 2-in","Pick-and-roll":"4-out 1-in"})[m?.offense]||"5-out",
    defense:["2-3 zone","3-2 zone","1-3-1 zone"].includes(m?.defense)?m.defense:"Man",
    home:teamSnapshot(home,0),away:teamSnapshot(opp,1),
    homeScore:m?m.score[0]:result?.a||0,awayScore:m?m.score[1]:result?.b||0};
};
unityCourtPage=function(){
  return '<h1>Unity game court</h1><p class="muted">Play the scheduled game with the 3D court connected to your career.</p>'+
    '<section class="card"><div class="eyebrow">'+esc(S.phase)+'</div><h2 id="unityScore">'+
    (live?live.score.join(" – "):"Court preview")+'</h2>'+
    (!live?'<label>Team<select onchange="liveTeam=+this.value">'+levels.slice(0,schools[S.school].fresh?3:2).map((x,i)=>'<option value="'+i+'" '+(i===liveTeam?"selected":"")+'>'+x+'</option>').join("")+'</select></label>'+
      '<button class="primary" '+(S.phase!=="Regular season"||S.week>=18?"disabled":"")+' onclick="startUnityMatch()">Start game</button>':
      '<div class="formgrid"><label>Offense<select onchange="live.offense=this.value">'+offensive.map(x=>'<option '+(x===live.offense?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select></label>'+
      '<label>Defense<select onchange="live.defense=this.value">'+defensive.map(x=>'<option '+(x===live.defense?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select></label></div>'+
      '<div class="row"><button onclick="unityStep(1)">Next possession</button><button id="unityAuto" onclick="unityAuto()">Auto play</button>'+
      '<button id="unityFinish" '+(!live.done?"disabled":"")+' onclick="stopUnityAuto();commitLive()">Save final result</button></div>')+
    '<p id="unityStatus" class="muted">Open the 3D court to view the matchup.</p>'+
    '<button onclick="openUnityCourt()">Open 3D court</button> <button onclick="exportUnitySnapshot()">Export court data</button><div id="unityFrame"></div></section>';
};
function startUnityMatch(){startLive();if(live)openUnityCourt()}
function stopUnityAuto(){if(unityGameTimer)clearInterval(unityGameTimer);unityGameTimer=null}
function unityStep(n){
  if(!live)return;
  for(let i=0;i<n&&!live.done;i++)possession(live);
  let score=document.getElementById("unityScore"),finish=document.getElementById("unityFinish");
  if(score)score.textContent=live.score.join(" – ")+(live.done?" · Final":" · "+gamePeriod(live).label);
  if(live.done){stopUnityAuto();if(finish)finish.disabled=false}
}
function unityAuto(){
  if(unityGameTimer){stopUnityAuto();let b=document.getElementById("unityAuto");if(b)b.textContent="Auto play";return}
  if(!live||live.done)return;
  let b=document.getElementById("unityAuto");if(b)b.textContent="Pause simulation";
  unityGameTimer=setInterval(()=>unityStep(4),500);
}
const unityLiveGo=go;
go=function(p){if(p!=="Unity 3D Court")stopUnityAuto();else stopLive();return unityLiveGo(p)};
