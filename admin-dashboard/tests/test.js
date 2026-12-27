"use strict";
const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
const app=require(path.join(root,"app.js"));
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const css=fs.readFileSync(path.join(root,"styles.css"),"utf8");
const js=fs.readFileSync(path.join(root,"app.js"),"utf8");
let pass=0,fail=0;
function ok(cond,name){
  if(cond){pass++;}else{fail++;console.error("FAIL:",name);}
}
/* 섹션 7개 */
ok(app.SECTIONS.length===7,"섹션 7개");
ok(app.SECTIONS.map(s=>s.id).join(",")==="home,users,finance,products,marketing,reports,orders","섹션 순서");
["home","users","finance","products","marketing","reports","orders"].forEach(function(id){
  ok(js.includes(id+":render")||js.includes("render"+id[0].toUpperCase()+id.slice(1)),"렌더러 존재: "+id);
});
/* 데이터 규모 */
ok(app.DATA.users.length>=20,"사용자 20명 이상");
ok(app.DATA.products.length>=12,"상품 12개 이상");
ok(app.DATA.orders.length>=15,"주문 15건 이상");
ok(app.DATA.monthly.length===12,"월별 12개월");
ok(app.DATA.cities.length>=12,"지구본 도시 12곳 이상");
ok(app.DATA.routes.length>=10,"배송 경로 10개 이상");
ok(app.DATA.kpis.length===4,"KPI 4개");
ok(app.DATA.campaigns.length>=5,"캠페인 5개 이상");
ok(app.DATA.reports.length>=5,"보고서 5개 이상");
/* 경로가 유효한 도시를 가리킴 */
ok(app.DATA.routes.every(r=>app.DATA.cities[r[0]]&&app.DATA.cities[r[1]]),"경로 도시 인덱스 유효");
/* 포맷 */
ok(app.fmtWon(98400000)==="9,840만 원","fmtWon 만 단위");
ok(app.fmtWon(123400000)==="1.23억 원","fmtWon 억");
ok(app.fmtWon(50000)==="5만 원","fmtWon 만");
ok(app.fmtNum(8246)==="8,246","fmtNum 천 단위");
ok(app.fmtKpi({format:"pct",value:6.42})==="6.42%","fmtKpi 퍼센트");
/* 필터 */
const all=app.filterUsers(app.DATA.users,"","전체");
ok(all.length===app.DATA.users.length,"사용자 필터 전체");
const q=app.filterUsers(app.DATA.users,app.DATA.users[0].name,"전체");
ok(q.length>=1&&q.every(u=>u.name.includes(app.DATA.users[0].name)||u.email.includes(app.DATA.users[0].name)),"사용자 이름 검색");
ok(app.filterUsers(app.DATA.users,"없는이름xyz","전체").length===0,"사용자 검색 결과 없음");
ok(app.filterUsers(app.DATA.users,"","관리자").every(u=>u.role==="관리자"),"역할 필터");
ok(app.filterOrders(app.DATA.orders,"전체").length===app.DATA.orders.length,"주문 필터 전체");
ok(app.filterOrders(app.DATA.orders,"배송 중").every(o=>o.status==="배송 중"),"주문 상태 필터");
/* 육지 판정 */
ok(app.isLand(127,37)===true,"서울은 육지");
ok(app.isLand(-150,0)===false,"태평양은 바다");
ok(app.isLand(-99,39)===true,"미국 중부는 육지");
ok(app.isLand(20,-25)===true,"남아프리카는 육지");
ok(app.isLand(0,-40)===false,"남대서양은 바다");
/* CSV */
const csv=app.reportCsv();
ok(csv.includes("샘플 데이터"),"CSV 샘플 표시");
ok(csv.split("\n").length>=17,"CSV 행 수");
/* 이스케이프 */
ok(app.esc('<a>"x"</a>')==="&lt;a&gt;&quot;x&quot;&lt;/a&gt;","HTML 이스케이프");
/* HTML/CSS 구조 */
ok(html.includes("샘플 데이터"),"샘플 배지 표시");
ok(html.includes("three@0.160.0"),"Three.js CDN 고정");
ok(html.includes("gsap@3.12.5"),"GSAP CDN 고정");
ok(html.includes('id="themeBtn"'),"테마 토글 버튼");
ok(html.includes('id="nav"'),"사이드바 내비게이션");
ok(css.includes('html[data-theme="dark"]'),"다크 테마 스타일");
ok(css.includes("@media (max-width:900px)"),"모바일 반응형");
/* 릴스 프레임 배치 */
ok(css.includes(".mkt-grid"),"마케팅 2x2 KPI+지구본+퍼널 그리드");
ok(css.includes(".rep-top"),"보고서 전망+게이지+레이더 그리드");
ok(css.includes(".ord-mid"),"주문 지도+시간대 그리드");
ok(js.includes("drawStream")&&js.includes("drawForecast")&&js.includes("drawGauge")&&js.includes("drawRadar"),"스트림/전망/게이지/레이더 차트");
ok(js.includes("drawSankey")&&js.includes("drawHourRadial")&&js.includes("drawPayment"),"생키/시간대/결제 차트");
ok(html.includes("Export")&&html.includes("Last 30 days"),"상단 Export·기간 버튼");
ok(html.includes("admindash3-20261227"),"자산 버전 갱신");
ok(js.includes("kpiIcon")&&js.includes("globe-label"),"KPI SVG 아이콘·지구본 도시 라벨");
ok(js.includes("Louisville")&&js.includes("Starter"),"릴스 허브·트리맵 라벨");
ok(!js.includes('badge:String(DATA.orders'),"Orders 배지 없음(릴스 기준)");
ok(css.includes(".layout.collapsed"),"사이드바 접힘");
ok(js.includes("globeFallback"),"지구본 폴백");
ok(js.includes("prefers-reduced-motion"),"모션 줄이기 대응");
ok(!js.includes("eval("),"eval 없음");
console.log("admin-dashboard tests: "+pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
