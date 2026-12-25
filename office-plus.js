const collegeDirectory=[
  ["Duke University","D1","Durham, NC","https://goduke.com/"],
  ["Appalachian State University","D1","Boone, NC","https://appstatesports.com/"],
  ["University of North Carolina","D1","Chapel Hill, NC",""],
  ["University of Kansas","D1","Lawrence, KS",""],["University of Kentucky","D1","Lexington, KY",""],
  ["Michigan State University","D1","East Lansing, MI",""],["University of Arizona","D1","Tucson, AZ",""],
  ["Missouri Southern State University","D2","Joplin, MO","https://www.ncaa.com/schools/mo-southern-st"],
  ["Northwest Missouri State University","D2","Maryville, MO",""],["West Liberty University","D2","West Liberty, WV",""],
  ["University of Alabama in Huntsville","D2","Huntsville, AL",""],
  ["Williams College","D3","Williamstown, MA","https://athletics.williams.edu/"],
  ["Amherst College","D3","Amherst, MA",""],["University of Rochester","D3","Rochester, NY",""],
  ["Moberly Area Community College","JUCO","Moberly, MO","https://www.njcaa.org/"],
  ["John A. Logan College","JUCO","Carterville, IL",""],["South Plains College","JUCO","Levelland, TX",""]
];
offerDetails=function(p,s){
  if(p.ovr<65)return [];
  let seed=(Number(p.id?.split("-")[2])||0)*83+s.id*97+S.season*17,r=rng(seed);
  let tier=p.ovr>=88?0:p.ovr>=79?1:p.ovr>=71?2:3;
  let pool=collegeDirectory.map(([school,division,location,url])=>({school,division,location,url}))
    .filter(o=>["D1","D2","D3","JUCO"].indexOf(o.division)>=tier);
  let preferred=collegeDirectory.map(([school,division,location,url])=>({school,division,location,url}))
    .filter(o=>o.division===["D1","D2","D3","JUCO"][tier]);
  let shuffled=[...preferred,...pool.filter(o=>!preferred.some(x=>x.school===o.school))];
  let stars=starsFor(p),n=stars>=5?clamp(7+Math.floor((p.ovr-90)/2)+Math.floor(r()*3),7,14):stars===4?clamp(3+Math.floor((p.ovr-84)/3),3,6):stars===3?clamp(1+Math.floor((p.ovr-76)/5),1,3):stars===2?(p.ovr>=70?1:0):(p.ovr>=65&&r()<.2?1:0);
  return shuffled.slice(0,n).map((o,i)=>{
    let interest=clamp(Math.round(p.ovr-22+r()*22-i*.6+(s.id===S.school&&hasUpgrade(12)?5:0)+(p.recruitingCalls||0)*2+(program(s).prestige-70)*.12+(program(s).rating-70)*.08),0,99);
    return {...o,interest,status:i<Math.ceil(n*.6)?"Offer":"Interested",
      role:p.ovr>=90&&i<2?"Starter opportunity":p.ovr>=80?"Rotation opportunity":"Development role",
      aid:o.division==="D3"?"Academic / need-based aid only":o.division==="JUCO"?"JUCO aid review":"Athletic aid review",
      fit:Math.round(clamp(55+r()*40,0,99)),stars:starsFor(p)};
  });
};
offerCard=function(o){
  return '<div class="offer-card"><div class="row between"><strong>'+esc(o.school)+'</strong><span class="tag">'+esc(o.division)+'</span></div>'+
    '<small>'+esc(o.location||"")+' · '+esc(o.status)+'</small><div class="hub-metrics"><div><small>Interest</small><strong>'+o.interest+'%</strong></div><div><small>Fit</small><strong>'+(o.fit??"—")+'</strong></div></div>'+
    '<p>'+esc(o.role||"Role under review")+' · '+esc(o.aid||"Aid under review")+'</p>'+
    (o.url?'<a href="'+esc(o.url)+'" target="_blank" rel="noopener">Athletics website ↗</a>':"")+'</div>';
};
const priorStaffData=staffData;
staffRoles.push("Head assistant coach","JV assistant coach","Freshman assistant coach","Video coordinator");
staffData=function(){
  let existing=S.staff?.[S.school],t=priorStaffData();
  if(!existing&&t.budget===160000){let s=schools[S.school];t.budget=Math.round((95000+s.size*28+(s.type==="Public"?0:35000))/1000)*1000}
  return t;
};
const priorFunds=programFunds;
programFunds=function(){
  let existing=S.programFunds?.[S.school],f=priorFunds();
  if(!existing){let s=schools[S.school];f.cash=Math.round((9000+s.size*5+(s.type==="Public"?0:4000))/100)*100}
  return f;
};
let trainingTeam=0, scheduleWeek=1, teamRecordMetric="Points", recordScope="Season";
function trainingPlanPage(){
  let plans=S.trainingPlan||{},p=plans[trainingTeam]||{focus:"Three-point",intensity:2,days:3};
  return '<h1>Training center</h1><p class="muted">Set a weekly plan for each team. Practices run when you advance the week.</p>'+
    '<div class="hub-tabs">'+levels.slice(0,schools[S.school].fresh?3:2).map((l,i)=>'<button class="'+(trainingTeam===i?"primary":"")+'" onclick="trainingTeam='+i+';render()">'+l+'</button>').join("")+'</div>'+
    '<section class="card"><h2>Weekly practice plan</h2><form class="formgrid" onsubmit="saveTrainingPlan(event)"><label>Focus<select name="focus">'+drills.map(d=>'<option '+(d===p.focus?"selected":"")+'>'+esc(d)+'</option>').join("")+'</select></label>'+
    '<label>Intensity<select name="intensity">'+[1,2,3].map((n,i)=>'<option value="'+n+'" '+(n===p.intensity?"selected":"")+'>'+["Light","Normal","Intense"][i]+'</option>').join("")+'</select></label>'+
    '<label>Practice days<select name="days">'+[1,2,3,4,5].map(n=>'<option '+(n===p.days?"selected":"")+'>'+n+'</option>').join("")+'</select></label><button class="primary">Save plan</button></form></section>'+
    '<section class="card"><h2>Player development</h2>'+roster(trainingTeam).map(x=>'<div class="hub-person"><button class="namebutton" onclick="showPlayer('+S.school+',\''+x.id+'\')">'+esc(x.name)+'</button><span>'+x.ovr+' OVR</span><small>Fatigue '+(x.fatigue||0)+'%</small></div>').join("")+'</section>'+
    '<section class="card"><h2>Practice reports</h2>'+events(S.planReports||[])+'</section>';
}
function saveTrainingPlan(e){
  e.preventDefault();let d=new FormData(e.target);S.trainingPlan=S.trainingPlan||{};
  S.trainingPlan[trainingTeam]={focus:d.get("focus"),intensity:+d.get("intensity"),days:+d.get("days")};save();render();
}
const practiceWeek=advance;
advance=function(){
  let week=S.week,y=S.season,phase=S.phase;practiceWeek();
  if(S.season!==y||S.week<=week||phase!=="Regular season")return;
  let report=[];
  for(let [l,p] of Object.entries(S.trainingPlan||{})){
    let gains=0;for(let x of roster(+l).filter(eligible)){
      let a=ratings(x),r=rng(S.seed+Number(x.id.split("-")[2])*43+S.week*71);
      for(let k of drillTargets(p.focus))if(a[k]<x.pot&&r()<p.days*p.intensity*.045+staffBonus(2)*.03){a[k]++;gains++}
      x.fatigue=clamp((x.fatigue||0)+p.days*p.intensity-6,0,100);
      if(x.fatigue>70&&r()<.04&&!x.injury)x.injury=1;
    }
    report.push({week:S.week,msg:levels[+l]+" · "+p.focus+" · "+gains+" attribute gains"});
  }
  S.planReports=[...report,...(S.planReports||[])].slice(0,60);
  let f=programFunds(),s=schools[S.school];f.cash+=Math.round((s.size/8+(s.type==="Public"?0:100))/10)*10;
  save();render();
};
function facilitiesPage(){
  let f=programFunds(),s=schools[S.school];
  return '<h1>Facilities</h1><section class="hub-banner" style="--school-color:'+esc(s.colors?.[0]||"#245ea8")+'">'+logo(s.id,56)+'<div><small>Program facilities</small><h2>'+esc(s.name)+' Gym</h2><span>Facility rating '+s.facilities+'</span></div></section>'+
    '<section class="card"><h2>Facility budget</h2><div class="stat">$'+f.cash.toLocaleString()+'</div><p class="muted">Program funds available for upgrades.</p></section>'+
    '<div class="grid">'+upgrades.map(([name,desc,cost],i)=>'<section class="card"><h3>'+esc(name)+'</h3><p>'+esc(desc)+'</p><button '+(f.owned.includes(i)||f.cash<cost?"disabled":"")+' onclick="buyUpgrade('+i+')">'+(f.owned.includes(i)?"Installed":"Upgrade · $"+cost.toLocaleString())+'</button></section>').join("")+'</div>';
}
function coachAction(kind){
  S.coachActions=S.coachActions||{};let key=S.season+"-"+S.week+"-"+kind,f=programFunds(),cost=kind==="Rehab clinic"?300:150;
  if(S.coachActions[key]||f.cash<cost||S.phase!=="Regular season")return;
  f.cash-=cost;S.coachActions[key]=true;
  if(kind==="Rehab clinic")for(let p of team().players)p.injury=Math.max(0,p.injury-1);
  if(kind==="Team meeting")f.chemistry=clamp(f.chemistry+4,0,100);
  if(kind==="Academic study hall")for(let p of team().players)p.gpa=Math.min(4,Math.round((p.gpa+.03)*100)/100);
  if(kind==="Film session")for(let p of roster(0))p.fatigue=Math.max(0,(p.fatigue||0)-3);
  log(kind+" completed.");save();render();
}
function coachActionsPage(){
  return '<h1>Coach actions</h1><p class="muted">Each action can be used once per week during the regular season.</p><section class="card">'+
    [["Team meeting","Raise team chemistry by 4."],["Rehab clinic","Reduce current injuries by one week."],["Academic study hall","Raise player GPA by 0.03."],["Film session","Reduce varsity fatigue."]].map(([k,d])=>{
      let used=S.coachActions?.[S.season+"-"+S.week+"-"+k],cost=k==="Rehab clinic"?300:150;
      return '<div class="hub-person"><div><strong>'+k+'</strong><small>'+d+'</small></div><button '+(used||S.phase!=="Regular season"||programFunds().cash<cost?"disabled":"")+' onclick="coachAction(\''+k+'\')">'+(used?"Done":"$"+cost)+'</button></div>';
    }).join("")+'</section>';
}
function weeklySchedule(){
  let w=clamp(scheduleWeek,1,18),opp=schedule(w),results=S.results.filter(g=>g.season===S.season&&g.week===w);
  let year=baseYear+S.season-1,first=new Date(Date.UTC(year,10,1));
  let date=new Date(Date.UTC(year,10,1+(5-first.getUTCDay()+7)%7+(w-1)*7));
  return '<h1>Schedule & results</h1><div class="hub-tabs"><button '+(w===1?"disabled":"")+' onclick="scheduleWeek--;render()">←</button><strong>Week '+w+'</strong><button '+(w===18?"disabled":"")+' onclick="scheduleWeek++;render()">→</button></div>'+
    '<section class="card"><div class="eyebrow">'+date.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric",timeZone:"UTC"})+' · '+(isNonConf(w)?"Nonconference":"Conference")+'</div>'+
    '<div class="row">'+logo(opp.id,48)+'<button class="namebutton" onclick="teamDetail('+opp.id+')">'+esc(opp.name+' '+opp.mascot)+'</button></div>'+
    '<p>'+esc(opp.conf)+' · '+(locationFor(w)?"Home":"Away")+'</p>'+
    results.map(g=>'<div class="hub-person"><strong>'+levels[g.l]+'</strong><span>'+g.a+'–'+g.b+'</span>'+(g.box?'<button onclick="fullBox('+S.results.indexOf(g)+')">Box score</button>':"")+'</div>').join("")+
    (!results.length?'<p class="muted">Scheduled</p>':"")+
    (w>S.week&&isNonConf(w)?'<button onclick="scheduleEditor('+w+')">Edit matchup</button>':"")+'</section>'+
    '<section class="card"><h2>Season calendar</h2><div class="week-grid">'+Array.from({length:18},(_,i)=>'<button class="'+(w===i+1?"primary":"")+'" onclick="scheduleWeek='+(i+1)+';render()">W'+(i+1)+'</button>').join("")+'</div></section>'+
    '<button class="primary" onclick="advance();scheduleWeek=clamp(S.week+1,1,18);render()">Advance week</button>';
}
