"use strict";
/* 관리자 대시보드 — 릴스 구성(7개 섹션·지구본·배송 지도·컬러 차트·라이트/다크)을
   새로 구현한 샘플 웹앱. 화면의 모든 수치는 실제 데이터가 아닌 샘플이다. */

/* ---------------- 샘플 데이터 (결정적 생성) ---------------- */
function seeded(seed){let s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const rnd=seeded(20261227);
function ri(min,max){return Math.floor(rnd()*(max-min+1))+min;}
function pick(arr){return arr[Math.floor(rnd()*arr.length)];}

const PALETTE=["#0b84e6","#0aa5a0","#e84393","#f59e0b","#12a150","#8b5cf6","#e5484d","#06b6d4"];
const MONTHS=["1월","2월","3월","4월","5월","6월","7월","8월","9월","10월","11월","12월"];

const DATA={};
DATA.monthly=MONTHS.map(function(m,i){
  const base=4200+i*260+Math.sin(i/1.7)*520;
  return {month:m,revenue:Math.round(base+ri(-260,420)),orders:Math.round(base/9.4+ri(-28,44)),
          expense:Math.round(base*0.58+ri(-180,240)),visitors:Math.round(base*6.4+ri(-900,1300))};
});
DATA.kpis=[
  {id:"revenue",label:"이번 달 매출",icon:"wallet",color:PALETTE[0],value:98400000,format:"won",delta:12.4,spark:DATA.monthly.map(d=>d.revenue)},
  {id:"orders",label:"이번 달 주문",icon:"card",color:PALETTE[1],value:8246,format:"num",delta:8.1,spark:DATA.monthly.map(d=>d.orders)},
  {id:"visitors",label:"방문자",icon:"users",color:PALETTE[2],value:128540,format:"num",delta:-3.2,spark:DATA.monthly.map(d=>d.visitors)},
  {id:"conv",label:"전환율",icon:"chart",color:PALETTE[4],value:6.42,format:"pct",delta:0.8,spark:[4.9,5.1,5.0,5.4,5.6,5.5,5.9,6.0,5.8,6.1,6.3,6.42]}
];
const FAMILY=["김","이","박","최","정","강","조","윤","장","임","한","오","서","신","권","황","안","송","양","배"];
const GIVEN=["민준","서연","지훈","하은","도윤","지아","현우","수아","준서","예린","태양","다은","시우","채원","건우","유나","승현","소율","재민","하린","우진","지민","연우","아린"];
const ROLES=["일반 회원","VIP","판매자","관리자"];
DATA.users=Array.from({length:24},function(_,i){
  const name=FAMILY[i%FAMILY.length]+GIVEN[(i*7+3)%GIVEN.length];
  return {id:i+1,name:name,email:"user"+(i+1)+"@example.com",role:i===0?"관리자":pick(ROLES.slice(0,3)),
    orders:ri(0,86),spent:ri(0,420)*10000,joined:"2026-"+String(ri(1,12)).padStart(2,"0")+"-"+String(ri(1,28)).padStart(2,"0"),
    status:pick(["활성","활성","활성","휴면","정지"]),color:PALETTE[i%PALETTE.length]};
});
const PRODUCT_SEED=[
  ["무선 이어버드 프로","전자기기","🎧"],["스마트워치 시리즈 9","전자기기","⌚"],["기계식 키보드 87키","전자기기","⌨️"],
  ["유기농 원두 1kg","식품","☕"],["수제 그래놀라 세트","식품","🥣"],["러닝화 에어플로우","패션","👟"],
  ["캔버스 토트백","패션","👜"],["겨울 패딩 재킷","패션","🧥"],["아로마 디퓨저","생활","🕯️"],
  ["스테인리스 텀블러","생활","🥤"],["요가 매트 6mm","스포츠","🧘"],["캠핑 랜턴 LED","스포츠","🏮"]
];
DATA.products=PRODUCT_SEED.map(function(p,i){
  const stock=ri(4,320);
  return {id:i+1,name:p[0],category:p[1],emoji:p[2],price:ri(9,289)*1000-100,sold:ri(120,4200),
    stock:stock,stockMax:340,rating:(38+ri(0,12))/10,color:PALETTE[i%PALETTE.length]};
});
const ORDER_STATUS=["결제 완료","배송 준비","배송 중","배송 완료","취소"];
DATA.orders=Array.from({length:18},function(_,i){
  const u=DATA.users[ri(0,DATA.users.length-1)],p=DATA.products[ri(0,DATA.products.length-1)];
  return {id:"ORD-2026-"+String(1042+i),user:u.name,product:p.name,qty:ri(1,3),
    amount:p.price*ri(1,3),status:pick(ORDER_STATUS),
    date:"12월 "+ri(18,27)+"일",city:pick(["서울","부산","인천","대구","광주","대전","울산","수원","제주","전주"])};
});
DATA.expenseBreakdown=[
  {label:"상품 원가",value:4120,color:PALETTE[0]},{label:"마케팅",value:1480,color:PALETTE[2]},
  {label:"인건비",value:2260,color:PALETTE[1]},{label:"물류·배송",value:960,color:PALETTE[3]},
  {label:"서버·도구",value:540,color:PALETTE[5]},{label:"Lens",value:380,color:PALETTE[7]}
];
DATA.channels=[
  {label:"Search",value:38400,color:PALETTE[0]},{label:"SNS",value:29750,color:PALETTE[2]},
  {label:"이메일",value:18240,color:PALETTE[1]},{label:"직접 유입",value:21980,color:PALETTE[4]},
  {label:"제휴·추천",value:12460,color:PALETTE[3]},{label:"동영상",value:15930,color:PALETTE[5]}
];
DATA.campaigns=[
  {name:"연말 세일 프로모션",channel:"Search",budget:5000000,spent:4320000,clicks:28400,conv:6.9,status:"진행 중"},
  {name:"신제품 런칭 캠페인",channel:"SNS",budget:3500000,spent:3500000,clicks:31200,conv:5.4,status:"종료"},
  {name:"장바구니 리마인드",channel:"이메일",budget:800000,spent:612000,clicks:9800,conv:11.2,status:"진행 중"},
  {name:"브랜드 영상 광고",channel:"동영상",budget:4200000,spent:1980000,clicks:15600,conv:3.1,status:"진행 중"},
  {name:"겨울 시즌 기획전",channel:"제휴·추천",budget:2600000,spent:2410000,clicks:12300,conv:4.8,status:"종료"}
];
DATA.reports=[
  {name:"월간 매출 보고서",desc:"12월 매출·주문·전환율 요약",date:"2026-12-27",kind:"매출"},
  {name:"사용자 유입 분석",desc:"채널별 신규 가입과 재방문",date:"2026-12-26",kind:"사용자"},
  {name:"재고 현황 보고서",desc:"품절 임박 상품과 회전율",date:"2026-12-25",kind:"재고"},
  {name:"마케팅 성과 보고서",desc:"캠페인별 비용 대비 매출",date:"2026-12-24",kind:"마케팅"},
  {name:"배송 지연 분석",desc:"지역별 평균 배송 소요일",date:"2026-12-23",kind:"물류"}
];
/* 지구본·지도용 도시 (경도, 위도) */
DATA.cities=[
  {name:"서울",lon:126.98,lat:37.57},{name:"도쿄",lon:139.69,lat:35.69},{name:"상하이",lon:121.47,lat:31.23},
  {name:"싱가포르",lon:103.85,lat:1.29},{name:"뭄바이",lon:72.88,lat:19.08},{name:"두바이",lon:55.27,lat:25.2},
  {name:"런던",lon:-0.13,lat:51.51},{name:"프랑크푸르트",lon:8.68,lat:50.11},{name:"뉴욕",lon:-74.01,lat:40.71},
  {name:"샌프란시스코",lon:-122.42,lat:37.77},{name:"시카고",lon:-87.63,lat:41.88},{name:"상파울루",lon:-46.63,lat:-23.55},
  {name:"시드니",lon:151.21,lat:-33.87},{name:"요하네스버그",lon:28.05,lat:-26.2},{name:"모스크바",lon:37.62,lat:55.76}
];
DATA.routes=[[0,1],[0,3],[0,8],[0,6],[3,5],[5,6],[6,8],[8,9],[9,2],[2,0],[6,13],[3,12],[8,11],[7,14],[4,3]];

/* 대륙 윤곽 (경도,위도) 단순화 폴리곤 — 지구본 점·배송 지도 공용 */
const CONTINENTS=[
[[-168,66],[-140,70],[-125,71],[-110,68],[-95,69],[-85,66],[-80,62],[-78,58],[-65,50],[-60,46],[-70,42],[-74,39],[-76,35],[-80,32],[-81,26],[-84,30],[-89,30],[-94,29],[-97,26],[-97,22],[-94,18],[-90,21],[-87,21],[-88,16],[-83,9],[-79,9],[-83,15],[-92,15],[-97,16],[-102,18],[-105,20],[-110,24],[-114,29],[-117,33],[-122,37],[-124,46],[-130,54],[-145,60],[-158,58],[-165,60]],
[[-45,60],[-30,68],[-22,70],[-20,76],[-32,80],[-55,76],[-58,68],[-53,64]],
[[-79,9],[-72,12],[-64,10],[-52,5],[-44,-3],[-35,-8],[-39,-15],[-40,-22],[-48,-26],[-52,-33],[-58,-39],[-65,-41],[-65,-45],[-68,-50],[-69,-54],[-71,-54],[-74,-50],[-74,-44],[-73,-37],[-71,-30],[-70,-20],[-70,-18],[-75,-15],[-77,-12],[-80,-5],[-80,1],[-77,4]],
[[-17,15],[-16,21],[-10,29],[-6,35],[3,37],[10,37],[11,34],[20,32],[30,31],[33,28],[35,24],[38,21],[40,15],[43,12],[48,11],[51,12],[50,16],[44,11],[42,2],[40,-6],[39,-14],[36,-20],[33,-26],[28,-33],[20,-35],[17,-32],[15,-27],[13,-18],[12,-10],[9,-1],[9,4],[4,6],[-3,5],[-8,5],[-13,8]],
[[-9,43],[-2,44],[-1,46],[-5,48],[0,49],[3,51],[7,54],[8,57],[10,59],[5,60],[5,62],[10,65],[14,68],[20,70],[30,71],[40,68],[50,69],[60,70],[70,72],[80,73],[90,75],[100,77],[110,74],[120,73],[130,72],[140,72],[150,70],[160,70],[170,67],[178,66],[170,60],[162,58],[156,51],[142,50],[141,45],[135,35],[129,33],[126,38],[122,38],[120,32],[122,28],[115,23],[108,17],[109,12],[104,8],[100,7],[98,10],[94,17],[91,22],[88,22],[85,19],[80,13],[77,8],[73,18],[70,22],[66,25],[61,25],[57,27],[52,29],[50,29],[48,30],[44,29],[42,31],[36,36],[30,36],[27,37],[23,36],[22,38],[19,40],[15,38],[16,40],[12,44],[8,44],[3,43],[-2,37],[-6,36],[-9,37],[-9,43]],
[[113,-22],[114,-28],[115,-34],[118,-35],[124,-33],[130,-32],[136,-35],[140,-38],[145,-38],[150,-37],[153,-32],[153,-27],[151,-24],[149,-20],[146,-19],[143,-15],[142,-11],[142,-14],[136,-15],[136,-12],[132,-11],[130,-13],[126,-14],[122,-17],[118,-20]],
[[130,31],[133,34],[137,35],[140,36],[141,40],[142,44],[140,45],[139,40],[136,35],[133,34],[131,33]],
[[-5,50],[-3,53],[-5,55],[-3,58],[-1,57],[1,52],[1,51]],
[[95,5],[100,0],[104,-3],[109,-2],[114,-3],[119,-2],[124,-1],[131,-3],[136,-2],[141,-3],[146,-6],[150,-9],[147,-9],[142,-8],[136,-7],[131,-8],[125,-9],[119,-9],[114,-8],[108,-7],[102,-4],[97,2]],
[[167,-45],[172,-41],[174,-37],[176,-38],[174,-41],[169,-46]],
[[43,-12],[47,-14],[50,-16],[48,-21],[45,-25],[44,-21],[43,-17]]
];

/* ---------------- 헬퍼 ---------------- */
function fmtNum(n){return Math.round(n).toLocaleString("ko-KR");}
function fmtWon(n){
  if(Math.abs(n)>=100000000)return (n/100000000).toFixed(2).replace(/\.?0+$/,"")+"억 원";
  if(Math.abs(n)>=10000)return fmtNum(n/10000)+"만 원";
  return fmtNum(n)+"원";
}
function fmtKpi(k){
  if(k.format==="won")return fmtWon(k.value);
  if(k.format==="pct")return k.value.toFixed(2)+"%";
  return fmtNum(k.value);
}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function filterUsers(users,q,role){
  q=(q||"").trim().toLowerCase();
  return users.filter(function(u){
    if(role&&role!=="전체"&&u.role!==role)return false;
    if(!q)return true;
    return (u.name+" "+u.email+" "+u.role).toLowerCase().indexOf(q)>=0;
  });
}
function filterOrders(orders,status){
  if(!status||status==="전체")return orders.slice();
  return orders.filter(function(o){return o.status===status;});
}
function pointInPolygon(lon,lat,poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
    if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi))inside=!inside;
  }
  return inside;
}
function isLand(lon,lat){
  for(let i=0;i<CONTINENTS.length;i++)if(pointInPolygon(lon,lat,CONTINENTS[i]))return true;
  return false;
}
function reportCsv(){
  const lines=["구분,값(샘플 데이터)"];
  DATA.kpis.forEach(function(k){lines.push(k.label+","+fmtKpi(k));});
  lines.push("");
  lines.push("월,매출(만원),주문,지출(만원),방문자");
  DATA.monthly.forEach(function(d){lines.push([d.month,d.revenue,d.orders,d.expense,d.visitors].join(","));});
  return lines.join("\n");
}
const SECTIONS=[
  {id:"home",label:"Home",sub:"How the store is doing today · 샘플 데이터",group:"Overview"},
  {id:"users",label:"Users",sub:"Who is here, and how often they come back · 샘플 데이터",group:"Overview"},
  {id:"finance",label:"Finance",sub:"Money in, money out, and what is left · 샘플 데이터",group:"Overview"},
  {id:"products",label:"Products",sub:"What sells, and what is running low · 샘플 데이터",group:"Overview"},
  {id:"marketing",label:"Marketing",sub:"Where customers come from, and what brings them · 샘플 데이터",group:"Workspace"},
  {id:"reports",label:"Reports",sub:"How the year is going, and where it is heading · 샘플 데이터",group:"Workspace"},
  {id:"orders",label:"Orders",sub:"From the warehouse to the front door, live · 샘플 데이터",group:"Workspace"}
];

