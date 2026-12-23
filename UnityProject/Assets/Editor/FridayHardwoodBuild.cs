using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class FridayHardwoodBuild {
    private const string ScenePath = "Assets/Scenes/Court.unity";

    [MenuItem("Friday Hardwood/Create or open court scene")]
    public static void OpenCourt() {
        if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
        EnsureScene();
        EditorSceneManager.OpenScene(ScenePath);
    }
    private static void EnsureScene() {
        if (File.Exists(ScenePath)) return;
        Directory.CreateDirectory("Assets/Scenes");
        AssetDatabase.Refresh();
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var camera = new GameObject("Main Camera", typeof(Camera));
        camera.tag = "MainCamera";
        EditorSceneManager.SaveScene(scene, ScenePath);
        AssetDatabase.Refresh();
    }
    [MenuItem("Friday Hardwood/Import court snapshot")]
    public static void ImportSnapshot() {
        string source = EditorUtility.OpenFilePanel("Choose exported court data", "", "json");
        if (string.IsNullOrEmpty(source)) return;
        try {
            var data = JsonUtility.FromJson<FHCourtSnapshot>(File.ReadAllText(source));
            if (data == null || data.version != 1 || data.home == null || data.away == null)
                throw new System.Exception("This is not a Friday Hardwood court snapshot.");
            Directory.CreateDirectory("Assets/Resources");
            File.Copy(source, "Assets/Resources/court-snapshot.json", true);
            AssetDatabase.Refresh();
            Debug.Log("Court snapshot imported. Press Play to view it.");
        } catch (System.Exception e) { EditorUtility.DisplayDialog("Import failed", e.Message, "OK"); }
    }
    [MenuItem("Friday Hardwood/Build WebGL court")]
    public static void BuildWeb() {
        if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
        if (!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.WebGL, BuildTarget.WebGL)) {
            EditorUtility.DisplayDialog("Web module needed", "Add Web Build Support to this Unity Editor in Unity Hub.", "OK");
            return;
        }
        EnsureScene();
        string output = Path.GetFullPath(Path.Combine(Application.dataPath, "../../UnityWebGL"));
        PlayerSettings.WebGL.decompressionFallback = true;
        var report = BuildPipeline.BuildPlayer(new[] { ScenePath }, output, BuildTarget.WebGL, BuildOptions.None);
        if (report.summary.result == UnityEditor.Build.Reporting.BuildResult.Succeeded)
            EditorUtility.DisplayDialog("Build complete", "The court is in " + output, "OK");
        else EditorUtility.DisplayDialog("Build failed", "See the Unity Console for details.", "OK");
    }

    public static void BuildWebBatch() {
        if (!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.WebGL, BuildTarget.WebGL))
            throw new System.Exception("Web Build Support is not installed for this Editor.");
        EnsureScene();
        string output = Path.GetFullPath(Path.Combine(Application.dataPath, "../../UnityWebGL"));
        PlayerSettings.WebGL.decompressionFallback = true;
        var report = BuildPipeline.BuildPlayer(new[] { ScenePath }, output, BuildTarget.WebGL, BuildOptions.None);
        if (report.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded)
            throw new System.Exception("WebGL build failed: " + report.summary.result);
        string index = Path.Combine(output, "index.html");
        string html = File.ReadAllText(index);
        html = html.Replace("<head>", "<head><script src=\"../unity-web-bridge.js\"></script>" +
            "<style>html,body{width:100%;height:100%;overflow:hidden}#unity-container.unity-desktop{left:0;top:0;transform:none;width:100%;height:100%}#unity-fullscreen-container{width:100%!important;height:100%!important}#unity-footer{display:none}</style>");
        html = html.Replace(".then((unityInstance) => {", ".then((unityInstance) => { window.FH_UnityInstance=unityInstance; window.FH_SendSnapshot(); setInterval(window.FH_SendSnapshot,1000);");
        File.WriteAllText(index, html);
        Debug.Log("Friday Hardwood WebGL court built at " + output);
    }
}
