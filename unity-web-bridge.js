// Runs inside the Unity frame and receives the current career from the game.
window.FH_SendSnapshot=function(){
  try{
    const api=window.parent.FridayHardwoodUnity;
    if(!api||!window.FH_UnityInstance)return;
    const json=JSON.stringify(api.getSnapshot());
    if(json!==window.FH_LastSnapshot){
      window.FH_UnityInstance.SendMessage("FridayHardwoodCourt","ReceiveSnapshot",json);
      window.FH_LastSnapshot=json;
    }
  }catch(e){console.warn("Friday Hardwood court connection unavailable",e)}
};