/* ---------------- 차트 (canvas 직접 그림) ---------------- */
function setupCanvas(canvas,h){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const w=canvas.clientWidth||canvas.parentElement.clientWidth||600;
  canvas.style.height=h+"px";canvas.width=w*dpr;canvas.height=h*dpr;
  const ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx:ctx,w:w,h:h};
}
function cssVar(name){return getComputedStyle(document.documentElement).getPropertyValue(name).trim();}
function niceMax(v){const p=Math.pow(10,Math.floor(Math.log10(v)));const n=v/p;return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p;}
function axes(ctx,pad,w,h,max,fmt){
  ctx.strokeStyle=cssVar("--line");ctx.fillStyle=cssVar("--muted");
  ctx.font="11px Pretendard,sans-serif";ctx.lineWidth=1;
  for(let i=0;i<=4;i++){
    const y=pad.t+(h-pad.t-pad.b)*i/4,v=max*(1-i/4);
    ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();
    ctx.textAlign="right";ctx.fillText(fmt(v),pad.l-7,y+4);
  }
}
function drawLineChart(canvas,labels,series,opts){
  opts=opts||{};const s=setupCanvas(canvas,opts.height||280),ctx=s.ctx,w=s.w,h=s.h;
  const pad={l:52,r:14,t:16,b:30};
  let max=0;series.forEach(sr=>sr.data.forEach(v=>{if(v>max)max=v;}));
  max=niceMax(max*1.12);
  axes(ctx,pad,w,h,max,opts.fmt||function(v){return fmtNum(v);});
  const iw=w-pad.l-pad.r,ih=h-pad.t-pad.b;
  const X=i=>pad.l+iw*(labels.length===1?0.5:i/(labels.length-1));
  const Y=v=>pad.t+ih*(1-v/max);
  ctx.fillStyle=cssVar("--muted");ctx.textAlign="center";ctx.font="11px Pretendard,sans-serif";
  labels.forEach(function(l,i){if(labels.length<=12||i%2===0)ctx.fillText(l,X(i),h-10);});
  series.forEach(function(sr){
    if(sr.fill){
      const g=ctx.createLinearGradient(0,pad.t,0,h-pad.b);
      g.addColorStop(0,sr.color+"55");g.addColorStop(1,sr.color+"05");
      ctx.beginPath();sr.data.forEach(function(v,i){i?ctx.lineTo(X(i),Y(v)):ctx.moveTo(X(i),Y(v));});
      ctx.lineTo(X(sr.data.length-1),h-pad.b);ctx.lineTo(X(0),h-pad.b);ctx.closePath();
      ctx.fillStyle=g;ctx.fill();
    }
    ctx.beginPath();sr.data.forEach(function(v,i){i?ctx.lineTo(X(i),Y(v)):ctx.moveTo(X(i),Y(v));});
    ctx.strokeStyle=sr.color;ctx.lineWidth=2.6;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke();
    sr.data.forEach(function(v,i){
      ctx.beginPath();ctx.arc(X(i),Y(v),3.2,0,Math.PI*2);
      ctx.fillStyle=cssVar("--card");ctx.fill();ctx.strokeStyle=sr.color;ctx.lineWidth=2;ctx.stroke();
    });
  });
}
function drawBarChart(canvas,labels,series,opts){
  opts=opts||{};const s=setupCanvas(canvas,opts.height||280),ctx=s.ctx,w=s.w,h=s.h;
  const pad={l:52,r:14,t:16,b:30};
  let max=0;series.forEach(sr=>sr.data.forEach(v=>{if(v>max)max=v;}));
  max=niceMax(max*1.15);
  axes(ctx,pad,w,h,max,opts.fmt||function(v){return fmtNum(v);});
  const iw=w-pad.l-pad.r,ih=h-pad.t-pad.b,slot=iw/labels.length;
  const bw=Math.min(26,slot*0.72/series.length);
  ctx.fillStyle=cssVar("--muted");ctx.textAlign="center";ctx.font="11px Pretendard,sans-serif";
  labels.forEach(function(l,i){ctx.fillText(l,pad.l+slot*i+slot/2,h-10);});
  series.forEach(function(sr,si){
    sr.data.forEach(function(v,i){
      const bh=ih*v/max,x=pad.l+slot*i+slot/2-bw*series.length/2+bw*si,y=pad.t+ih-bh;
      const g=ctx.createLinearGradient(0,y,0,y+bh);
      g.addColorStop(0,sr.color);g.addColorStop(1,sr.color+"99");
      ctx.fillStyle=g;
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(x+1.5,y,bw-3,bh,[5,5,0,0]);else ctx.rect(x+1.5,y,bw-3,bh);
      ctx.fill();
    });
  });
}
function drawDonut(canvas,items){
  const s=setupCanvas(canvas,190),ctx=s.ctx;
  const cx=s.w/2,cy=95,r=78,inner=50;
  const total=items.reduce((a,b)=>a+b.value,0);
  let a=-Math.PI/2;
  items.forEach(function(it){
    const sweep=it.value/total*Math.PI*2;
    ctx.beginPath();ctx.arc(cx,cy,r,a+0.015,a+sweep-0.015);ctx.arc(cx,cy,inner,a+sweep-0.015,a+0.015,true);
    ctx.closePath();ctx.fillStyle=it.color;ctx.fill();
    a+=sweep;
  });
  ctx.fillStyle=cssVar("--ink");ctx.textAlign="center";
  ctx.font="800 19px Pretendard,sans-serif";ctx.fillText(fmtNum(total)+"만",cx,cy+1);
  ctx.fillStyle=cssVar("--muted");ctx.font="11.5px Pretendard,sans-serif";ctx.fillText("총 지출(샘플)",cx,cy+20);
}
function drawSpark(canvas,data,color){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const W=canvas.clientWidth||110,H=canvas.clientHeight||38;
  canvas.width=W*dpr;canvas.height=H*dpr;
  const ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
  const min=Math.min.apply(null,data),max=Math.max.apply(null,data),range=(max-min)||1;
  const X=i=>3+(W-6)*i/(data.length-1),Y=v=>H-4-(H-10)*(v-min)/range;
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,color+"4d");g.addColorStop(1,color+"05");
  ctx.beginPath();data.forEach(function(v,i){i?ctx.lineTo(X(i),Y(v)):ctx.moveTo(X(i),Y(v));});
  ctx.lineTo(X(data.length-1),H);ctx.lineTo(X(0),H);ctx.closePath();ctx.fillStyle=g;ctx.fill();
  ctx.beginPath();ctx.arc(X(data.length-1),Y(data[data.length-1]),3,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();data.forEach(function(v,i){i?ctx.lineTo(X(i),Y(v)):ctx.moveTo(X(i),Y(v));});
  ctx.strokeStyle=color;ctx.lineWidth=2;ctx.lineJoin="round";ctx.stroke();
}

