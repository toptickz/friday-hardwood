const http=require("http"),fs=require("fs"),path=require("path"),os=require("os");
const root=__dirname,html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const allowed=new Set(["index.html","style.css","community.css","manifest.webmanifest","sw.js","LUCIDE-LICENSE.txt","icons/icon-192.png","icons/icon-512.png","icons/icon-180.png",...Array.from(html.matchAll(/<script src="([^"]+)"/g),m=>m[1])]);
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".webmanifest":"application/manifest+json",".txt":"text/plain; charset=utf-8",".wasm":"application/wasm",".data":"application/octet-stream",".unityweb":"application/octet-stream",".json":"application/json"};
allowed.add("UnityWebGL/index.html");
allowed.add("unity-web-bridge.js");
function isCourtBuild(file) {
  if (!file.startsWith("UnityWebGL/")) return false;
  const relative=path.relative(path.join(root,"UnityWebGL"),path.resolve(root,file));
  return relative!=="" && !relative.startsWith("..") && !path.isAbsolute(relative);
}
const server=http.createServer((req,res)=>{let pathname;try{pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+ /,"").replace(/^\/+/,"")}catch(e){res.writeHead(400);return res.end()}let file=pathname||"index.html";if((!allowed.has(file)&&!isCourtBuild(file))||!["GET","HEAD"].includes(req.method)){res.writeHead(404);return res.end("Not found")}fs.readFile(path.join(root,file),(err,data)=>{if(err){res.writeHead(404);return res.end("Not found")}res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream","Cache-Control":"no-cache"});res.end(req.method==="HEAD"?undefined:data)})});
const port=Number(process.env.PORT)||8080;
server.listen(port,"0.0.0.0",()=>{console.log("Friday Hardwood is running.");console.log("Computer: http://localhost:"+port);for(let list of Object.values(os.networkInterfaces()))for(let n of list||[])if(n.family==="IPv4"&&!n.internal)console.log("Phone on same Wi-Fi: http://"+n.address+":"+port);console.log("Press Ctrl+C to stop.");});
server.on("error",e=>{console.error("Could not start Friday Hardwood:",e.message);process.exitCode=1});
