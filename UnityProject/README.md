# Friday Hardwood Unity court

This Unity 6 project adds a 3D court viewer to the existing Friday Hardwood management game. The browser remains the source of career saves, scores, rosters and school colors. The court animates formations and passing for the selected team level. It does not yet replace the browser's game simulation.

## Open in Unity

1. Install a Unity 6 Editor using Unity Hub. Add **Web Build Support** if you want to run the court inside the browser game.
2. In Hub, use **Add project from disk** and select the UnityProject folder.
3. In the Unity menu choose **Friday Hardwood > Create or open court scene**, then press Play.
4. In Friday Hardwood, open **Unity 3D Court** and choose **Export court data**. In Unity choose **Friday Hardwood > Import court snapshot** and select that JSON file. Press Play to view the team.

## Connect the browser

Choose **Friday Hardwood > Build WebGL court**. The build is written to the sibling UnityWebGL folder in the game root. Serve the game root through a local web server or HTTPS, then open **Unity 3D Court > Open 3D court**. The WebGL viewer reads the current career from the parent game on the same origin. Use **Refresh career** in the court to reload it.

The existing phone website needs the generated UnityWebGL folder published alongside the game before its 3D court can run online. Unity builds can be large. The phone website continues to work without the optional build.