/* ---------------- 지구본 (Three.js, 실패 시 2D 폴백) ---------------- */
let globeState=null;
function latLonToVec3(THREE,lat,lon,r){
  const phi=(90-lat)*Math.PI/180,theta=(lon+180)*Math.PI/180;
  return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));
}
async function initGlobe(wrap){
  stopGlobe();
  let THREE;
  try{THREE=await import("three");}
  catch(e){globeFallback(wrap);return;}
  if(!document.body.contains(wrap))return;
  try{
    const w=wrap.clientWidth,h=wrap.clientHeight;
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.setSize(w,h);
    wrap.appendChild(renderer.domElement);
    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(42,w/h,0.1,100);camera.position.z=3.85;
    const globe=new THREE.Group();globe.rotation.z=0.18;scene.add(globe);
    const R=1.18;
    const core=new THREE.Mesh(new THREE.SphereGeometry(R*0.985,48,48),
      new THREE.MeshBasicMaterial({color:0x0d7fd6}));
    globe.add(core);
    /* 대륙 점 */
    const pts=[];
    for(let lat=-58;lat<=82;lat+=1.15){
      const step=1.15/Math.max(0.28,Math.cos(lat*Math.PI/180));
      for(let lon=-180;lon<180;lon+=step){
        if(isLand(lon,lat)){const v=latLonToVec3(THREE,lat,lon,R);pts.push(v.x,v.y,v.z);}
      }
    }
    const dotGeo=new THREE.BufferGeometry();
    dotGeo.setAttribute("position",new THREE.Float32BufferAttribute(pts,3));
    const dotCanvas=document.createElement("canvas");dotCanvas.width=dotCanvas.height=32;
    const dctx=dotCanvas.getContext("2d");
    const grad=dctx.createRadialGradient(16,16,0,16,16,16);
    grad.addColorStop(0,"rgba(255,255,255,1)");grad.addColorStop(0.7,"rgba(255,255,255,.95)");grad.addColorStop(1,"rgba(255,255,255,0)");
    dctx.fillStyle=grad;dctx.fillRect(0,0,32,32);
    const dots=new THREE.Points(dotGeo,new THREE.PointsMaterial({
      size:0.052,map:new THREE.CanvasTexture(dotCanvas),color:0xffffff,
      transparent:true,opacity:0.95,depthWrite:false}));
    globe.add(dots);
    /* 대기 글로우 */
    const glow=new THREE.Mesh(new THREE.SphereGeometry(R*1.14,48,48),new THREE.ShaderMaterial({
      vertexShader:"varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:"varying vec3 vN;void main(){float i=pow(0.72-dot(vN,vec3(0.0,0.0,1.0)),2.4);gl_FragColor=vec4(0.35,0.65,1.0,1.0)*i*0.55;}",
      blending:THREE.AdditiveBlending,side:THREE.BackSide,transparent:true,depthWrite:false}));
    scene.add(glow);
    /* 도시 마커 + 배송 호 */
    const cityVec=DATA.cities.map(c=>latLonToVec3(THREE,c.lat,c.lon,R));
    cityVec.forEach(function(v,i){
      const m=new THREE.Mesh(new THREE.SphereGeometry(0.024,12,12),
        new THREE.MeshBasicMaterial({color:new THREE.Color(PALETTE[i%PALETTE.length])}));
      m.position.copy(v);globe.add(m);
    });
    const pulses=[];
    DATA.routes.forEach(function(r,i){
      const a=cityVec[r[0]],b=cityVec[r[1]];
      const dist=a.angleTo(b);
      const curvePts=[];
      for(let t=0;t<=48;t++){
        const p=a.clone().lerp(b,t/48).normalize().multiplyScalar(R*(1+Math.sin(t/48*Math.PI)*dist*0.1));
        curvePts.push(p);
      }
      const curve=new THREE.CatmullRomCurve3(curvePts);
      const geo=new THREE.BufferGeometry().setFromPoints(curvePts);
      const line=new THREE.Line(geo,new THREE.LineBasicMaterial({
        color:new THREE.Color(PALETTE[i%PALETTE.length]),transparent:true,opacity:0}));
      globe.add(line);
      const pulse=new THREE.Mesh(new THREE.SphereGeometry(0.013,10,10),
        new THREE.MeshBasicMaterial({color:0xffffff}));
      globe.add(pulse);
      pulses.push({curve:curve,mesh:pulse,offset:(i*0.137)%1,speed:0.10+ (i%5)*0.018});
    });
    globe.rotation.y=-0.55; /* 릴스처럼 아메리카·아프리카 쪽부터 */
    let dragging=false,lastX=0,vel=0.0016;
    const el=renderer.domElement;
    el.style.touchAction="pan-y";el.style.cursor="grab";
    el.addEventListener("pointerdown",function(e){dragging=true;lastX=e.clientX;el.setPointerCapture(e.pointerId);});
    el.addEventListener("pointermove",function(e){
      if(!dragging)return;
      const dx=e.clientX-lastX;lastX=e.clientX;
      globe.rotation.y+=dx*0.006;vel=dx*0.0006;
    });
    ["pointerup","pointercancel"].forEach(ev=>el.addEventListener(ev,function(){dragging=false;}));
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock=new THREE.Clock();
    let raf=0,alive=true;
    function tick(){
      if(!alive)return;
      raf=requestAnimationFrame(tick);
      const t=clock.getElapsedTime();
      if(!dragging&&!reduced){vel+=(0.0016-vel)*0.02;globe.rotation.y+=vel;}
      pulses.forEach(function(p){
        const u=reduced?p.offset:(t*p.speed+p.offset)%1;
        p.mesh.position.copy(p.curve.getPoint(u));
      });
      renderer.render(scene,camera);
    }
    tick();
    globeState={stop:function(){alive=false;cancelAnimationFrame(raf);renderer.dispose();}};
  }catch(e){globeFallback(wrap);}
}
function stopGlobe(){if(globeState){globeState.stop();globeState=null;}}
function globeFallback(wrap){
  const div=document.createElement("div");div.className="globe-fallback";
  div.textContent="지구본을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.";
  wrap.appendChild(div);
}

/* ---------------- 배송 지도 (점 대륙 + 허브 아크, 릴스 Orders) ---------------- */
let mapState=null;
function initMap(canvas){
  stopMap();
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf=0,alive=true,start=performance.now();
  function proj(lon,lat,w,h){return [(lon+180)/360*w,(88-lat)/150*h];}
  const hubs=[{i:8,color:"#0b84e6",label:"Louisville",num:"2,180"},{i:6,color:"#e84393",label:"Rotterdam",num:"1,560"},{i:3,color:"#f59e0b",label:"Singapore",num:"1,450"}];
  function frame(now){
    if(!alive)return;
    if(!reduced)raf=requestAnimationFrame(frame);
    const wrap=canvas.parentElement,w=wrap.clientWidth,h=wrap.clientHeight;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*dpr)){canvas.width=w*dpr;canvas.height=h*dpr;}
    const ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const dark=document.documentElement.dataset.theme==="dark";
    /* 점으로 찍은 대륙 */
    ctx.fillStyle=dark?"rgba(150,170,195,.4)":"rgba(120,135,155,.42)";
    const step=5.5;
    for(let x=step/2;x<w;x+=step)for(let y=step/2;y<h;y+=step){
      const lon=x/w*360-180,lat=88-y/h*150;
      if(isLand(lon,lat)){ctx.beginPath();ctx.arc(x,y,1.15,0,Math.PI*2);ctx.fill();}
    }
    const t=reduced?0.35:((now-start)/9000)%1;
    DATA.routes.forEach(function(r,i){
      const a=DATA.cities[r[0]],b=DATA.cities[r[1]];
      const pa=proj(a.lon,a.lat,w,h),pb=proj(b.lon,b.lat,w,h);
      if(Math.abs(pa[0]-pb[0])>w*0.62)return;
      const hub=hubs.find(hh=>hh.i===r[0]||hh.i===r[1]);
      const color=hub?hub.color:PALETTE[i%PALETTE.length];
      const mx=(pa[0]+pb[0])/2,my=Math.min(pa[1],pb[1])-Math.hypot(pb[0]-pa[0],pb[1]-pa[1])*0.24-10;
      ctx.beginPath();ctx.moveTo(pa[0],pa[1]);ctx.quadraticCurveTo(mx,my,pb[0],pb[1]);
      ctx.strokeStyle=color;ctx.globalAlpha=0.8;ctx.lineWidth=1.7;ctx.stroke();ctx.globalAlpha=1;
      const u=(t+i*0.137)%1;
      const x=(1-u)*(1-u)*pa[0]+2*(1-u)*u*mx+u*u*pb[0];
      const y=(1-u)*(1-u)*pa[1]+2*(1-u)*u*my+u*u*pb[1];
      ctx.beginPath();ctx.arc(x,y,3.2,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      ctx.strokeStyle=dark?"#0f1824":"#fff";ctx.lineWidth=1.6;ctx.stroke();
    });
    DATA.cities.forEach(function(c,i){
      const p=proj(c.lon,c.lat,w,h);
      ctx.beginPath();if(ctx.roundRect)ctx.roundRect(p[0]-3.4,p[1]-3.4,6.8,6.8,2);else ctx.rect(p[0]-3.4,p[1]-3.4,6.8,6.8);
      ctx.fillStyle=PALETTE[i%PALETTE.length];ctx.fill();
      ctx.strokeStyle=dark?"#0f1824":"#fff";ctx.lineWidth=1.4;ctx.stroke();
    });
    /* 허브 라벨 알약 */
    ctx.font="700 11.5px Inter,Pretendard,sans-serif";
    hubs.forEach(function(hub){
      const c=DATA.cities[hub.i],p=proj(c.lon,c.lat,w,h);
      const text=hub.label+" "+hub.num;
      const tw=ctx.measureText(text).width+18;
      const x=Math.min(Math.max(p[0]-tw/2,4),w-tw-4),y=Math.max(p[1]-30,4);
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(x,y,tw,21,10);else ctx.rect(x,y,tw,21);
      ctx.fillStyle=dark?"rgba(24,36,51,.92)":"rgba(255,255,255,.94)";ctx.fill();
      ctx.strokeStyle=dark?"rgba(255,255,255,.14)":"rgba(31,45,71,.12)";ctx.lineWidth=1;ctx.stroke();
      ctx.fillStyle=dark?"#eef3f9":"#141a22";ctx.textAlign="center";ctx.fillText(text,x+tw/2,y+14.5);
      ctx.beginPath();ctx.arc(p[0],p[1],5.5,0,Math.PI*2);ctx.fillStyle=hub.color;ctx.fill();
      ctx.strokeStyle=dark?"#0f1824":"#fff";ctx.lineWidth=2;ctx.stroke();
    });
  }
  raf=requestAnimationFrame(frame);
  mapState={stop:function(){alive=false;cancelAnimationFrame(raf);}};
}
function stopMap(){if(mapState){mapState.stop();mapState=null;}}

