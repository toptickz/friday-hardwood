const fs=require("fs"),vm=require("vm"),assert=require("assert");
const elements={};
const ctx={
  document:{body:{classList:{add(){},remove(){},toggle(){}}},getElementById:id=>elements[id]||(elements[id]={innerHTML:"",showModal(){},close(){},insertAdjacentHTML(){},querySelector(){return null}}),querySelector(){return null},querySelectorAll(){return []}},
  localStorage:{getItem(){return null},setItem(){}},location:{protocol:"http:",hostname:"localhost"},navigator:{},
  console,alert(){},confirm(){return true},setInterval,clearInterval,Promise
};
ctx.window=ctx;ctx.addEventListener=()=>{};
vm.createContext(ctx);
for(const [,file] of fs.readFileSync("index.html","utf8").matchAll(/<script src="([^"]+)"/g))
  vm.runInContext(fs.readFileSync(file.split("?")[0],"utf8"),ctx,{filename:file});
vm.runInContext("save=function(){};",ctx);
function run(s){return vm.runInContext(s,ctx)}
for(const p of run("pages.slice()")){
  try{run("go("+JSON.stringify(p)+")")}catch(e){throw Error("Page "+p+": "+e.stack)}
}
for(let n=1;n<=5;n++){
  let report=run(`{
    go("Overview");start();
    for(let i=0;i<50&&S.phase!=="Season complete";i++)advance();
    if(S.phase!=="Season complete")throw Error("Season did not finish");
    nationalTournament();worldTournament();
    const field=k=>S[k].rounds[0].reduce((a,g)=>a+(g.b===null?1:2),0);
    if(field("national")!==50||field("world")!==10)throw Error("Invalid invitational field");
    if(!S.leaguePostseason[S.season]||!S.stateAllStars[S.season])throw Error("Missing archives");
    go("Championship brackets");
    const bracketHtml=document.getElementById("app")?.innerHTML||"";
    if(!bracketHtml.includes("legacy-regions")||!bracketHtml.includes("Conference tournaments")||
       !bracketHtml.includes("Regional tournaments")||!bracketHtml.includes("state championship")||
       !bracketHtml.includes("--entry-color:"))
      throw Error("Archived conference, regional, state, or school-colored bracket did not render");
    for(let p of ["All-Star Weekend","Championship brackets","Tournament archives","School trophy room","Team polls","News","Training","Facilities","Coach actions","Schedule","Honors"])go(p);
    hubOpen(S.school,"History");hubOpen(S.school,"Trophies");
    let result={season:seasonYear(),national:field("national"),world:field("world"),stateGames:Object.keys(S.stateAllStars[S.season]).length,states:Object.keys(S.leaguePostseason[S.season].states).length,trophies:S.trophies.length};
    newSeason();if(S.fired&&S.jobOffers?.length)takeJob(0);
    if(S.phase!=="Tryouts")throw Error("Rollover failed");
    JSON.stringify(result);
  }`);
  console.log(JSON.parse(report));
}
console.log("Mobile pages and five seasons passed.");
