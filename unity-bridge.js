// The Unity court reads the same career that drives the management screens.
window.FridayHardwoodUnity = {
  getSnapshot() {
    const home = schools[S.school];
    const opp = schedule(Math.max(1, S.week + 1)) || schools.find(s => s.id !== home.id);
    const result = S.results.find(r => r.season === S.season && r.l === level);
    const teamData = (school, teamLevel) => {
      const existing = S.teams[school.id];
      const players = existing
        ? existing.players.filter(p => p.team === teamLevel && eligible(p))
        : Array.from({length: 8}, (_, i) => makePlayer(school.id, teamLevel, i));
      return {
        name: school.name + " " + school.mascot,
        primary: school.colors?.[0] || "#000000",
        secondary: school.colors?.[1] || "#ffffff",
        players: players.slice(0, 5).map((p, i) => ({
          name: p.name, number: p.number ?? p.jersey ?? (i + 1),
          position: p.pos, rating: p.ovr, height: p.height
        }))
      };
    };
    return {
      version: 1, season: 2025 + S.season + "–" + (2026 + S.season),
      week: S.week, level: levels[level], home: teamData(home, level),
      away: teamData(opp, level),
      homeScore: result && result.opp === opp.id ? result.a : 0,
      awayScore: result && result.opp === opp.id ? result.b : 0
    };
  }
};
function exportUnitySnapshot() {
  const data = new Blob([JSON.stringify(window.FridayHardwoodUnity.getSnapshot(), null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(data), a = document.createElement("a");
  a.href = url; a.download = "friday-hardwood-court.json"; a.click(); URL.revokeObjectURL(url);
}
function unityCourtPage() {
  return '<h1>Unity 3D Court</h1><section class="card"><h2>Connect your court</h2><p>Export the current matchup for the Unity project, or open the WebGL court after building it.</p><div class="row"><button onclick="exportUnitySnapshot()">Export court data</button><button class="primary" onclick="openUnityCourt()">Open 3D court</button></div><p id="unityStatus" class="muted">The Unity WebGL build must be placed in UnityWebGL first.</p><div id="unityFrame"></div></section>';
}
async function openUnityCourt() {
  const host = document.getElementById("unityFrame"), status = document.getElementById("unityStatus");
  if (!host) return;
  status.textContent = "Checking for a Unity WebGL build…";
  try {
    const response = await fetch("./UnityWebGL/index.html?v=9", {method:"HEAD"});
    if (!response.ok) throw new Error("Build missing");
  } catch (_) {
    status.textContent = "No Unity WebGL build is installed yet. Export court data to use in Unity, or follow UnityProject/README.md to build the court.";
    return;
  }
  host.innerHTML = "";
  const frame = document.createElement("iframe");
  frame.src = "./UnityWebGL/index.html?v=9";
  frame.title = "Friday Hardwood Unity court";
  frame.style.cssText = "width:100%;height:65vh;min-height:320px;border:0;margin-top:12px";
  host.appendChild(frame);
  status.textContent = "Loading the Unity WebGL build. If it is missing, follow UnityProject/README.md.";
}
const unityBody = body;
body = function() { return page === "Unity 3D Court" ? unityCourtPage() : unityBody(); };
pages.push("Unity 3D Court");
render();