/* ---------------- 추가 차트 (릴스 화면 구성) ---------------- */
function smoothPath(ctx,pts){
  ctx.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length-1;i++){
    const mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;
    ctx.quadraticCurveTo(pts[i][0],pts[i][1],mx,my);
  }
  ctx.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
}
/* Marketing 하단: 채널 스트림그래프 */
function drawStream(canvas){
  const s=setupCanvas(canvas,190),ctx=s.ctx,w=s.w,h=s.h;
  const series=[
    {color:"#0b84e6",data:[30,32,34,38,44,52,58,60,57,62,66,70]},
    {color:"#e84393",data:[22,24,23,26,28,30,34,36,38,37,40,42]},
    {color:"#0aa5a0",data:[16,17,18,17,19,20,21,22,21,23,24,25]},
    {color:"#f59e0b",data:[10,11,10,12,12,13,13,14,15,14,15,16]},
    {color:"#8b5cf6",data:[7,7,8,8,9,9,10,10,11,11,12,12]},
    {color:"#12a150",data:[5,6,6,7,7,8,8,9,9,10,10,11]}
  ];
  const totals=series[0].data.map((_,i)=>series.reduce((a,sr)=>a+sr.data[i],0));
  const max=Math.max.apply(null,totals)*1.06;
  const X=i=>2+(w-4)*i/11;
  let base=series[0].data.map(()=>0);
  series.forEach(function(sr){
    const top=sr.data.map((v,i)=>base[i]+v);
    ctx.beginPath();
    smoothPath(ctx,top.map((v,i)=>[X(i),h-2-(h-12)*v/max]));
    const rev=base.map((v,i)=>[X(11-i),h-2-(h-12)*base[11-i]/max]);
    rev.forEach(function(p){ctx.lineTo(p[0],p[1]);});
    ctx.closePath();ctx.fillStyle=sr.color;ctx.fill();
    base=top;
  });
}
/* Marketing: 캠페인 버블 */
function drawBubbles(canvas){
  const s=setupCanvas(canvas,190),ctx=s.ctx,w=s.w,h=s.h;
  ctx.strokeStyle=cssVar("--line");ctx.fillStyle=cssVar("--muted");
  ctx.font="11px Inter,Pretendard,sans-serif";ctx.textAlign="left";
  [2,5,8].forEach(function(v){
    const y=h-24-(h-52)*(v-1)/8;
    ctx.beginPath();ctx.moveTo(34,y);ctx.lineTo(w-8,y);ctx.stroke();
    ctx.fillText(v+"×",8,y+4);
  });
  const bubbles=[
    {label:"Newsletter",x:.16,y:.88,r:15,color:"#f59e0b"},
    {label:"Retargeting",x:.36,y:.56,r:19,color:"#8b5cf6"},
    {label:"Search",x:.46,y:.36,r:17,color:"#0aa5a0"},
    {label:"Black Friday",x:.78,y:.48,r:27,color:"#0b84e6"},
    {label:"Creators",x:.52,y:.14,r:15,color:"#e84393"}
  ];
  bubbles.forEach(function(b){
    const x=40+(w-70)*b.x,y=h-24-(h-52)*b.y;
    const g=ctx.createRadialGradient(x-b.r*.35,y-b.r*.4,b.r*.15,x,y,b.r);
    g.addColorStop(0,"#ffffffcc");g.addColorStop(.35,b.color);g.addColorStop(1,b.color);
    ctx.beginPath();ctx.arc(x,y,b.r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
    ctx.fillStyle=cssVar("--ink");ctx.font="650 11.5px Inter,Pretendard,sans-serif";
    ctx.textAlign="center";ctx.fillText(b.label,x+(b.label==="Newsletter"?b.r+36:b.label==="Search"?-b.r-18:b.label==="Creators"?b.r+30:0),y+(b.label==="Black Friday"?b.r+16:b.label==="Creators"?4:b.label==="Retargeting"?-b.r-8:-b.r-7));
  });
}
/* Reports: 매출 전망 (실적선 + 예상 콘) */
function drawForecast(canvas){
  const s=setupCanvas(canvas,252),ctx=s.ctx,w=s.w,h=s.h;
  const pad={l:48,r:16,t:26,b:28};
  const actual=[1.02,.96,1.05,1.18,1.34,1.52,1.74,1.95,2.16,2.38];
  const expected=[2.38,2.55,2.72,2.9,3.08,3.26,3.42];
  const labels=["Jan","Mar","May","Jul","Sep","Nov","Jan","Mar","May"];
  const max=3.9,iw=w-pad.l-pad.r,ih=h-pad.t-pad.b;
  const X=i=>pad.l+iw*i/16,Y=v=>pad.t+ih*(1-v/max);
  ctx.font="11px Inter,Pretendard,sans-serif";
  [0.5,1.5,2.5,3.5].forEach(function(v){
    ctx.strokeStyle=cssVar("--line");ctx.beginPath();
    ctx.moveTo(pad.l,Y(v));ctx.lineTo(w-pad.r,Y(v));ctx.stroke();
    ctx.fillStyle=cssVar("--muted");ctx.textAlign="right";
    ctx.fillText("$"+v.toFixed(1)+"M",pad.l-8,Y(v)+4);
  });
  ctx.textAlign="center";ctx.fillStyle=cssVar("--muted");
  labels.forEach(function(l,i){ctx.fillText(l,X(i*2),h-8);});
  /* 예상 콘 */
  ctx.beginPath();
  expected.forEach(function(v,i){
    const spread=0.04+i*0.075;
    const x=X(9+i),y=Y(v+spread);
    i?ctx.lineTo(x,y):ctx.moveTo(x,y);
  });
  for(let i=expected.length-1;i>=0;i--){
    ctx.lineTo(X(9+i),Y(expected[i]-(0.04+i*0.075)));
  }
  ctx.closePath();
  const cg=ctx.createLinearGradient(pad.l,0,w-pad.r,0);
  cg.addColorStop(0,"rgba(232,67,147,.16)");cg.addColorStop(1,"rgba(245,158,11,.34)");
  ctx.fillStyle=cg;ctx.fill();
  /* 실적 면+선 */
  ctx.beginPath();
  smoothPath(ctx,actual.map((v,i)=>[X(i),Y(v)]));
  ctx.lineTo(X(9),h-pad.b);ctx.lineTo(X(0),h-pad.b);ctx.closePath();
  const ag=ctx.createLinearGradient(0,pad.t,0,h-pad.b);
  ag.addColorStop(0,"rgba(11,132,230,.30)");ag.addColorStop(1,"rgba(11,132,230,.02)");
  ctx.fillStyle=ag;ctx.fill();
  ctx.beginPath();smoothPath(ctx,actual.map((v,i)=>[X(i),Y(v)]));
  ctx.strokeStyle="#0b84e6";ctx.lineWidth=2.6;ctx.lineCap="round";ctx.stroke();
  /* 예상 점선 */
  ctx.beginPath();smoothPath(ctx,expected.map((v,i)=>[X(9+i),Y(v)]));
  ctx.strokeStyle="#e84393";ctx.lineWidth=2.4;ctx.setLineDash([1,6]);ctx.lineCap="round";ctx.stroke();
  ctx.setLineDash([]);
  /* Today 선 + 점 */
  ctx.strokeStyle=cssVar("--faint");ctx.setLineDash([3,4]);ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(X(9),pad.t-8);ctx.lineTo(X(9),h-pad.b);ctx.stroke();ctx.setLineDash([]);
  ctx.beginPath();ctx.arc(X(9),Y(2.38),5.5,0,Math.PI*2);
  ctx.fillStyle="#0b84e6";ctx.fill();
  ctx.strokeStyle=cssVar("--card-hi");ctx.lineWidth=2.4;ctx.stroke();
  ctx.fillStyle=cssVar("--muted");ctx.font="650 11px Inter,Pretendard,sans-serif";
  ctx.beginPath();if(ctx.roundRect)ctx.roundRect(X(9)-24,pad.t-26,48,19,9);else ctx.rect(X(9)-24,pad.t-26,48,19);
  ctx.fillStyle=cssVar("--card-hi");ctx.fill();ctx.strokeStyle=cssVar("--line");ctx.lineWidth=1;ctx.stroke();
  ctx.fillStyle=cssVar("--muted");ctx.fillText("Today",X(9),pad.t-13);
  /* Nov 툴팁 (릴스) */
  const tx=Math.max(pad.l+4,X(9)-168),ty=Y(2.38)-58;
  ctx.beginPath();if(ctx.roundRect)ctx.roundRect(tx,ty,150,52,12);else ctx.rect(tx,ty,150,52);
  ctx.fillStyle=cssVar("--card-hi");ctx.shadowColor="rgba(31,45,71,.18)";ctx.shadowBlur=14;ctx.fill();ctx.shadowBlur=0;
  ctx.strokeStyle=cssVar("--line");ctx.stroke();
  ctx.textAlign="left";ctx.fillStyle=cssVar("--ink");ctx.font="700 12px Inter,Pretendard,sans-serif";
  ctx.fillText("Nov",tx+14,ty+20);
  ctx.beginPath();ctx.arc(tx+18,ty+38,4,0,Math.PI*2);ctx.fillStyle="#0b84e6";ctx.fill();
  ctx.fillStyle=cssVar("--muted");ctx.font="600 11.5px Inter,Pretendard,sans-serif";ctx.fillText("Revenue",tx+28,ty+42);
  ctx.fillStyle=cssVar("--ink");ctx.font="800 12.5px Inter,Pretendard,sans-serif";ctx.textAlign="right";ctx.fillText("$2.4M",tx+136,ty+42);ctx.textAlign="center";
}
/* Reports: 연간 목표 틱 게이지 */
function drawGauge(canvas){
  const s=setupCanvas(canvas,212),ctx=s.ctx,w=s.w,h=s.h;
  const cx=w/2,cy=h/2+4,R=Math.min(w,h)/2-16;
  const start=Math.PI*0.75,sweep=Math.PI*1.5,pct=0.87;
  const cols=["#e5484d","#f59e0b","#0aa5a0","#0b84e6","#8b5cf6","#12a150"];
  for(let i=0;i<48;i++){
    const a=start+sweep*i/47;
    const on=i/47<=pct;
    ctx.strokeStyle=on?cols[Math.min(cols.length-1,Math.floor(i/47*cols.length))]:cssVar("--line");
    ctx.lineWidth=3.4;ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(cx+Math.cos(a)*(R-7),cy+Math.sin(a)*(R-7));
    ctx.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);
    ctx.stroke();
  }
  ctx.beginPath();ctx.arc(cx,cy,R-26,start,start+sweep*pct);
  const gg=ctx.createLinearGradient(cx-R,cy,cx+R,cy);
  gg.addColorStop(0,"#0aa5a0");gg.addColorStop(.5,"#0b84e6");gg.addColorStop(1,"#8b5cf6");
  ctx.strokeStyle=gg;ctx.lineWidth=10;ctx.lineCap="round";ctx.stroke();
  ctx.beginPath();ctx.arc(cx,cy,R-26,start+sweep*pct,start+sweep);
  ctx.strokeStyle=cssVar("--line");ctx.stroke();
  ctx.beginPath();ctx.arc(cx,cy,R-38,0,Math.PI*2);
  ctx.fillStyle=cssVar("--card-hi");ctx.shadowColor="rgba(31,45,71,.14)";ctx.shadowBlur=16;ctx.fill();ctx.shadowBlur=0;
  ctx.textAlign="center";
  ctx.fillStyle=cssVar("--ink");ctx.font="800 34px Inter,Pretendard,sans-serif";
  ctx.fillText("87%",cx,cy+4);
  ctx.fillStyle=cssVar("--muted");ctx.font="600 12.5px Inter,Pretendard,sans-serif";
  ctx.fillText("$17.43M",cx,cy+26);
}
/* Reports: 팀 레이더 */
function drawRadar(canvas){
  const s=setupCanvas(canvas,212),ctx=s.ctx,w=s.w,h=s.h;
  const cx=w/2,cy=h/2+2,R=Math.min(w,h)/2-34;
  const axes=["Growth","Revenue","Retention","Support","Delivery","Product"];
  const now=[.92,.88,.8,.86,.78,.84],prev=[.8,.76,.72,.74,.7,.75];
  function pt(i,v){
    const a=-Math.PI/2+i*Math.PI/3;
    return [cx+Math.cos(a)*R*v,cy+Math.sin(a)*R*v];
  }
  for(let ring=1;ring<=4;ring++){
    ctx.beginPath();
    for(let i=0;i<6;i++){const p=pt(i,ring/4);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}
    ctx.closePath();ctx.strokeStyle=cssVar("--line");ctx.lineWidth=1;ctx.stroke();
  }
  ctx.font="600 11px Inter,Pretendard,sans-serif";ctx.fillStyle=cssVar("--muted");ctx.textAlign="center";
  axes.forEach(function(l,i){
    const p=pt(i,1.22);ctx.fillText(l,p[0],p[1]+4);
    const q=pt(i,1);
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(q[0],q[1]);
    ctx.strokeStyle=cssVar("--line");ctx.stroke();
  });
  function poly(vals,fill,stroke,dash){
    ctx.beginPath();
    vals.forEach(function(v,i){const p=pt(i,v);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);});
    ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.setLineDash(dash||[]);ctx.stroke();ctx.setLineDash([]);
  }
  poly(prev,null,"#f59e0b",[4,4]);
  poly(now,"rgba(139,92,246,.42)","#8b5cf6");
  now.forEach(function(v,i){
    const p=pt(i,v);
    ctx.beginPath();ctx.arc(p[0],p[1],3.6,0,Math.PI*2);
    ctx.fillStyle="#fff";ctx.fill();ctx.strokeStyle="#8b5cf6";ctx.lineWidth=2;ctx.stroke();
  });
}
/* Orders: 시간대 방사형 막대 */
function drawHourRadial(canvas){
  const s=setupCanvas(canvas,252),ctx=s.ctx,w=s.w,h=s.h;
  const cx=w/2,cy=h/2,R=Math.min(w,h)/2-30;
  ctx.beginPath();ctx.arc(cx,cy,R+8,0,Math.PI*2);ctx.fillStyle=cssVar("--inner2");ctx.fill();
  ctx.strokeStyle=cssVar("--line");ctx.lineWidth=1;ctx.stroke();
  const vals=[3,2,1.5,1,1,2,4,6,8,9,10,11,12,11,10,11,13,15,17,20,16,12,8,5];
  const max=20;
  const cols=["#8b5cf6","#e84393","#f59e0b","#0aa5a0"];
  vals.forEach(function(v,i){
    const a=-Math.PI/2+i/24*Math.PI*2;
    const r1=R*0.50,r2=r1+(R-r1)*v/max;
    ctx.strokeStyle=cols[Math.floor(i/6)%4];ctx.lineWidth=Math.max(6,R*0.09);ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);
    ctx.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);
    ctx.stroke();
  });
  ctx.textAlign="center";
  ctx.fillStyle=cssVar("--muted");ctx.font="600 11.5px Inter,Pretendard,sans-serif";
  ctx.fillText("Peak hour",cx,cy-16);
  ctx.fillStyle=cssVar("--ink");ctx.font="800 25px Inter,Pretendard,sans-serif";
  ctx.fillText("8 pm",cx,cy+12);
  ctx.fillStyle=cssVar("--muted");ctx.font="600 11.5px Inter,Pretendard,sans-serif";
  ctx.fillText("14 orders",cx,cy+30);
  ctx.font="600 11px Inter,Pretendard,sans-serif";
  ctx.fillText("0",cx,cy-R-8);ctx.fillText("6",cx+R+12,cy+4);
  ctx.fillText("12",cx,cy+R+18);ctx.fillText("18",cx-R-12,cy+4);
}
/* Orders: 생키 흐름 */
function drawSankey(canvas){
  const s=setupCanvas(canvas,196),ctx=s.ctx,w=s.w,h=s.h;
  const left=[{label:"Buds 2,410",v:2410,color:"#0b84e6"},{label:"Orb 1,180",v:1180,color:"#0aa5a0"},{label:"Ring",v:960,color:"#e84393"},{label:"Lens",v:640,color:"#f59e0b"}];
  const mid=[{label:"Louisville 2,180",v:2180,color:"#0b84e6"},{label:"Rotterdam 1,560",v:1560,color:"#e84393"},{label:"Singapore 1,450",v:1450,color:"#12a150"}];
  const right=[{label:"Delivered 4,180",v:4180,color:"#12a150"},{label:"In transit 612",v:612,color:"#f59e0b"},{label:"Preparing 398",v:398,color:"#8b5cf6"}];
  const total=5190,top=14,avail=h-30,gap=7;
  function layout(items){
    let y=top;const scale=(avail-gap*(items.length-1))/total;
    return items.map(function(it){
      const hh=Math.max(10,it.v*scale);const o={y:y,h:hh};y+=hh+gap;return o;
    });
  }
  const L=layout(left),M=layout(mid),Rr=layout(right);
  const x1=72,x2=w*0.46,x3=w-128,bw=9;
  function flow(xa,ya,ha,xb,yb,hb,color){
    ctx.beginPath();
    ctx.moveTo(xa,ya);
    ctx.bezierCurveTo(xa+(xb-xa)*.45,ya,xb-(xb-xa)*.45,yb,xb,yb);
    ctx.lineTo(xb,yb+hb);
    ctx.bezierCurveTo(xb-(xb-xa)*.45,yb+hb,xa+(xb-xa)*.45,ya+ha,xa,ya+ha);
    ctx.closePath();ctx.fillStyle=color+"55";ctx.fill();
  }
  const splits1=[[0,.62],[0,.38],[1,.55],[1,.45]];
  let mOff=M.map(()=>0),lOff=L.map(()=>0);
  left.forEach(function(it,i){
    mid.forEach(function(m,j){
      const share=[[.55,.25,.2],[.3,.45,.25],[.25,.3,.45],[.4,.3,.3]][i][j];
      const fh=L[i].h*share;
      flow(x1+bw,L[i].y+lOff[i],fh,x2,M[j].y+mOff[j],fh,it.color);
      lOff[i]+=fh;mOff[j]+=fh*(M[j].h/ (M[j].h)) ;
    });
  });
  let rOff=Rr.map(()=>0);mOff=M.map(()=>0);
  mid.forEach(function(m,j){
    right.forEach(function(r,k){
      const share=[[.84,.1,.06],[.78,.14,.08],[.8,.12,.08]][j][k];
      const fh=M[j].h*share;
      flow(x2+bw,M[j].y+mOff[j],fh,x3,Rr[k].y+rOff[k],fh,m.color);
      mOff[j]+=fh;rOff[k]+=fh;
    });
  });
  function bars(items,pos,x,align){
    items.forEach(function(it,i){
      ctx.fillStyle=it.color;
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(x,pos[i].y,bw,pos[i].h,3);else ctx.rect(x,pos[i].y,bw,pos[i].h);
      ctx.fill();
      ctx.fillStyle=cssVar("--ink");ctx.font="650 11.5px Inter,Pretendard,sans-serif";
      if(align==="left"){ctx.textAlign="right";ctx.fillText(it.label,x-8,pos[i].y+pos[i].h/2+4);}
      else{ctx.textAlign="left";ctx.fillText(it.label,x+bw+8,pos[i].y+pos[i].h/2+4);}
    });
  }
  bars(left,L,x1,"left");
  bars(mid,M,x2,"right");
  bars(right,Rr,x3,"right");
}
/* Orders: 배송 소요일 막대 */
function drawDelivery(canvas){
  const s=setupCanvas(canvas,196),ctx=s.ctx,w=s.w,h=s.h;
  const vals=[16,31,26,13,8,4,2];
  const labels=["1d","2d","3d","4d","5d","6d","7d+"];
  const pad={l:34,r:8,t:14,b:26},iw=w-pad.l-pad.r,ih=h-pad.t-pad.b;
  ctx.font="11px Inter,Pretendard,sans-serif";
  [15,30,45].forEach(function(v){
    const y=pad.t+ih*(1-v/48);
    ctx.strokeStyle=cssVar("--line");ctx.beginPath();
    ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();
    ctx.fillStyle=cssVar("--muted");ctx.textAlign="right";ctx.fillText(v+"%",pad.l-6,y+4);
  });
  const slot=iw/vals.length;
  vals.forEach(function(v,i){
    const bh=ih*v/48,x=pad.l+slot*i+slot*0.18,y=pad.t+ih-bh;
    ctx.fillStyle=cssVar("--inner");ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,pad.t,slot*0.64,ih,[6,6,2,2]);else ctx.rect(x,pad.t,slot*0.64,ih);
    ctx.fill();
    ctx.fillStyle=i<3?"#12a150":i<5?"#f59e0b":"#e5484d";
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,y,slot*0.64,bh,[6,6,2,2]);else ctx.rect(x,y,slot*0.64,bh);
    ctx.fill();
    ctx.fillStyle=cssVar("--muted");ctx.textAlign="center";
    ctx.fillText(labels[i],pad.l+slot*i+slot/2,h-8);
  });
}
/* Orders: 결제수단 동심 아크 */
function drawPayment(canvas){
  const s=setupCanvas(canvas,196),ctx=s.ctx,w=s.w,h=s.h;
  const cx=Math.min(w/2-72,104),cy=h/2;
  const items=[
    {label:"Cards",v:46,color:"#0b84e6"},{label:"Apple Pay",v:27,color:"#e84393"},
    {label:"UPI",v:16,color:"#0aa5a0"},{label:"Lens",v:11,color:"#f59e0b"}
  ];
  items.forEach(function(it,i){
    const r=70-i*16;
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
    ctx.strokeStyle=cssVar("--line");ctx.lineWidth=10;ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*it.v/100);
    ctx.strokeStyle=it.color;ctx.lineWidth=10;ctx.lineCap="round";ctx.stroke();
  });
  ctx.font="650 12px Inter,Pretendard,sans-serif";ctx.textAlign="left";
  items.forEach(function(it,i){
    const y=cy-42+i*28;
    ctx.beginPath();ctx.arc(cx+86,y-4,4.5,0,Math.PI*2);ctx.fillStyle=it.color;ctx.fill();
    ctx.fillStyle=cssVar("--muted");ctx.fillText(it.label,cx+98,y);
    ctx.fillStyle=cssVar("--ink");ctx.font="800 12.5px Inter,Pretendard,sans-serif";
    ctx.fillText(it.v+"%",cx+148,y);
    ctx.font="650 12px Inter,Pretendard,sans-serif";
  });
}

