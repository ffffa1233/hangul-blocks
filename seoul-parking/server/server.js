// 서울시 공영주차장 프록시 + 정적 서버 (의존성 없음)
// 실행: SEOUL_API_KEY=발급받은키 node server/server.js  (포트 PORT, 기본 3000)
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.md':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8'};
let cache={at:0,key:'',rows:null};
async function fetchAll(key,fetchFn=fetch){
  const rows=[];let start=1;
  while(true){
    const r=await fetchFn(`http://openapi.seoul.go.kr:8088/${encodeURIComponent(key)}/json/GetParkingInfo/${start}/${start+999}/`,
      {signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw new Error('서울 API 응답 '+r.status);
    const d=await r.json();const g=d.GetParkingInfo;
    if(!g||g.RESULT?.CODE!=='INFO-000')throw new Error(g?.RESULT?.MESSAGE||'서울 API 오류');
    rows.push(...(g.row||[]));
    if(rows.length>=(g.list_total_count||0)||!(g.row||[]).length)break;
    start+=1000;
  }
  return rows;
}
async function parking(key,fetchFn){
  const now=Date.now();
  if(cache.rows&&cache.key===key&&now-cache.at<30000)return cache.rows;
  const rows=await fetchAll(key,fetchFn);
  cache={at:now,key,rows};return rows;
}
function createServer(fetchFn){
  return http.createServer(async(req,res)=>{
    const url=new URL(req.url,'http://x');
    res.setHeader('Access-Control-Allow-Origin','*');
    if(url.pathname==='/api/health'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({ok:true}));}
    if(url.pathname==='/api/parking'){
      const key=url.searchParams.get('key')||process.env.SEOUL_API_KEY||'';
      if(!key){res.writeHead(400,{'Content-Type':'application/json; charset=utf-8'});
        return res.end(JSON.stringify({error:'인증키가 없어요. SEOUL_API_KEY 환경변수나 ?key= 로 넣어주세요.'}));}
      try{const rows=await parking(key,fetchFn);
        res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'});
        return res.end(JSON.stringify({rows,fetchedAt:new Date().toISOString()}));
      }catch(e){res.writeHead(502,{'Content-Type':'application/json; charset=utf-8'});
        return res.end(JSON.stringify({error:String(e.message||e)}));}
    }
    let p=decodeURIComponent(url.pathname);if(p==='/')p='/index.html';
    const file=path.normalize(path.join(ROOT,p));
    const rel=path.relative(ROOT,file);
    const blockedDir=['server','tests','scripts'].includes(rel.split(path.sep)[0]);
    if(rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||blockedDir){res.writeHead(403);return res.end('forbidden');}
    fs.readFile(file,(err,data)=>{
      if(err){res.writeHead(404);return res.end('not found');}
      res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream'});res.end(data);
    });
  });
}
if(require.main===module){
  const port=Number(process.env.PORT||3000);
  createServer().listen(port,()=>console.log(`서울 주차장 서버 http://localhost:${port}`));
}
module.exports={createServer,fetchAll};
