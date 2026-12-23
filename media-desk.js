let deskNewsFilter="All",deskSoundVolume=35;
function deskNews(){
  let categories=["All","Championship","Recruiting","Injury","Awards","Transfers"],items=S.worldNews||[];
  let shown=items.filter(n=>deskNewsFilter==="All"||n.kind===deskNewsFilter);
  let lead=teamRankings()[0];
  return '<h1>Basketball news</h1><p class="muted">Coverage from across the basketball world.</p>'+
    '<section class="hero"><div class="eyebrow">Ranking watch</div><h2>World No. 1 · '+esc(lead.s.name)+'</h2><button class="primary" onclick="teamDetail('+lead.s.id+')">School profile</button></section>'+
    '<div class="hub-tabs">'+categories.map(c=>'<button class="'+(c===deskNewsFilter?"primary":"")+'" onclick="deskNewsFilter=\''+c+'\';render()">'+c+'</button>').join("")+'</div>'+
    '<section class="card"><h2>League headlines</h2>'+
    (shown.slice(0,80).map(n=>'<article class="news-item"><div class="eyebrow">'+esc(n.kind||"League")+' · '+(baseYear+(n.season||S.season)-1)+' · Week '+(n.week||0)+'</div><strong>'+esc(n.title||n.msg||n.text||"League update")+'</strong>'+
      (Number.isInteger(n.school)&&schools[n.school]?'<button class="namebutton" onclick="teamDetail('+n.school+')">'+esc(schools[n.school].name)+'</button>':"")+'</article>').join("")||'<p class="empty">Headlines appear as events happen during the season.</p>')+
    '</section><section class="card"><h2>Your program updates</h2>'+events(S.events.slice(0,20))+'</section>';
}
function deskSoundtrack(){
  return '<h1>Soundtrack</h1><section class="card"><h2>Gym audio</h2><p class="muted">Original synthesized loops for your game session.</p>'+
    '<label>Track<select onchange="changeDeskTrack(this.value)">'+["Gym","Pregame","Late night"].map(x=>'<option '+(x===musicStyle?"selected":"")+'>'+x+'</option>').join("")+'</select></label>'+
    '<label>Volume · '+deskSoundVolume+'%<input type="range" min="0" max="100" value="'+deskSoundVolume+'" onchange="deskSoundVolume=+this.value;render()"></label>'+
    '<button class="primary" onclick="toggleDeskSound()">'+(musicOn?"Pause":"Play soundtrack")+'</button></section>';
}
function changeDeskTrack(v){let was=musicOn;if(was)toggleDeskSound();musicStyle=v;if(was)toggleDeskSound();else render()}
function toggleDeskSound(){
  if(musicOn){clearInterval(musicTimer);musicOn=false;musicContext?.suspend();render();return}
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    musicContext=musicContext||new Audio();musicContext.resume();musicOn=true;
    let beat=0;
    const play=()=>{
      let ctx=musicContext,t=ctx.currentTime,notes=musicStyle==="Gym"?[110,165,131,196]:musicStyle==="Pregame"?[220,262,330,294]:[147,175,220,196];
      let osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=musicStyle==="Gym"?"triangle":"sine";osc.frequency.value=notes[beat++%notes.length];
      gain.gain.setValueAtTime(Math.max(.0001,deskSoundVolume/100*.07),t);gain.gain.exponentialRampToValueAtTime(.0001,t+.24);
      osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.25);
    };
    play();musicTimer=setInterval(play,musicStyle==="Late night"?440:300);render();
  }catch(e){musicOn=false;alert("Audio is unavailable in this browser.")}
}
const mediaBody=body;
body=function(){if(page==="News")return deskNews();if(page==="Soundtrack")return deskSoundtrack();return mediaBody()};

