// Runs inside the Unity frame and receives the current career from the game.
if(new URLSearchParams(location.search).has("debug")){
  const output=document.createElement("pre");
  output.style.cssText="position:fixed;bottom:0;left:0;right:0;max-height:35%;overflow:auto;z-index:99999;background:#111;color:#fff;padding:8px;white-space:pre-wrap";
  document.addEventListener("DOMContentLoaded",()=>document.body.appendChild(output));
  for(const name of ["log","warn","error"]){
    const original=console[name].bind(console);
    console[name]=(...args)=>{original(...args);output.textContent=(output.textContent+"\n"+args.map(String).join(" ")).slice(-12000);output.scrollTop=output.scrollHeight};
  }
}
window.FH_SendSnapshot=function(){
  try{
    const api=window.parent.FridayHardwoodUnity;
    if(!api||!window.FH_UnityInstance)return;
    const json=JSON.stringify(api.getSnapshot());
    window.FH_UnityInstance.SendMessage("FridayHardwoodCourt","ReceiveSnapshot",json);
  }catch(e){console.warn("Friday Hardwood court connection unavailable",e)}
};