/* ---------------- 화면 렌더링 ---------------- */
const state={section:"home",theme:"light",userQ:"",userRole:"전체",orderStatus:"전체",
  productCat:"전체",homeMetric:"revenue",reports:DATA.reports.slice(),range:"Last 30 days"};
const NAV_ICONS={
  home:'<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 14.9c1.7.8 2.9 2.6 2.9 5.1"/>',
  finance:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18M7 15.5h4"/>',
  products:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  marketing:'<path d="M4 11v3l11 5V5L4 10z"/><path d="M7 14v5a2 2 0 0 0 4 0v-3.6"/><path d="M18.5 8.5a4.5 4.5 0 0 1 0 7"/>',
  reports:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 17v-4M13.5 17V10M17 17v-6"/>',
  orders:'<path d="M3 5h3l2.4 11h10.4l2-8H7"/><circle cx="10" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/>',
  messages:'<path d="M4 5h16v11H9l-5 4z"/>',
  support:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M5.5 5.5l4 4M14.5 14.5l4 4M18.5 5.5l-4 4M9.5 14.5l-4 4"/>',
  integrations:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  settings:'<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'
};
function navIcon(id){
  return '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+NAV_ICONS[id]+"</svg>";
}
function statusBadge(status){
  const map={"활성":"green","휴면":"amber","정지":"rose","결제 완료":"sky","배송 준비":"amber",
    "배송 중":"violet","배송 완료":"green","취소":"gray","진행 중":"green","종료":"gray",
    "관리자":"violet","VIP":"amber","판매자":"sky","일반 회원":"gray"};
  return '<span class="badge '+(map[status]||"gray")+'">'+esc(status)+"</span>";
}
function deltaPill(delta,suffix){
  const up=delta>=0;
  return '<span class="delta '+(up?"up":"down")+'">'+(up?"▲":"▼")+" "+Math.abs(delta)+(suffix||"%")+"</span>";
}

const KPI_ICONS={
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 5.9"/>',
 spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
 mega:'<path d="M4 11v3l11 5V5L4 10z"/><path d="M7 14v5a2 2 0 0 0 4 0v-3.6"/>',
 card:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18M7 15.5h4"/>',
 cart:'<path d="M3 5h3l2.4 11h10.4l2-8H7"/><circle cx="10" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 cube:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
 doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 17v-4M13.5 17V10M17 17v-6"/>',
 heart:'<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9z"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
 wallet:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M16 12.5h5v3h-5a1.5 1.5 0 0 1 0-3z"/>'
};
function kpiIcon(name){
  return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(KPI_ICONS[name]||KPI_ICONS.spark)+"</svg>";
}
function kpiCard(o){
  return '<section class="card kpi anim" style="--c:'+o.color+'">'+
    '<div class="kpi-top"><span class="kpi-icon">'+kpiIcon(o.icon)+"</span>"+deltaPill(o.delta,o.suffix)+"</div>"+
    '<div class="kpi-label">'+o.label+"</div>"+
    '<div class="kpi-value">'+o.value+"</div>"+
    '<div class="kpi-sub">'+o.sub+"</div>"+
    '<canvas class="spark" data-spark="'+o.id+'" aria-hidden="true"></canvas></section>';
}
function wideKpi(o){
  return '<section class="card kpi wide-kpi anim" style="--c:'+o.color+'">'+
    '<div class="kpi-top"><span class="kpi-icon">'+kpiIcon(o.icon)+"</span>"+
    '<span class="kpi-label">'+o.label+"</span>"+deltaPill(o.delta,o.suffix)+"</div>"+
    '<div class="wide-bottom"><div><div class="kpi-value">'+o.value+'</div><div class="kpi-sub">'+o.sub+"</div></div>"+
    '<canvas class="spark" data-spark="'+o.id+'" aria-hidden="true"></canvas></div></section>';
}
function drawSparks(app,defs){
  defs.forEach(function(o){
    const c=app.querySelector('[data-spark="'+o.id+'"]');
    if(c)drawSpark(c,o.spark,o.color);
  });
}
function cardHead(title,sub,right){
  return '<div class="card-head"><div><h2>'+title+'</h2><p class="card-sub">'+sub+"</p></div>"+
    (right||"")+"</div>";
}
const SPARKS={
  blue:[3,3.4,3.2,3.8,4.2,4.6,5.1,5.6,5.3,6,6.4,6.9],
  green:[2,2.3,2.6,2.5,3,3.4,3.7,4.1,4.4,4.8,5.2,5.6],
  pink:[2,2.6,2.4,3,3.5,3.3,3.9,4.4,4.2,4.9,5.4,5.9],
  orange:[6,5.7,5.9,5.4,5.1,4.8,4.5,4.2,3.9,3.6,3.3,3],
  teal:[2.4,2.8,3.1,3,3.5,3.9,4.2,4.6,5,5.3,5.7,6.1]
};

