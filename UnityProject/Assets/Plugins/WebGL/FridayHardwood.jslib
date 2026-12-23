mergeInto(LibraryManager.library, {
  FH_RequestSnapshot: function() {
    try {
      var api = window.parent.FridayHardwoodUnity;
      if (api) SendMessage("FridayHardwoodCourt", "ReceiveSnapshot", JSON.stringify(api.getSnapshot()));
    } catch (e) {
      console.warn("Friday Hardwood court connection unavailable", e);
    }
  }
});
