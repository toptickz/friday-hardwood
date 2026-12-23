mergeInto(LibraryManager.library, {
  FH_RequestSnapshot: function() {
    try {
      if (window.FH_SendSnapshot) window.FH_SendSnapshot();
    } catch (e) {
      console.warn("Friday Hardwood court connection unavailable", e);
    }
  }
});