function renderHome(app){
  const kpis=[
    {id:"h-rev",icon:"wallet",color:"#0b84e6",label:"Revenue",value:"$2.41M",sub:"vs last month · 샘플",delta:12.4,spark:SPARKS.blue},
    {id:"h-ord",icon:"card",color:"#e84393",label:"Orders",value:"4,986",sub:"vs last month · 샘플",delta:14.2,spark:SPARKS.pink},
    {id:"h-vis",icon:"users",color:"#0aa5a0",label:"Visitors",value:"1.24M",sub:"vs last month · 샘플",delta:16.4,spark:SPARKS.teal},
    {id:"h-conv",icon:"spark",color:"#12a150",label:"Conversion",value:"2.54%",sub:"visitors who sign up · 샘플",delta:4.2,spark:SPARKS.green}
  ];
  const top=DATA.products.slice().sort((a,b)=>b.sold-a.sold).slice(0,5);
  const maxSold=top[0].sold;
  const topHtml=top.map(function(p,i){
    return '<div class="rank-item"><span class="rank-num">'+(i+1)+'</span><div class="grow"><strong>'+esc(p.name)+
      '</strong><div class="bar" style="--c:'+p.color+'"><i style="width:'+Math.round(p.sold/maxSold*100)+'%"></i></div></div>'+
      '<span class="bar-label">'+fmtNum(p.sold)+"개</span></div>";
  }).join("");
  const recent=DATA.orders.slice(0,5).map(function(o){
    return "<tr><td>"+esc(o.id)+"</td><td>"+esc(o.user)+"</td><td>"+esc(o.product)+"</td><td>"+fmtWon(o.amount)+"</td><td>"+statusBadge(o.status)+"</td></tr>";
  }).join("");
  app.innerHTML=
    '<div class="grid kpis">'+kpis.map(kpiCard).join("")+"</div>"+
    '<div class="grid home-mid mt">'+
      '<section class="card anim">'+cardHead("Revenue forecast","Last 12 months and the next six · 샘플",
        '<span class="legend"><span><i style="background:#0b84e6"></i>Actual</span><span><i style="background:#e84393"></i>Expected</span></span><span class="live-pill">$3.4M by May</span>')+
        '<div class="inner-panel"><canvas class="chart" id="homeForecast" aria-label="매출 전망 차트"></canvas></div></section>'+
      '<section class="card anim">'+cardHead("On the site right now","Visitors around the world · 샘플",
        '<span class="live-pill">3,482 live</span>')+
        '<div class="globe-wrap" id="globeWrap" style="height:252px"></div>'+
        '<div class="city-chips">'+
          [["서울",512],["런던",386],["뉴욕",341],["상파울루",263]].map(function(c,i){
            return '<div class="city-chip'+(i===0?" hot":"")+'"><small>'+c[0]+"</small><strong>"+c[1]+"</strong></div>";
          }).join("")+"</div></section>"+
    "</div>"+
    '<div class="grid home-bottom mt">'+
      '<section class="card anim">'+cardHead("Live shipments","Parcels on the busiest lanes · 샘플",
        '<span class="live-pill">149 delivered today</span>')+
        '<div class="inner-panel"><div class="map-wrap" style="height:262px"><canvas id="shipMap" aria-label="세계 배송 지도"></canvas></div></div></section>'+
      '<section class="card anim">'+cardHead("Top products","판매량 기준 상위 5개 · 샘플")+
        '<div class="rank-list">'+topHtml+"</div></section>"+
    "</div>"+
    '<section class="card anim mt">'+cardHead("Recent orders","주문 섹션에서 전체를 볼 수 있어요 · 샘플",
      '<button class="btn ghost" type="button" data-go="orders">주문 전체 보기</button>')+
      '<div class="table-wrap"><table><thead><tr><th>주문 번호</th><th>고객</th><th>상품</th><th>금액</th><th>상태</th></tr></thead><tbody>'+
      recent+"</tbody></table></div></section>";
  drawSparks(app,kpis);
  drawForecast(app.querySelector("#homeForecast"));
  initGlobe(app.querySelector("#globeWrap"));
  initMap(app.querySelector("#shipMap"));
}

function renderUsers(app){
  const rows=filterUsers(DATA.users,state.userQ,state.userRole);
  const kpis=[
    {id:"u-all",icon:"users",color:"#0b84e6",label:"Total users",value:"128,540",sub:"vs last month · 샘플",delta:9.8,spark:SPARKS.blue},
    {id:"u-new",icon:"spark",color:"#12a150",label:"New sign-ups",value:"8,214",sub:"last 30 days · 샘플",delta:18.1,spark:SPARKS.green},
    {id:"u-act",icon:"heart",color:"#e84393",label:"Active today",value:"12,406",sub:"right now · 샘플",delta:6.3,spark:SPARKS.pink},
    {id:"u-churn",icon:"chart",color:"#f59e0b",label:"Churn",value:"2.1%",sub:"vs last month · 샘플",delta:-0.4,suffix:" pt",spark:SPARKS.orange}
  ];
  const body=rows.map(function(u){
    return '<tr><td><div class="cell-user"><span class="avatar" style="--c:'+u.color+'">'+esc(u.name[0])+
      "</span><span><strong>"+esc(u.name)+"</strong><small>"+esc(u.email)+"</small></span></div></td>"+
      "<td>"+statusBadge(u.role)+"</td><td>"+fmtNum(u.orders)+"건</td><td>"+fmtWon(u.spent)+"</td><td>"+u.joined+
      "</td><td>"+statusBadge(u.status)+"</td></tr>";
  }).join("");
  app.innerHTML=
    '<div class="grid kpis">'+kpis.map(kpiCard).join("")+"</div>"+
    '<section class="card anim mt">'+cardHead("All users","전체 "+DATA.users.length+"명 · 샘플 데이터")+
    '<div class="toolbar"><label class="search"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'+
    '<input id="userSearch" type="search" placeholder="이름·이메일·역할 검색" value="'+esc(state.userQ)+'" aria-label="사용자 검색"></label>'+
    '<select class="filter" id="userRole" aria-label="역할 필터">'+
    ["전체"].concat(ROLES).map(r=>'<option'+(state.userRole===r?" selected":"")+">"+r+"</option>").join("")+"</select></div>"+
    (rows.length?'<div class="table-wrap"><table><thead><tr><th>사용자</th><th>역할</th><th>주문</th><th>총 구매액</th><th>가입일</th><th>상태</th></tr></thead><tbody>'+
      body+"</tbody></table></div>":'<div class="empty">검색 결과가 없어요. 다른 이름으로 찾아보세요.</div>')+"</section>";
  drawSparks(app,kpis);
  const input=app.querySelector("#userSearch");
  input.addEventListener("input",function(){
    state.userQ=input.value;const pos=input.selectionStart;render();
    const next=document.querySelector("#userSearch");next.focus();next.setSelectionRange(pos,pos);
  });
  app.querySelector("#userRole").addEventListener("change",function(e){state.userRole=e.target.value;render();});
}

function renderFinance(app){
  const totalRev=DATA.monthly.reduce((a,d)=>a+d.revenue,0);
  const totalExp=DATA.monthly.reduce((a,d)=>a+d.expense,0);
  const kpis=[
    {id:"f-rev",icon:"wallet",color:"#12a150",label:"Revenue (year)",value:fmtWon(totalRev*10000),sub:"전년 대비 · 샘플",delta:14.2,spark:SPARKS.green},
    {id:"f-exp",icon:"chart",color:"#e5484d",label:"Expenses (year)",value:fmtWon(totalExp*10000),sub:"전년 대비 · 샘플",delta:6.8,spark:SPARKS.pink},
    {id:"f-margin",icon:"spark",color:"#0b84e6",label:"Net margin",value:((totalRev-totalExp)/totalRev*100).toFixed(1)+"%",sub:"전년 대비 · 샘플",delta:2.4,suffix:" pt",spark:SPARKS.blue},
    {id:"f-cash",icon:"card",color:"#8b5cf6",label:"Cash on hand",value:"$4.86M",sub:"right now · 샘플",delta:8.9,spark:SPARKS.teal}
  ];
  const rows=DATA.monthly.map(function(d){
    return "<tr><td>"+d.month+"</td><td>"+fmtNum(d.revenue)+"만 원</td><td>"+fmtNum(d.expense)+
      "만 원</td><td>"+fmtNum(d.revenue-d.expense)+"만 원</td><td>"+fmtNum(d.orders)+"건</td></tr>";
  }).join("");
  app.innerHTML=
    '<div class="grid kpis">'+kpis.map(kpiCard).join("")+"</div>"+
    '<div class="grid cols-2 mt"><section class="card anim">'+
      cardHead("Money in, money out","월별 수입·지출 (만 원) · 샘플",
      '<span class="legend"><span><i style="background:#12a150"></i>수입</span><span><i style="background:#e5484d"></i>지출</span></span>')+
      '<div class="inner-panel"><canvas class="chart" id="finChart" aria-label="월별 수입 지출 막대 차트"></canvas></div></section>'+
      '<section class="card anim">'+cardHead("Where money goes","올해 누적 지출 구성 · 샘플")+
      '<div class="donut-wrap"><canvas id="finDonut" aria-label="지출 구성 도넛 차트"></canvas><div style="flex:1;min-width:170px">'+
      DATA.expenseBreakdown.map(function(e){
        return '<div class="stat-row"><span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+e.color+
          ';margin-right:7px"></i>'+e.label+"</span><strong>"+fmtNum(e.value)+"만 원</strong></div>";
      }).join("")+"</div></div></section></div>"+
    '<section class="card anim mt">'+cardHead("Monthly detail","샘플 데이터")+
      '<div class="table-wrap"><table><thead><tr><th>월</th><th>매출</th><th>지출</th><th>이익</th><th>주문</th></tr></thead><tbody>'+
      rows+"</tbody></table></div></section>";
  drawSparks(app,kpis);
  drawBarChart(app.querySelector("#finChart"),MONTHS,[
    {data:DATA.monthly.map(d=>d.revenue),color:"#12a150"},
    {data:DATA.monthly.map(d=>d.expense),color:"#e5484d"}
  ],{height:268,fmt:function(v){return fmtNum(v);}});
  drawDonut(app.querySelector("#finDonut"),DATA.expenseBreakdown);
}

function renderProducts(app){
  const cats=["전체"].concat(Array.from(new Set(DATA.products.map(p=>p.category))));
  const list=state.productCat==="전체"?DATA.products:DATA.products.filter(p=>p.category===state.productCat);
  const cards=list.map(function(p){
    const pct=Math.round(p.stock/p.stockMax*100);
    const stockBadge=p.stock<30?'<span class="badge rose">품절 임박</span>':p.stock<90?'<span class="badge amber">재고 주의</span>':'<span class="badge green">재고 충분</span>';
    return '<section class="card product anim" style="--c:'+p.color+'"><div class="thumb" aria-hidden="true">'+p.emoji+"</div>"+
      "<h3>"+esc(p.name)+'</h3><div class="meta">'+esc(p.category)+" · ★ "+p.rating.toFixed(1)+" · "+fmtNum(p.sold)+"개 판매</div>"+
      '<div class="price">'+fmtWon(p.price)+"</div>"+
      '<div class="bar" style="--c:'+p.color+'"><i style="width:'+pct+'%"></i></div>'+
      '<div class="meta" style="display:flex;justify-content:space-between;align-items:center;margin-top:7px"><span>재고 '+fmtNum(p.stock)+"개</span>"+stockBadge+"</div></section>";
  }).join("");
  app.innerHTML='<div class="toolbar anim"><div class="chips" role="tablist" aria-label="상품 분류">'+
    cats.map(c=>'<button type="button" class="chip'+(state.productCat===c?" active":"")+'" data-cat="'+esc(c)+'">'+esc(c)+"</button>").join("")+
    '</div><span class="bar-label">상품 '+list.length+"개 · 샘플 데이터</span></div>"+
    '<div class="grid product-grid">'+cards+"</div>";
  app.querySelectorAll("[data-cat]").forEach(function(b){
    b.addEventListener("click",function(){state.productCat=b.dataset.cat;render();});
  });
}

