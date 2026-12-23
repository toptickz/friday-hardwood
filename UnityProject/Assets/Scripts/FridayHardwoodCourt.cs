using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using UnityEngine;

[Serializable] public class FHCourtPlayer {
    public string name, position;
    public int number, rating, height;
}
[Serializable] public class FHCourtTeam {
    public string name, primary, secondary;
    public FHCourtPlayer[] players;
}
[Serializable] public class FHCourtSnapshot {
    public int version, week, homeScore, awayScore, poss, quarter;
    public string season, level, offense, defense;
    public FHCourtTeam home, away;
}

public class FridayHardwoodCourt : MonoBehaviour {
#if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")] private static extern void FH_RequestSnapshot();
#endif
    private FHCourtSnapshot data;
    private readonly List<Transform> athletes = new List<Transform>();
    private readonly List<Vector3> targets = new List<Vector3>();
    private GameObject actors, ball;
    private Camera view;
    private bool running = true;
    private int formation, defense;
    private float clock;
    private string connection = "Demo court";
    private string lineupKey;
    [SerializeField] private Shader courtShader;
    private readonly List<Color> materialColors = new List<Color>();
    private readonly List<Material> materialValues = new List<Material>();
    private readonly string[] offenses = {"5-out", "4-out 1-in", "3-out 2-in"};
    private readonly string[] defenses = {"Man", "2-3 zone", "3-2 zone", "1-3-1 zone"};

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    private static void Boot() {
        if (FindObjectOfType<FridayHardwoodCourt>() != null) return;
        new GameObject("FridayHardwoodCourt").AddComponent<FridayHardwoodCourt>();
    }
    private void Start() {
        Debug.Log("FH startup: begin");
        Application.targetFrameRate = 60;
        courtShader = Resources.Load<Shader>("FHCourtUnlit");
        Debug.Log("FH startup: shader loaded");
        if (!courtShader) courtShader = Shader.Find("FridayHardwood/CourtColor");
        if (!courtShader) courtShader = Shader.Find("Unlit/Color");
        if (courtShader) courtShader.hideFlags |= HideFlags.DontUnloadUnusedAsset;
        view = Camera.main;
        if (!view) view = new GameObject("Court camera").AddComponent<Camera>();
        view.transform.position = new Vector3(0, 24, -21);
        view.transform.LookAt(Vector3.zero);
        view.clearFlags = CameraClearFlags.SolidColor;
        view.backgroundColor = new Color(.075f, .10f, .14f);
        view.fieldOfView = 48;
        var light = new GameObject("Court lighting").AddComponent<Light>();
        light.type = LightType.Directional;
        light.transform.rotation = Quaternion.Euler(55, -30, 0);
        light.intensity = 1.2f;
        RenderSettings.ambientLight = new Color(.65f, .65f, .65f);
        Debug.Log("FH startup: camera ready");
        BuildCourt();
        Debug.Log("FH startup: court built");
        var home = new FHCourtTeam { name="Home", primary="#245ea8", secondary="#ffffff", players=DemoPlayers() };
        var away = new FHCourtTeam { name="Away", primary="#742e42", secondary="#e5b75c", players=DemoPlayers() };
        ReceiveSnapshot(JsonUtility.ToJson(new FHCourtSnapshot {version=1, season="2026–2027", level="Varsity", home=home, away=away}));
        Debug.Log("FH startup: players built");
        connection = "Demo court";
        TextAsset saved = Resources.Load<TextAsset>("court-snapshot");
        if (saved) ReceiveSnapshot(saved.text);
        RequestData();
    }
    private FHCourtPlayer[] DemoPlayers() {
        var p = new FHCourtPlayer[5];
        for (int i=0;i<5;i++) p[i]=new FHCourtPlayer {name="Player "+(i+1), number=i+1, height=72+i};
        return p;
    }
    private void RequestData() {
#if UNITY_WEBGL && !UNITY_EDITOR
        FH_RequestSnapshot();
#endif
    }
    public void ReceiveSnapshot(string json) {
        try {
            var incoming = JsonUtility.FromJson<FHCourtSnapshot>(json);
            if (incoming == null || incoming.version != 1 || incoming.home == null || incoming.away == null) return;
            string key = incoming.home.name + incoming.home.primary + incoming.away.name + incoming.away.primary;
            foreach (var p in incoming.home.players ?? new FHCourtPlayer[0]) key += p.name + p.number;
            foreach (var p in incoming.away.players ?? new FHCourtPlayer[0]) key += p.name + p.number;
            data = incoming;
            int nextFormation = System.Array.IndexOf(offenses, incoming.offense);
            int nextDefense = System.Array.IndexOf(defenses, incoming.defense);
            if (nextFormation >= 0) formation = nextFormation;
            if (nextDefense >= 0) defense = nextDefense;
            if (key == lineupKey) { UpdateTargets(); return; }
            if (actors) Destroy(actors);
            actors = new GameObject("Players");
            athletes.Clear(); targets.Clear();
            AddTeam(data.home, false);
            AddTeam(data.away, true);
            if (!ball) ball = Shape(PrimitiveType.Sphere, "Basketball", Vector3.zero, Vector3.one*.27f, new Color(.92f,.35f,.06f));
            UpdateTargets();
            for (int i=0;i<athletes.Count;i++) athletes[i].position=targets[i];
            lineupKey = key;
            connection = "Career data connected";
        } catch (Exception e) { lineupKey = null; connection = "Court data needs refresh"; Debug.LogWarning("Could not read court data: "+e.Message); }
    }
    private Color ParseColor(string value, Color fallback) {
        Color c; return ColorUtility.TryParseHtmlString(value, out c) ? c : fallback;
    }
    private GameObject Shape(PrimitiveType type, string label, Vector3 pos, Vector3 scale, Color color, Transform parent=null) {
        var go=GameObject.CreatePrimitive(type);
        go.name=label; go.transform.SetParent(parent, false);
        go.transform.localPosition=pos; go.transform.localScale=scale;
        Material mat = null;
        for (int i = 0; i < materialColors.Count; i++) { if (materialColors[i].r == color.r && materialColors[i].g == color.g && materialColors[i].b == color.b && materialColors[i].a == color.a) { mat = materialValues[i]; break; } }
        if (mat == null) {
            if (materialValues.Count > 0 && materialValues[0]) {
                mat = new Material(materialValues[0]);
            } else {
                if (!courtShader) courtShader = Resources.Load<Shader>("FHCourtUnlit");
                if (!courtShader) courtShader = Shader.Find("FridayHardwood/CourtColor");
                if (!courtShader) courtShader = Shader.Find("Unlit/Color");
                if (courtShader) courtShader.hideFlags |= HideFlags.DontUnloadUnusedAsset;
                mat = new Material(courtShader);
            }
            mat.color = color;
            materialColors.Add(color); materialValues.Add(mat);
        }
        go.GetComponent<Renderer>().sharedMaterial=mat;
        var collider=go.GetComponent<Collider>(); if (collider) Destroy(collider);
        return go;
    }
    private void AddTeam(FHCourtTeam team, bool away) {
        Color primary=ParseColor(team.primary, Color.black), trim=ParseColor(team.secondary, Color.white);
        if (team.players == null) return;
        for (int i=0;i<Mathf.Min(5,team.players.Length);i++) {
            var player=team.players[i];
            var root=new GameObject(player.name); root.transform.SetParent(actors.transform);
            var t=root.transform;
            float h=Mathf.Clamp(player.height/74f,.88f,1.15f); t.localScale=Vector3.one*h;
            Color skin=new Color(.35f+(i%3)*.13f,.22f+(i%3)*.10f,.14f+(i%3)*.07f);
            Shape(PrimitiveType.Cylinder,"Jersey",new Vector3(0,1.14f,0),new Vector3(.49f,.31f,.32f),primary,t);
            Shape(PrimitiveType.Cylinder,"Shorts",new Vector3(0,.78f,0),new Vector3(.49f,.13f,.33f),primary,t);
            Shape(PrimitiveType.Sphere,"Head",new Vector3(0,1.66f,0),Vector3.one*.32f,skin,t);
            Shape(PrimitiveType.Sphere,"Hair",new Vector3(0,1.79f,.01f),new Vector3(.33f,.16f,.33f),new Color(.08f,.06f,.05f),t);
            for (int side=-1;side<=1;side+=2) {
                Shape(PrimitiveType.Capsule,"Arm",new Vector3(side*.30f,1.12f,0),new Vector3(.14f,.27f,.14f),skin,t);
                Shape(PrimitiveType.Capsule,"Leg",new Vector3(side*.13f,.42f,0),new Vector3(.16f,.30f,.16f),skin,t);
                Shape(PrimitiveType.Cube,"Shoe",new Vector3(side*.13f,.10f,-.07f),new Vector3(.19f,.14f,.36f),trim,t);
            }
            var number=new GameObject("Number").AddComponent<TextMesh>();
            number.transform.SetParent(t,false); number.transform.localPosition=new Vector3(0,1.24f,-.18f);
            number.transform.localRotation=Quaternion.Euler(0,180,0);
            number.text=player.number.ToString(); number.fontSize=40; number.characterSize=.025f;
            number.anchor=TextAnchor.MiddleCenter; number.alignment=TextAlignment.Center; number.color=trim;
            athletes.Add(t); targets.Add(Vector3.zero);
        }
    }
    private void BuildCourt() {
        Color wood=new Color(.72f,.45f,.23f), line=new Color(.96f,.88f,.70f);
        Shape(PrimitiveType.Cube,"Hardwood",new Vector3(0,-.12f,0),new Vector3(28,.2f,15),wood);
        void Stripe(float x,float z,float w,float d) {
            Shape(PrimitiveType.Cube,"Court line",new Vector3(x,.005f,z),new Vector3(w,.012f,d),line);
        }
        Stripe(0,-7.35f,27.8f,.08f); Stripe(0,7.35f,27.8f,.08f);
        Stripe(-13.85f,0,.08f,14.7f); Stripe(13.85f,0,.08f,14.7f); Stripe(0,0,.08f,14.7f);
        void Circle(float x,float z,float radius) {
            for(int i=0;i<48;i++) {
                float a=i*Mathf.PI*2/48, b=(i+1)*Mathf.PI*2/48;
                var p=new Vector3(x+radius*Mathf.Cos(a),.02f,z+radius*Mathf.Sin(a));
                var q=new Vector3(x+radius*Mathf.Cos(b),.02f,z+radius*Mathf.Sin(b));
                var o=Shape(PrimitiveType.Cube,"Arc", (p+q)/2, new Vector3(.07f,.012f,(q-p).magnitude+.02f),line);
                o.transform.rotation=Quaternion.LookRotation(q-p);
            }
        }
        Circle(0,0,1.8f);
        for (int side=-1;side<=1;side+=2) {
            Stripe(side*11.4f,-2.45f,4.8f,.08f); Stripe(side*11.4f,2.45f,4.8f,.08f);
            Stripe(side*9,0,.08f,4.9f); Circle(side*9,0,1.8f);
            Shape(PrimitiveType.Cube,"Backboard",new Vector3(side*12.8f,3.25f,0),new Vector3(.08f,1.05f,1.8f),Color.white);
            Shape(PrimitiveType.Cylinder,"Rim",new Vector3(side*12.35f,2.95f,0),new Vector3(.49f,.035f,.49f),new Color(1,.34f,.04f));
        }
    }
    private void UpdateTargets() {
        Vector3[] attack={new Vector3(-5,0,0),new Vector3(-8,0,5),new Vector3(-8,0,-5),new Vector3(-11,0,4),new Vector3(-11,0,-4)};
        if (formation==1) attack[4]=new Vector3(-10,0,0);
        if (formation==2) { attack[3]=new Vector3(-10,0,1.8f); attack[4]=new Vector3(-10,0,-1.8f); }
        bool homeAttacks = data.poss % 2 == 0;
        for (int i=0;i<athletes.Count;i++) {
            bool away=i>=Mathf.Min(5,data.home.players==null?0:data.home.players.Length);
            int j=away?i-Mathf.Min(5,data.home.players==null?0:data.home.players.Length):i;
            j=Mathf.Clamp(j,0,4);
            Vector3 p=attack[j];
            bool defending = away == homeAttacks;
            if (defending) {
                if (defense==0) p+=new Vector3(1.2f,0,0);
                else {
                    float[] z=defense==1?new float[]{-3,0,3,-2,2}:defense==2?new float[]{-3,0,3,-2,2}:new float[]{0,-3,3,-1.5f,1.5f};
                    p=new Vector3(j<(defense==2?3:1)?-7:-10,0,z[j]);
                }
            }
            if (!homeAttacks) p.x = -p.x;
            targets[i]=p;
        }
    }
    private void Update() {
        if (!running || athletes.Count==0) return;
        clock+=Time.deltaTime;
        for(int i=0;i<athletes.Count;i++) {
            var t=athletes[i]; if (!t) continue;
            Vector3 dest=targets[i]+new Vector3(Mathf.Sin(clock*.85f+i)*.65f,0,Mathf.Cos(clock*.7f+i)*.65f);
            Vector3 old=t.position; t.position=Vector3.MoveTowards(old,dest,Time.deltaTime*2);
            Vector3 dir=t.position-old;
            if(dir.sqrMagnitude>.00001f) t.rotation=Quaternion.Slerp(t.rotation,Quaternion.LookRotation(dir),Time.deltaTime*8);
        }
        if(ball && athletes[0]) {
            int homeCount = Mathf.Min(5, data.home.players.Length);
            bool homeBall = data.poss % 2 == 0;
            int count = homeBall ? homeCount : Mathf.Min(5, data.away.players.Length);
            if (count == 0) return;
            int offset = homeBall ? 0 : homeCount;
            if (offset >= athletes.Count) return;
            float pass=clock/2f; int a=(int)pass%count, b=(a+1)%count;
            float f=pass-Mathf.Floor(pass);
            Vector3 target = athletes[offset+b].position+Vector3.up*1.2f;
            if ((int)pass % 3 == 2) target = new Vector3(offset==0 ? -12.35f : 12.35f, 3f, 0);
            ball.transform.position=Vector3.Lerp(athletes[offset+a].position,target,f)+Vector3.up*(Mathf.Sin(f*Mathf.PI)*1.1f);
        }
    }
    private void OnGUI() {
        if(data==null) return;
        GUILayout.BeginArea(new Rect(12,12,Mathf.Min(360,Screen.width-24),180),GUI.skin.box);
        GUILayout.Label(data.home.name+"  "+data.homeScore+"  —  "+data.awayScore+"  "+data.away.name);
        GUILayout.Label(data.season+"  ·  "+data.level+"  ·  Q"+data.quarter+"  ·  "+connection);
        GUILayout.BeginHorizontal();
        if(GUILayout.Button(running?"Pause":"Play")) running=!running;
        if(GUILayout.Button("Refresh career")) RequestData();
        GUILayout.EndHorizontal();
        GUILayout.Label("Offense: "+offenses[formation]+"  ·  Defense: "+defenses[defense]);
        GUILayout.EndArea();
    }
}
