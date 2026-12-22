function uniformColors(id,away=false){let c=schools[id]?.colors;if(!c?.length)return ["#111111","#ffffff"];return away?[c[1],c[0]]:[c[0],c[1]]}
const archiveBody=body;
body=function(){if(page==="Tournament archives")return tournamentArchives();if(page==="Season Archives")return archiveBody()+'<p><button onclick="go(\'Tournament archives\')">View archived tournament brackets</button></p>';return archiveBody()};
let invArchiveYear=0,archiveType="National";
function tournamentArchives(){let years=Object.keys(S.invitations||{}).map(Number).sort((a,b)=>b-a);if(!years.length)return '<h1>Tournament archives</h1><p>No national or world tournaments have been completed yet.</p><button onclick="go(\'Championship brackets\')">State & conference archives</button>';if(!years.includes(invArchiveYear))invArchiveYear=years[0];let v=S.invitations[invArchiveYear],b=archiveType==="National"?v.national:v.world;return '<h1>Tournament archives</h1><div class="row"><label>Season<select onchange="invArchiveYear=+this.value;render()">'+years.map(y=>'<option value="'+y+'" '+(y===invArchiveYear?"selected":"")+'>'+(baseYear+y-1)+'–'+(baseYear+y)+'</option>').join("")+'</select></label><label>Competition<select onchange="archiveType=this.value;render()">'+["National","World"].map(x=>'<option '+(x===archiveType?"selected":"")+'>'+x+'</option>').join("")+'</select></label></div>'+(b?invitationMarkup(b.rounds,archiveType+" playoff"):'<p>No '+archiveType.toLowerCase()+' tournament recorded for this season.</p>')+'<button onclick="go(\'Championship brackets\')">State & conference archives</button>'}
pages.push("Tournament archives");
const uniformArt=personArt;
personArt=function(p,coach=false,size=110){let art=uniformArt(p,coach,size);if(!coach&&!schools[p.school])art=art.replaceAll("#ef8343","#111111").replaceAll("#b95426","#333333").replaceAll("#69a9d8","#111111");return art};
render();
const coachUniformArt=personArt;
personArt=function(p,coach=false,size=110){let art=coachUniformArt(p,coach,size);if(!coach)return art;let school=schools.find(s=>s.coach===p||s.coach.name===p.name);let c=uniformColors(school?.id);return art.replaceAll("#30343c",c[0]).replaceAll("#667380",c[1])};
const portraitUniformBase=personArt;
personArt=function(p,coach=false,size=110){let art=portraitUniformBase(p,coach,size);if(coach)return art;let c=uniformColors(p.school);return art.replaceAll("#69a9d8",c[0]).replaceAll("#ef8343",c[0]).replaceAll("#b95426",c[1]).replaceAll('stroke="#fff"','stroke="'+c[1]+'"').replaceAll('fill="white"','fill="'+c[1]+'"')};