/* 릴스 Marketing 화면 배치: 2×2 KPI + 지구본 + 퍼널 / 스트림 + 버블 + 히트맵 */
function renderMarketing(app){
  const kpis=[
    {id:"m-vis",icon:"users",color:"#0b84e6",label:"Visitors",value:"1.24M",sub:"vs last month",delta:16.4,spark:SPARKS.blue},
    {id:"m-conv",icon:"spark",color:"#12a150",label:"Conversion",value:"2.54%",sub:"visitors who sign up",delta:4.2,spark:SPARKS.green},
    {id:"m-roas",icon:"mega",color:"#e84393",label:"Return on ads",value:"4.8×",sub:"per dollar spent",delta:11.9,spark:SPARKS.pink},
    {id:"m-cps",icon:"card",color:"#f59e0b",label:"Cost per sign-up",value:"$6.80",sub:"vs last month",delta:-7.3,spark:SPARKS.orange}
  ];
  const funnel=[
    {label:"Visited",num:"1.24M",sub:"all visitors",w:94,color:"linear-gradient(180deg,#1b97f0,#0776d6)",clip:"polygon(0 0,100% 0,93% 100%,7% 100%)"},
    {label:"Explored",num:"682.0K",sub:"55% of the last",w:82,color:"linear-gradient(180deg,#12b5ae,#078f8a)",clip:"polygon(0 0,100% 0,84% 100%,16% 100%)"},
    {label:"Started",num:"96.4K",sub:"14% of the last",w:54,color:"linear-gradient(180deg,#a678f7,#7c4dff)",clip:"polygon(0 0,100% 0,90% 100%,10% 100%)"},
    {label:"Signed up",num:"31.5K",sub:"33% of the last",w:40,color:"linear-gradient(180deg,#f062a7,#dd2f7e)",clip:"polygon(0 0,100% 0,90% 100%,10% 100%)"},
    {label:"Paid",num:"7.2K",sub:"23% of the last",w:25,color:"linear-gradient(180deg,#f7b733,#ef8f0a)",clip:"polygon(6% 0,94% 0,94% 100%,6% 100%)"}
  ];
  const funnelHtml=funnel.map(function(f){
    return '<div class="funnel-row"><span class="f-label">'+f.label+"</span>"+
      '<div class="funnel-bar" style="width:'+f.w+"%;background:"+f.color+";clip-path:"+f.clip+'"></div>'+
      '<span class="f-num"><strong>'+f.num+"</strong><small>"+f.sub+"</small></span></div>";
  }).join("");
  /* 게시 시간 히트맵 */
  const heatCols=["#bfe3e0","#8fd0d8","#5fb3e8","#0b84e6","#8b5cf6","#e84393","#f59e0b"];
  let heatCells="";
  for(let d=0;d<7;d++)for(let hh=0;hh<12;hh++){
    const v=Math.max(0,Math.min(6,Math.round(
      2.6+Math.sin(hh/2.1)*1.6+(d===3?1.6:d===4?1:0)+(hh>7?1.2:0)-Math.abs(hh-9)*.35)));
    heatCells+='<i style="background:'+heatCols[v]+'"'+(d===3&&hh===9?' class="peak"':"")+' title="샘플"></i>';
  }
  const rows=DATA.campaigns.map(function(c){
    return "<tr><td><strong>"+esc(c.name)+"</strong></td><td>"+esc(c.channel)+"</td><td>"+fmtWon(c.budget)+
      "</td><td>"+fmtWon(c.spent)+"</td><td>"+fmtNum(c.clicks)+"</td><td>"+c.conv.toFixed(1)+"%</td><td>"+statusBadge(c.status)+"</td></tr>";
  }).join("");
  app.innerHTML=
    '<div class="grid mkt-grid">'+
      kpiCard(kpis[0])+kpiCard(kpis[1])+
      '<section class="card anim globe-card">'+cardHead("On the site right now","Visitors around the world · 샘플",
        '<span class="live-pill">3,482 live</span>')+
        '<div class="globe-wrap" id="globeWrap"><span class="globe-label">São Paulo</span></div>'+
        '<div class="city-chips">'+
          [["London",386],["Bengaluru",412],["New York",341],["São Paulo",263]].map(function(c,i){
            return '<div class="city-chip'+(i===3?" hot":"")+'"><small>'+c[0]+"</small><strong>"+c[1]+"</strong></div>";
          }).join("")+"</div></section>"+
      '<section class="card anim funnel-card">'+cardHead("From visit to customer","Last 30 days · widths compressed · 샘플",
        '<span class="head-num">0.58% pay</span>')+
        '<div class="funnel">'+funnelHtml+"</div></section>"+
      kpiCard(kpis[2])+kpiCard(kpis[3])+
    "</div>"+
    '<div class="grid mkt-bottom mt">'+
      '<section class="card anim">'+cardHead("Where visitors come from","Per week, last 12 weeks · 샘플",
        '<span class="head-num">294K this week</span>')+
        '<div class="legend" style="margin-bottom:10px">'+
        [["Organic","#0b84e6"],["Social","#e84393"],["Search ads","#0aa5a0"],["Email","#f59e0b"],["Referral","#8b5cf6"],["Direct","#12a150"]]
          .map(c=>'<span><i style="background:'+c[1]+'"></i>'+c[0]+"</span>").join("")+"</div>"+
        '<div class="inner-panel" style="padding:10px"><canvas class="chart" id="streamChart" aria-label="채널별 유입 스트림 차트"></canvas></div></section>'+
      '<section class="card anim">'+cardHead("Campaigns","Spend, return and revenue · 샘플",
        '<span class="head-num">$214K</span>')+
        '<div class="inner-panel" style="padding:10px"><canvas class="chart" id="bubbleChart" aria-label="캠페인 버블 차트"></canvas></div></section>'+
      '<section class="card anim">'+cardHead("Best time to post","Engagement by day and hour · 샘플",
        '<span class="live-pill" style="color:var(--blue)">Thu, 7 pm</span>')+
        '<div class="heat-days"><div class="day-labels">'+
        ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>"<span>"+d+"</span>").join("")+
        '</div><div class="heat" style="grid-template-columns:repeat(12,1fr)">'+heatCells+"</div></div></section>"+
    "</div>"+
    '<section class="card anim mt">'+cardHead("Campaign detail","예산·클릭·전환 · 샘플 데이터")+
      '<div class="table-wrap"><table><thead><tr><th>캠페인</th><th>채널</th><th>예산</th><th>사용액</th><th>클릭</th><th>전환율</th><th>상태</th></tr></thead><tbody>'+
      rows+"</tbody></table></div></section>";
  drawSparks(app,kpis);
  initGlobe(app.querySelector("#globeWrap"));
  drawStream(app.querySelector("#streamChart"));
  drawBubbles(app.querySelector("#bubbleChart"));
}

