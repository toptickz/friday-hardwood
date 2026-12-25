const upgrades=[
["Shooting lab","Improves three-point training.",1800],
["Strength room","Improves strength training.",1800],
["Recovery suite","Reduces injury recovery time.",2200],
["Academic tutoring","Raises GPA for struggling players.",1500],
["Film room","Improves shot decisions.",1700],
["Team workshops","Builds team chemistry each week.",1000],
["Scouting analyst","Reveals opponent ratings and tendencies.",1200],
["Nutrition program","Improves stamina development.",1400],
["Speed track","Improves speed development.",1600],
["Vertical trainer","Improves vertical development.",1600],
["Passing clinic","Improves passing development.",1200],
["Defensive clinic","Improves defensive development.",1400],
["Recruiting travel","Adds recruiting interest.",1800],
["Campus tours","Increases interest after visits.",1200],
["Student section","Raises home attendance income.",1300],
["Ticket office","Raises ticket revenue.",1500],
["Sponsor board","Adds weekly program funding.",2000],
["Analytics desk","Adds detailed rotation efficiency reports.",1400],
["Youth clinic","Adds a tryout candidate each offseason.",1500],
["Leadership council","Improves team chemistry and consistency.",1100]
];
function programFunds(){S.programFunds=S.programFunds||{};return S.programFunds[S.school]||(S.programFunds[S.school]={cash:12000,owned:[],chemistry:50,attendance:0,reports:[]})}
function hasUpgrade(i){return programFunds().owned.includes(i)}
function buyUpgrade(i){let f=programFunds(),u=upgrades[i];if(!u||f.owned.includes(i)||f.cash<u[2])return;f.cash-=u[2];f.owned.push(i);log(u[0]+" added to the program.");save();render()}
function upgradesPage(){let f=programFunds();return '<h1>Program development</h1><div class="grid">'+stat("Available funds","$"+f.cash.toLocaleString(),"Program budget")+stat("Chemistry",f.chemistry+"/100","Team chemistry")+stat("Attendance",f.attendance.toLocaleString(),"Last home game")+stat("Upgrades",f.owned.length+"/20","Installed")+'</div><section class="card"><h2>Program upgrades</h2><div class="grid">'+upgrades.map(([name,desc,cost],i)=>'<div class="card"><div class="eyebrow">Upgrade '+(i+1)+'</div><h3>'+name+'</h3><p class="muted">'+desc+'</p><button class="'+(f.owned.includes(i)?"":"primary")+'" '+(f.owned.includes(i)||f.cash<cost?"disabled":"")+' onclick="buyUpgrade('+i+')">'+(f.owned.includes(i)?"Installed":"Buy · $"+cost.toLocaleString())+'</button></div>').join("")+'</div></section><section class="card"><h2>Weekly program reports</h2>'+f.reports.slice(0,25).map(x=>'<div class="log">Week '+x.week+' · '+esc(x.msg)+'</div>').join("")+'</section>'}
const upgradesBody=body;
body=function(){return page==="Program development"?upgradesPage():upgradesBody()};
pages.push("Program development");
const upgradeAdvance=advance;
advance=function(){let week=S.week,season=S.season;upgradeAdvance();if(S.season!==season||S.week<=week||week>=18)return;let f=programFunds(),gains=0,facility=schools[S.school].facilities||0,programRating=program(schools[S.school]);f.cash+=300+(hasUpgrade(16)?250:0);f.chemistry=clamp(f.chemistry+1+(hasUpgrade(5)?2:0)+(hasUpgrade(19)?1:0),0,100);let targets=[];for(let [i,k] of [[0,"Three-point"],[1,"Strength"],[7,"Stamina"],[8,"Speed"],[9,"Vertical"],[10,"Passing"],[11,"Perimeter defense"],[19,"Consistency"]])if(hasUpgrade(i))targets.push(k);
for(let p of team().players){if(p.removed)continue;if(hasUpgrade(3)&&p.gpa<requiredGpa(S.school)){p.gpa=Math.min(4,Math.round((p.gpa+.08)*100)/100);gains++}if(hasUpgrade(2)&&p.injury>0)p.injury--;if(eligible(p)){let a=ratings(p);for(let k of targets)if(a[k]<p.pot&&rand()<.18+(facility>=90?.1:0)+(programRating.rating>=90?.04:0)+(programRating.prestige>=90?.03:0)){a[k]++;gains++}}}
let home=S.results.find(g=>g.season===S.season&&g.week===S.week&&g.l===0&&g.label==="Regular season");if(home&&locationFor(S.week)){f.attendance=Math.round(schools[S.school].size*(.12+f.chemistry/500+(hasUpgrade(14)?.07:0)));let income=f.attendance*(hasUpgrade(15)?5:4);f.cash+=income}
f.reports.unshift({week:S.week,msg:"Practice gains "+gains+" · Chemistry "+f.chemistry+" · Funds $"+f.cash.toLocaleString()});f.reports=f.reports.slice(0,100);save();render()};
const upgradeNewSeason=newSeason;
newSeason=function(){let before=S.season;let result=upgradeNewSeason();if(S.season!==before){let f=programFunds(),rating=program(schools[S.school]);f.cash+=6000+Math.max(0,rating.prestige-75)*250+Math.max(0,rating.rating-85)*100;if(rating.academics>=90){f.cash+=10000;log("Academic excellence grant: $10,000 awarded.")}f.chemistry=50;if(hasUpgrade(18)){team().candidates.push(makePlayer(S.school,2,99,S.season));}save();render()}return result};
render();
const recruitingBase=offerDetails;
offerDetails=function(p,s){let a=recruitingBase(p,s);if(s.id!==S.school)return a;return a.map(o=>({...o,interest:clamp(o.interest+(hasUpgrade(12)?5:0)+(hasUpgrade(13)&&p.visits?.includes(o.school)?8:0),0,99)}))};
const analyticsBody=body;
body=function(){let h=analyticsBody();if(page==="Front office"){if(hasUpgrade(6)){let opp=schedule(Math.min(18,S.week+1));h+='<section class="card"><h2>Scouting report</h2><p>'+esc(opp.name)+' · Offense '+opp.coach.offense+' · Defense '+opp.coach.defense+' · Program '+opp.strength+'</p></section>'}if(hasUpgrade(17)){h+='<section class="card"><h2>Rotation analytics</h2>'+rotation(0).map(p=>'<div class="log">'+esc(p.name)+' · '+p.stats.gp+' GP · '+(p.stats.pts/(p.stats.gp||1)).toFixed(1)+' PPG</div>').join("")+'</section>'}}return h};
const staffAdvance=advance;
advance=function(){let week=S.week,year=S.season;staffAdvance();if(S.season===year&&S.week>week&&week<18){for(let p of team().players){if(staffBonus(4)&&p.gpa<3)p.gpa=Math.min(4,Math.round((p.gpa+staffBonus(4)*.03)*100)/100);if(staffBonus(3)&&eligible(p)){let a=ratings(p);if(a.Strength<p.pot&&rand()<staffBonus(3)*.15)a.Strength++}}save();render()}};