/* 릴스 Reports 화면 배치: 전망 + 게이지 + 레이더 / 연간 히트맵 + 트리맵 / KPI 행 */
function renderReports(app){
  const kpis=[
    {id:"r-year",icon:"card",color:"#0b84e6",label:"This year",value:"$17.43M",sub:"vs last year · 샘플",delta:102.7,spark:SPARKS.blue},
    {id:"r-margin",icon:"spark",color:"#12a150",label:"Net margin",value:"29.3%",sub:"vs last year · 샘플",delta:4.2,suffix:" pt",spark:SPARKS.green},
    {id:"r-churn",icon:"users",color:"#e84393",label:"Churn",value:"2.1%",sub:"vs last year · 샘플",delta:-0.4,suffix:" pt",spark:SPARKS.pink},
    {id:"r-nps",icon:"cal",color:"#8b5cf6",label:"Promoter score",value:"62",sub:"vs last year · 샘플",delta:5.0,suffix:" pt",spark:SPARKS.teal}
  ];
  /* 52주 주문 히트맵 */
  const cols=["#cfe8e4","#8fd0d8","#5fb3e8","#0b84e6","#e84393","#f59e0b"];
  const r2=seeded(777);
  let cells="";
  for(let d=0;d<7;d++)for(let wk=0;wk<52;wk++){
    const base=wk/52*3.4+(d<5?0.8:-0.6)+r2()*1.7;
    const v=Math.max(0,Math.min(5,Math.floor(base)));
    cells+='<i style="background:'+cols[v]+';aspect-ratio:1" title="샘플"></i>';
  }
  const items=state.reports.map(function(r,i){
    return '<div class="report-item anim"><span class="avatar" style="--c:'+PALETTE[i%PALETTE.length]+';border-radius:12px">▤</span>'+
      '<div class="grow"><h3>'+esc(r.name)+"</h3><p>"+esc(r.desc)+" · "+r.date+" · "+esc(r.kind)+"</p></div>"+
      '<button class="btn ghost" type="button" data-csv="'+i+'">CSV 받기</button></div>';
  }).join("");
  app.innerHTML=
    '<div class="grid rep-top">'+
      '<section class="card anim forecast-card">'+cardHead("Revenue forecast","Last 12 months and the next six · 샘플",
        '<span class="legend"><span><i style="background:#0b84e6"></i>Actual</span><span><i style="background:#e84393"></i>Expected</span></span><span class="live-pill">$3.4M by May</span>')+
        '<div class="inner-panel"><canvas class="chart" id="forecastChart" aria-label="매출 전망 차트"></canvas></div></section>'+
      '<section class="card anim">'+cardHead("Year goal","$20.0M in 2026 · 샘플",
        '<span class="live-pill">On track</span>')+
        '<canvas class="chart" id="gaugeChart" aria-label="연간 목표 게이지"></canvas>'+
        '<div class="gauge-stats"><div class="gs"><small>Year will close at</small><strong>$20.04M</strong></div>'+
        '<div class="gs"><small>Still to earn</small><strong>$2.57M</strong></div></div></section>'+
      '<section class="card anim">'+cardHead("Team scorecard","Out of 100 · 샘플")+
        '<canvas class="chart" id="radarChart" aria-label="팀 점수 레이더 차트"></canvas>'+
        '<div class="legend" style="justify-content:center;margin-top:6px"><span><i style="background:#8b5cf6"></i>This quarter</span><span><i style="background:#f59e0b"></i>Last quarter</span></div></section>'+
    "</div>"+
    '<div class="grid rep-bottom mt">'+
      '<section class="card anim">'+cardHead("A year of orders","Every day of the last 52 weeks · 샘플",
        '<span class="legend">Quiet <i style="background:#cfe8e4"></i><i style="background:#5fb3e8"></i><i style="background:#0b84e6"></i><i style="background:#e84393"></i><i style="background:#f59e0b"></i> Busy</span>')+
        '<div class="year-months">'+["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map(m=>"<span>"+m+"</span>").join("")+'</div>'+'<div class="year-grid"><div class="yd"><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span><span></span></div>'+'<div class="heat" style="grid-template-columns:repeat(52,1fr);gap:2.5px">'+cells+'</div></div>'+
        '<div class="year-stats"><span>Orders in a year<strong>40,507</strong></span>'+
        '<span>Best day<strong>Nov 27 · 319</strong></span><span>Average day<strong>111</strong></span>'+
        '<span>Last 30 days<strong>166 a day</strong></span></div></section>'+
      '<section class="card anim">'+cardHead("What revenue is made of","November · devices and plans · 샘플",
        '<span class="head-num">$2.41M</span>')+
        '<div class="treemap">'+
          '<div class="tile" style="background:linear-gradient(145deg,#1b97f0,#0776d6)">Buds<small>$480K · 20%</small></div>'+
          '<div class="tile" style="background:linear-gradient(145deg,#f062a7,#dd2f7e)">Orb<small>$268K</small></div>'+
          '<div class="tile" style="background:linear-gradient(145deg,#a678f7,#7c4dff)">Team plan<small>$512K · 21%</small></div>'+
          '<div class="tile" style="background:linear-gradient(145deg,#12b5ae,#078f8a)">Ring<small>$412K · 17%</small></div>'+
          '<div class="tile" style="background:linear-gradient(145deg,#f7b733,#ef8f0a)">Lens<small>$287K</small></div>'+
          '<div class="tile" style="background:linear-gradient(145deg,#2fbf71,#0e8a4c)">Pro plan<small>$319K · 13%</small></div>'+
          '<div class="tile starter" style="background:linear-gradient(145deg,#159947,#0b7a3c)">Starter<small>$135K</small></div>'+
        "</div></section>"+
    "</div>"+
    '<div class="grid kpis mt">'+kpis.map(wideKpi).join("")+"</div>"+
    '<section class="card anim mt"><div class="card-head" style="margin:0"><div>'+
    "<h2>보고서 만들기</h2><p class=\"card-sub\">지금 요약 지표를 CSV 파일로 내려받을 수 있어요. 수치는 샘플 데이터예요.</p></div>"+
    '<button class="btn" type="button" id="newReport">새 보고서 생성</button></div></section>'+
    '<div class="report-list mt">'+items+"</div>";
  drawForecast(app.querySelector("#forecastChart"));
  drawGauge(app.querySelector("#gaugeChart"));
  drawRadar(app.querySelector("#radarChart"));
  drawSparks(app,kpis);
  function download(name){
    const blob=new Blob(["\ufeff"+reportCsv()],{type:"text/csv;charset=utf-8"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=name;a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  }
  app.querySelectorAll("[data-csv]").forEach(function(b){
    b.addEventListener("click",function(){download(state.reports[Number(b.dataset.csv)].name+".csv");});
  });
  app.querySelector("#newReport").addEventListener("click",function(){
    const now=new Date();
    state.reports.unshift({name:"요약 보고서 "+(state.reports.length+1),
      desc:"매출·주문·방문자·전환율 요약",
      date:now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0"),
      kind:"요약"});
    render();
  });
}

/* 릴스 Orders 화면 배치: KPI 4 + 배송 지도/시간대 / 생키 + 소요일 + 결제 */
function renderOrders(app){
  const kpis=[
    {id:"o-count",icon:"cart",color:"#0b84e6",label:"Orders",value:"4,986",sub:"vs last month",delta:14.2,spark:SPARKS.blue},
    {id:"o-value",icon:"card",color:"#e84393",label:"Order value",value:"$290.13",sub:"vs last month",delta:3.6,spark:SPARKS.pink},
    {id:"o-ontime",icon:"cal",color:"#12a150",label:"On time",value:"96.0%",sub:"within 5 days",delta:1.4,suffix:" pt",spark:SPARKS.green},
    {id:"o-transit",icon:"cube",color:"#0aa5a0",label:"In transit",value:"612",sub:"units right now",delta:6.8,spark:SPARKS.teal}
  ];
  const rows=filterOrders(DATA.orders,state.orderStatus);
  const body=rows.map(function(o){
    return "<tr><td><strong>"+esc(o.id)+"</strong></td><td>"+esc(o.user)+"</td><td>"+esc(o.product)+
      "</td><td>"+o.qty+"개</td><td>"+fmtWon(o.amount)+"</td><td>"+esc(o.city)+"</td><td>"+o.date+"</td><td>"+statusBadge(o.status)+"</td></tr>";
  }).join("");
  app.innerHTML=
    '<div class="grid kpis">'+kpis.map(wideKpi).join("")+"</div>"+
    '<div class="grid ord-mid mt">'+
      '<section class="card anim">'+cardHead("Live shipments","Parcels on the busiest lanes, from three warehouses · 샘플",
        '<span class="live-pill">149 delivered today</span>')+
        '<div class="inner-panel"><div class="map-wrap"><canvas id="shipMap" aria-label="세계 배송 지도"></canvas></div></div></section>'+
      '<section class="card anim">'+cardHead("When people order","Average day, by hour · 샘플")+
        '<canvas class="chart" id="hourChart" aria-label="시간대별 주문 방사형 차트"></canvas></section>'+
    "</div>"+
    '<div class="grid ord-bottom mt">'+
      '<section class="card anim">'+cardHead("Product to doorstep","Every unit of the last 30 days · 샘플",
        '<span class="head-num">5,190 units</span>')+
        '<canvas class="chart" id="sankeyChart" aria-label="상품에서 배송까지 흐름 차트"></canvas></section>'+
      '<section class="card anim">'+cardHead("Delivery time","Days on the way · 5 promised · 샘플",
        '<span class="head-num">96% on time</span>')+
        '<canvas class="chart" id="deliveryChart" aria-label="배송 소요일 차트"></canvas></section>'+
      '<section class="card anim">'+cardHead("Payment methods","Share of orders · 샘플")+
        '<canvas class="chart" id="paymentChart" aria-label="결제수단 차트"></canvas></section>'+
    "</div>"+
    '<section class="card anim mt">'+cardHead("Order list","최근 주문 "+DATA.orders.length+"건 · 샘플 데이터")+
    '<div class="toolbar"><div class="chips" role="tablist" aria-label="주문 상태 필터">'+
    ["전체"].concat(ORDER_STATUS).map(s=>'<button type="button" class="chip'+(state.orderStatus===s?" active":"")+
      '" data-status="'+esc(s)+'">'+esc(s)+"</button>").join("")+"</div></div>"+
    (rows.length?'<div class="table-wrap"><table><thead><tr><th>주문 번호</th><th>고객</th><th>상품</th><th>수량</th><th>금액</th><th>배송지</th><th>날짜</th><th>상태</th></tr></thead><tbody>'+
      body+"</tbody></table></div>":'<div class="empty">이 상태의 주문이 없어요.</div>')+"</section>";
  drawSparks(app,kpis);
  initMap(app.querySelector("#shipMap"));
  drawHourRadial(app.querySelector("#hourChart"));
  drawSankey(app.querySelector("#sankeyChart"));
  drawDelivery(app.querySelector("#deliveryChart"));
  drawPayment(app.querySelector("#paymentChart"));
  app.querySelectorAll("[data-status]").forEach(function(b){
    b.addEventListener("click",function(){state.orderStatus=b.dataset.status;render();});
  });
}
const RENDERERS={home:renderHome,users:renderUsers,finance:renderFinance,products:renderProducts,
  marketing:renderMarketing,reports:renderReports,orders:renderOrders};

/* ---------------- 애니메이션·초기화 ---------------- */
function animateIn(app){
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const els=app.querySelectorAll(".anim");
  if(reduced||!window.gsap)return;
  window.gsap.fromTo(els,{y:16,opacity:0},{y:0,opacity:1,duration:0.55,stagger:0.05,ease:"power3.out",clearProps:"transform"});
}
function render(){
  stopGlobe();stopMap();
  const app=document.querySelector("#app");
  const sec=SECTIONS.find(s=>s.id===state.section)||SECTIONS[0];
  document.querySelector("#pageTitle").textContent=sec.label;
  document.querySelector("#pageSub").textContent=sec.sub;
  document.querySelectorAll("#nav button[data-section]").forEach(function(b){
    b.classList.toggle("active",b.dataset.section===state.section);
    if(b.dataset.section===state.section)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  });
  RENDERERS[state.section](app);
  app.querySelectorAll("[data-go]").forEach(function(b){
    b.addEventListener("click",function(){goSection(b.dataset.go);});
  });
  animateIn(app);
}
function goSection(id){
  state.section=id;
  document.querySelector("#layout").classList.remove("nav-open");
  document.querySelector("#scrim").hidden=true;
  render();
  window.scrollTo({top:0});
}
function applyTheme(theme){
  state.theme=theme;
  document.documentElement.dataset.theme=theme;
  document.querySelector("#themeIcon").textContent=theme==="dark"?"☾":"☀";
  try{localStorage.setItem("admin-dashboard-theme",theme);}catch(e){}
}
function init(){
  const params=new URLSearchParams(location.search);
  const nav=document.querySelector("#nav");
  let html="",lastGroup="";
  SECTIONS.forEach(function(s){
    if(s.group!==lastGroup){html+='<div class="nav-group">'+s.group+"</div>";lastGroup=s.group;}
    html+='<button type="button" data-section="'+s.id+'">'+navIcon(s.id)+
      '<span class="nav-label">'+s.label+"</span>"+
      (s.badge?'<span class="nav-badge" title="배송 중 주문 수(샘플)">'+s.badge+"</span>":"")+"</button>";
  });
  html+=[["messages","Messages","12"],["support","Support",""],["integrations","Integrations",""],["settings","Settings",""]]
    .map(function(x){
      return '<button type="button" class="extra" data-extra="'+x[1]+'" title="샘플 메뉴예요">'+navIcon(x[0])+
        '<span class="nav-label">'+x[1]+"</span>"+
        (x[2]?'<span class="nav-badge">'+x[2]+"</span>":"")+"</button>";
    }).join("");
  nav.innerHTML=html;
  nav.querySelectorAll("button[data-section]").forEach(function(b){
    b.addEventListener("click",function(){goSection(b.dataset.section);});
  });
  nav.querySelectorAll("button[data-extra]").forEach(function(b){
    b.addEventListener("click",function(){
      document.querySelector("#pageSub").textContent=b.dataset.extra+" 메뉴는 샘플 화면이라 아직 비어 있어요";
    });
  });
  const sideSearch=document.querySelector("#sideSearch");
  sideSearch.addEventListener("input",function(){
    const q=sideSearch.value.trim().toLowerCase();
    nav.querySelectorAll("button").forEach(function(b){
      b.style.display=(!q||b.textContent.toLowerCase().indexOf(q)>=0)?"":"none";
    });
  });
  document.addEventListener("keydown",function(e){
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();sideSearch.focus();}
  });
  let theme=params.get("theme");
  if(theme!=="dark"&&theme!=="light"){
    try{theme=localStorage.getItem("admin-dashboard-theme");}catch(e){theme=null;}
  }
  if(theme!=="dark"&&theme!=="light"){
    theme=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
  }
  applyTheme(theme);
  document.querySelector("#themeBtn").addEventListener("click",function(){
    applyTheme(state.theme==="dark"?"light":"dark");render();
  });
  const ranges=["Last 30 days","Last 7 days","Last 90 days","Last 12 months"];
  document.querySelector("#rangeBtn").addEventListener("click",function(){
    const i=(ranges.indexOf(state.range)+1)%ranges.length;
    state.range=ranges[i];
    document.querySelector("#rangeLabel").textContent=state.range;
  });
  document.querySelector("#exportBtn").addEventListener("click",function(){
    const blob=new Blob(["\ufeff"+reportCsv()],{type:"text/csv;charset=utf-8"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download="admin-dashboard-sample.csv";a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  });
  const layout=document.querySelector("#layout"),scrim=document.querySelector("#scrim");
  document.querySelector("#menuBtn").addEventListener("click",function(){
    if(window.innerWidth<=900){
      const open=layout.classList.toggle("nav-open");scrim.hidden=!open;
    }else layout.classList.toggle("collapsed");
  });
  document.querySelector("#sidebarClose").addEventListener("click",function(){
    layout.classList.remove("nav-open");scrim.hidden=true;
  });
  scrim.addEventListener("click",function(){layout.classList.remove("nav-open");scrim.hidden=true;});
  let resizeTimer=0;
  window.addEventListener("resize",function(){
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(function(){if(state.section!=="users")render();},220);
  });
  const start=params.get("section");
  if(start&&RENDERERS[start])state.section=start;
  render();
}
if(typeof document!=="undefined"){
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
}
if(typeof module!=="undefined"&&module.exports){
  module.exports={DATA:DATA,SECTIONS:SECTIONS,CONTINENTS:CONTINENTS,fmtNum:fmtNum,fmtWon:fmtWon,
    fmtKpi:fmtKpi,filterUsers:filterUsers,filterOrders:filterOrders,isLand:isLand,reportCsv:reportCsv,esc:esc};
}
