(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MuseumIllustrations = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  let uid = 0;
  const nextId = (p) => `${p}${++uid}`;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  function windows(x, y, n, gap, r, color) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const cx = x + i * gap;
      s += `<rect x="${cx}" y="${y}" width="${r * 1.7}" height="${r * 2}" rx="${r}" fill="${color || "#173a5e"}" opacity=".92"/><rect x="${cx + 1}" y="${y + 1}" width="${r}" height="${r * .7}" rx="${r * .5}" fill="#bfe6ff" opacity=".75"/>`;
    }
    return s;
  }
  function door(x, y, h) {
    return `<g fill="none" stroke="#8aa4bd" stroke-width="2"><rect x="${x}" y="${y}" width="17" height="${h || 38}" rx="8"/><circle cx="${x + 12}" cy="${y + (h || 38) / 2}" r="2.4" fill="#8aa4bd"/></g>`;
  }
  function jetEngine(x, y, s, accent) {
    s = s || 1;
    return `<g class="jet-engine" transform="translate(${x} ${y}) scale(${s})">
      <path d="M-34 -15 L28 -19 Q52 -16 52 0 Q52 17 27 20 L-30 16 Q-46 8 -46 0 Q-46 -9 -34 -15Z" fill="#e8eef5" stroke="#7d93ab" stroke-width="2"/>
      <ellipse cx="43" cy="0" rx="10" ry="17" fill="#13283f"/>
      <g class="fan-blades" stroke="#9fd4ff" stroke-width="3" stroke-linecap="round">
        <path d="M43 -13 L43 13 M32 -8 L54 8 M54 -8 L32 8"/>
      </g>
      <path d="M-30 12 Q8 20 38 12 L34 19 Q0 25 -28 17Z" fill="${accent || "#0b6bcb"}" opacity=".85"/>
      <path class="exhaust" d="M-48 -7 Q-78 -4 -104 0 Q-78 5 -48 8 Q-58 0 -48 -7Z" fill="#9fd4ff" opacity=".45"/>
    </g>`;
  }
  function gear(x, y, s) {
    s = s || 1;
    return `<g transform="translate(${x} ${y}) scale(${s})" stroke="#43566d" stroke-width="5" stroke-linecap="round">
      <path d="M0 -26 L0 8 M0 4 L-13 16 M0 4 L13 16"/>
      <g fill="#17202c" stroke="#d7e3ef" stroke-width="3"><circle cx="-16" cy="20" r="11"/><circle cx="16" cy="20" r="11"/></g>
      <g fill="#cbd8e6" stroke="none"><circle cx="-16" cy="20" r="4"/><circle cx="16" cy="20" r="4"/></g>
    </g>`;
  }
  function beacon(x, y) {
    return `<circle class="beacon" cx="${x}" cy="${y}" r="5" fill="#ff3b30"/><circle class="beacon-halo" cx="${x}" cy="${y}" r="11" fill="none" stroke="#ff6b61" stroke-width="2"/>`;
  }
  function svgWrap(inner, opts, label) {
    opts = opts || {};
    const cls = opts.className ? ` class="${esc(opts.className)}"` : "";
    const style = opts.style ? ` style="${esc(opts.style)}"` : "";
    return `<svg${cls}${style} viewBox="${esc(opts.viewBox || "0 0 640 260")}" role="img" aria-label="${esc(label || "항공기 일러스트")}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  // Detailed side-profile airliner; variant changes silhouette, decks, engines, wing.
  function airliner(variant, opts) {
    opts = opts || {};
    const accent = opts.accent || (variant === "a380" ? "#6a4fd0" : variant === "b747" ? "#0b6bcb" : variant === "concorde" ? "#d64545" : "#0b8a7a");
    const gid = nextId("fuse");
    const is380 = variant === "a380", is747 = variant === "b747", isConc = variant === "concorde";
    const is787 = variant === "b787", is350 = variant === "a350";
    let fuselage, noseWindows, deck = "", engines = "", wing = "", tail = "";
    if (isConc) {
      fuselage = `<path d="M48 128 Q44 104 78 96 L150 88 Q330 76 500 92 Q586 102 626 132 Q590 146 505 150 Q300 158 130 148 Q62 144 48 128Z" fill="url(#${gid})" stroke="#7d93ab" stroke-width="2.5"/>
        <path d="M548 104 Q596 114 626 132 Q594 128 552 122Z" fill="#dbe7f2"/>`;
      noseWindows = `<path d="M520 98 L566 108 L548 118 L512 112Z" fill="#173a5e"/>`;
      wing = `<path d="M150 146 L360 132 L500 224 Q420 226 300 190 L168 158Z" fill="#cfdeee" stroke="#7d93ab" stroke-width="2.5"/>
        <path d="M205 154 L390 142 M255 168 L430 178" stroke="#8aa4bd" stroke-width="2" fill="none"/>`;
      tail = `<path d="M78 98 L112 34 Q128 24 140 42 L150 90Z" fill="${accent}"/><path d="M92 82 L118 44" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;
      engines = jetEngine(330, 196, .82, accent) + jetEngine(430, 198, .82, accent);
      deck = windows(150, 108, 16, 21, 4.2);
    } else {
      const topY = is380 ? 62 : 82;
      const hump = is747 ? `<path d="M405 84 Q455 48 525 62 Q575 72 612 108 L520 104 Q455 96 405 84Z" fill="url(#${gid})" stroke="#7d93ab" stroke-width="2.5"/>` : "";
      fuselage = `<path d="M42 126 Q38 92 82 82 L150 ${topY} L470 ${topY} Q565 ${topY + 4} 612 112 Q630 126 612 140 Q565 158 470 160 L130 160 Q58 156 42 126Z" fill="url(#${gid})" stroke="#7d93ab" stroke-width="2.5"/>${hump}
        <path d="M52 140 Q300 162 600 132 Q560 154 460 160 L140 160 Q76 156 52 140Z" fill="#c9d9ea" opacity=".75"/>
        <path d="M58 132 Q320 148 604 124" fill="none" stroke="${accent}" stroke-width="7" opacity=".9"/>`;
      noseWindows = `<path d="M548 ${topY + 18} Q584 ${topY + 24} 604 108 L566 112 Q552 100 548 ${topY + 18}Z" fill="#173a5e"/>
        <path d="M560 ${topY + 24} L574 106 M580 ${topY + 30} L590 108" stroke="#bfe6ff" stroke-width="3"/>`;
      const wingTip = is787 || is350 ? "Q452 206 486 214 Q440 228 372 196" : "L452 222 Q386 226 318 190";
      wing = `<path d="M258 148 L392 138 ${wingTip} L286 166Z" fill="#d7e5f2" stroke="#7d93ab" stroke-width="2.5"/>
        <path d="M292 154 L402 146 M318 168 L424 188 M352 182 L438 204" stroke="#8aa4bd" stroke-width="2" fill="none"/>
        <path d="M392 138 L486 214 L462 218 L374 150Z" fill="${accent}" opacity=".28"/>`;
      tail = `<path d="M74 86 L118 18 Q136 6 148 28 L158 84Z" fill="${accent}"/>
        <path d="M88 70 Q116 34 140 28" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"/>
        <path d="M70 142 L24 178 Q16 188 34 188 L118 162Z" fill="#cfdeee" stroke="#7d93ab" stroke-width="2"/>`;
      if (is380) {
        deck = windows(150, 82, 19, 20, 4.4) + windows(150, 112, 19, 20, 4.4) + door(128, 92, 52) + door(520, 92, 52);
        engines = jetEngine(300, 190, .92, accent) + jetEngine(405, 196, .92, accent);
      } else if (is747) {
        deck = windows(150, 104, 18, 20, 4.4) + windows(452, 76, 5, 19, 4) + door(128, 100, 46) + door(520, 100, 46);
        engines = jetEngine(300, 190, .9, accent) + jetEngine(405, 196, .9, accent);
      } else {
        deck = windows(150, 104, 18, 20, 4.4) + door(128, 100, 46) + door(520, 100, 46);
        engines = jetEngine(368, 192, 1.05, accent);
      }
    }
    const inner = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef4fa"/><stop offset="1" stop-color="#bfd2e4"/>
      </linearGradient></defs>
      <ellipse cx="330" cy="238" rx="272" ry="13" fill="#31506e" opacity=".16"/>
      ${tail}${wing}${fuselage}${deck}${noseWindows}${engines}
      ${gear(150, 196, .9)}${gear(350, 202, 1.05)}${gear(540, 194, .85)}
      ${beacon(330, is380 ? 58 : 78)}`;
    return svgWrap(inner, opts, opts.label || "여객기 측면 일러스트");
  }

  function dc3(opts) {
    opts = opts || {}; const gid = nextId("dc3");
    const prop = (x, y) => `<g transform="translate(${x} ${y})"><ellipse class="prop-blur" cx="0" cy="0" rx="9" ry="58" fill="#43566d" opacity=".18"/>
      <g class="propeller" stroke="#26364a" stroke-width="9" stroke-linecap="round"><path d="M0 -54 L0 54"/><path d="M-8 -48 L8 48" opacity=".45"/></g>
      <circle r="10" fill="#d7e3ef" stroke="#43566d" stroke-width="3"/></g>`;
    const inner = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fa"/><stop offset="1" stop-color="#aebfd2"/></linearGradient></defs>
      <ellipse cx="330" cy="238" rx="250" ry="12" fill="#31506e" opacity=".16"/>
      <path d="M86 104 L126 34 Q144 22 154 44 L158 100Z" fill="#b23a48"/><path d="M98 84 L130 42" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
      <path d="M210 150 L410 138 L500 216 Q420 224 320 190 L238 164Z" fill="#c3d3e4" stroke="#7d93ab" stroke-width="2.5"/>
      <path d="M44 132 Q52 94 120 86 L430 82 Q540 84 596 112 Q620 126 596 142 Q520 160 400 160 L130 156 Q58 152 44 132Z" fill="url(#${gid})" stroke="#7d93ab" stroke-width="2.5"/>
      <path d="M60 136 Q320 150 592 126" stroke="#b23a48" stroke-width="7" fill="none"/>
      ${windows(170, 104, 13, 24, 5)}${door(138, 98, 44)}
      <path d="M532 94 Q570 100 592 120 L548 122 Q536 108 532 94Z" fill="#173a5e"/>
      <g><path d="M318 150 Q360 138 392 150 L388 182 Q350 194 318 180Z" fill="#dbe7f2" stroke="#7d93ab" stroke-width="2"/>${prop(394, 164)}</g>
      ${gear(330, 198, 1.1)}<g stroke="#43566d" stroke-width="5"><path d="M104 154 L92 198"/></g><circle cx="90" cy="206" r="12" fill="#17202c" stroke="#d7e3ef" stroke-width="3"/>
      ${beacon(330, 78)}`;
    return svgWrap(inner, opts, opts.label || "DC-3 프로펠러 여객기 일러스트");
  }

  function wright(opts) {
    opts = opts || {};
    const struts = [150,220,290,360,430].map(x => `<path d="M${x} 92 L${x+18} 158 M${x+18} 92 L${x} 158" stroke="#7a5a36" stroke-width="4"/>`).join("");
    const inner = `<ellipse cx="320" cy="238" rx="260" ry="12" fill="#31506e" opacity=".15"/>
      <g stroke-linecap="round">
        <path d="M70 92 Q320 72 575 92 L575 108 Q320 90 70 108Z" fill="#e8dcc3" stroke="#8a6d43" stroke-width="3"/>
        <path d="M86 158 Q320 140 558 158 L558 174 Q320 156 86 174Z" fill="#dcc9a4" stroke="#8a6d43" stroke-width="3"/>
        ${struts}
        <path d="M560 96 L622 78 M560 112 L622 132 M622 78 L622 132" stroke="#7a5a36" stroke-width="5" fill="none"/>
        <path d="M622 78 Q640 104 622 132" fill="#e8dcc3" stroke="#8a6d43" stroke-width="3"/>
        <path d="M92 108 L38 82 M92 158 L38 184 M38 82 L38 184" stroke="#7a5a36" stroke-width="5" fill="none"/>
        <path d="M38 82 L70 126 L38 184" fill="#cdbb96" stroke="#8a6d43" stroke-width="3"/>
        <path d="M150 196 L500 196 M190 174 L170 196 M450 174 L475 196" stroke="#7a5a36" stroke-width="6"/>
        <rect x="300" y="132" width="74" height="34" rx="8" fill="#5d4a32"/>
        <circle cx="286" cy="126" r="13" fill="#f2c49b"/><path d="M272 140 Q286 128 302 140 L306 162 L270 162Z" fill="#33506e"/>
        <g class="propeller" stroke="#4a3823" stroke-width="8"><path d="M250 72 L250 196"/></g>
        <g class="propeller" stroke="#4a3823" stroke-width="8" opacity=".65"><path d="M410 72 L410 196"/></g>
      </g>`;
    return svgWrap(inner, opts, opts.label || "라이트 플라이어 복엽기 일러스트");
  }

  function fighter(opts) {
    opts = opts || {}; const gid = nextId("jet");
    const inner = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9e2ec"/><stop offset=".55" stop-color="#8fa3b8"/><stop offset="1" stop-color="#5d7189"/></linearGradient></defs>
      <ellipse cx="330" cy="238" rx="250" ry="12" fill="#31506e" opacity=".18"/>
      <path class="afterburner" d="M78 132 Q18 124 4 138 Q20 154 80 148Z" fill="#ffb03a" opacity=".85"/>
      <path class="afterburner-core" d="M78 136 Q38 134 24 140 Q42 147 78 145Z" fill="#7dd3fc"/>
      <path d="M96 112 L150 42 Q168 28 178 52 L188 108Z" fill="#6d8299" stroke="#43566d" stroke-width="2"/>
      <path d="M112 92 L150 48" stroke="#dbe7f2" stroke-width="6" stroke-linecap="round"/>
      <path d="M230 146 L390 128 L500 214 Q410 220 300 178Z" fill="#7e94ab" stroke="#43566d" stroke-width="2.5"/>
      <path d="M118 150 L52 196 Q44 208 66 206 L170 168Z" fill="#7e94ab" stroke="#43566d" stroke-width="2"/>
      <path d="M62 140 Q70 108 150 100 L360 92 Q500 92 590 122 Q632 134 596 148 Q500 164 330 162 L140 158 Q72 156 62 140Z" fill="url(#${gid})" stroke="#43566d" stroke-width="2.5"/>
      <path d="M410 94 Q462 62 522 82 Q548 92 548 108 L430 112 Q408 106 410 94Z" fill="#173a5e"/>
      <path d="M438 88 Q478 70 516 86" stroke="#bfe6ff" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M150 118 L330 108 M190 142 L420 136" stroke="#5d7189" stroke-width="3"/>
      <rect x="250" y="118" width="54" height="22" rx="10" fill="#5d7189"/><rect x="330" y="116" width="44" height="20" rx="10" fill="#5d7189"/>
      <path d="M62 126 L96 122 L96 154 L64 150Z" fill="#26364a"/>
      ${gear(300, 196, .9)}${gear(500, 192, .8)}${beacon(300, 92)}`;
    return svgWrap(inner, opts, opts.label || "전투기 측면 일러스트");
  }

  function helicopter(opts) {
    opts = opts || {}; const gid = nextId("heli");
    const inner = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f7fb"/><stop offset="1" stop-color="#9fb6ca"/></linearGradient></defs>
      <ellipse cx="330" cy="240" rx="260" ry="12" fill="#31506e" opacity=".16"/>
      <g class="main-rotor" stroke="#26364a" stroke-width="8" stroke-linecap="round"><path d="M52 42 L588 42"/><path d="M120 34 L520 50" opacity=".35"/></g>
      <path d="M320 44 L320 78" stroke="#43566d" stroke-width="10"/>
      <path d="M330 118 L112 104 L92 82 L76 128 L104 142 L330 146Z" fill="#7e94ab" stroke="#43566d" stroke-width="2"/>
      <g class="tail-rotor" stroke="#26364a" stroke-width="6" stroke-linecap="round"><path d="M88 76 L88 140"/><path d="M62 108 L114 108" opacity=".5"/></g>
      <path d="M300 82 Q470 70 548 104 Q590 124 570 156 Q540 190 430 194 L330 192 Q286 188 282 140 Q282 96 300 82Z" fill="url(#${gid})" stroke="#43566d" stroke-width="2.5"/>
      <path d="M452 88 Q522 92 552 122 L470 128 Q448 110 452 88Z" fill="#173a5e"/>
      ${windows(336, 108, 4, 30, 6)}${door(414, 104, 62)}
      <path d="M292 164 Q430 184 562 150" stroke="#0b6bcb" stroke-width="8" fill="none"/>
      <rect x="356" y="62" width="92" height="24" rx="12" fill="#5d7189"/>
      <g stroke="#43566d" stroke-width="7" stroke-linecap="round" fill="none"><path d="M330 194 L306 224 M500 192 L526 224 M282 228 L556 228"/></g>
      ${beacon(402, 58)}`;
    return svgWrap(inner, opts, opts.label || "헬리콥터 측면 일러스트");
  }

  function seaplane(opts) {
    opts = opts || {};
    const base = dc3(opts).replace(/<svg[^>]*>|<\/svg>/g, "");
    const floats = `<g><path d="M210 226 Q330 212 470 226 L442 244 Q320 252 238 242Z" fill="#0b8a7a" stroke="#075e52" stroke-width="3"/>
      <path d="M270 196 L292 226 M420 196 L404 226" stroke="#43566d" stroke-width="6"/>
      <path d="M120 248 Q200 236 280 248 T440 248 T600 248" fill="none" stroke="#38b6d3" stroke-width="6" stroke-linecap="round" class="water-wave"/></g>`;
    return svgWrap(base + floats, opts, opts.label || "수상비행기 일러스트");
  }

  function drone(opts) {
    opts = opts || {};
    const rotor = (x, y) => `<g transform="translate(${x} ${y})"><ellipse class="prop-blur" rx="58" ry="9" fill="#43566d" opacity=".22"/>
      <g class="drone-rotor" stroke="#26364a" stroke-width="7" stroke-linecap="round"><path d="M-54 0 L54 0"/></g><circle r="9" fill="#26364a"/></g>`;
    const inner = `<ellipse cx="320" cy="238" rx="210" ry="12" fill="#31506e" opacity=".15"/>
      <path d="M320 132 L150 92 M320 132 L490 92 M320 150 L180 196 M320 150 L460 196" stroke="#43566d" stroke-width="14" stroke-linecap="round"/>
      ${rotor(138, 86)}${rotor(502, 86)}${rotor(168, 202)}${rotor(472, 202)}
      <rect x="252" y="104" width="136" height="76" rx="34" fill="#e8eef5" stroke="#7d93ab" stroke-width="3"/>
      <rect x="282" y="122" width="76" height="34" rx="17" fill="#173a5e"/>
      <circle cx="320" cy="196" r="24" fill="#26364a"/><circle cx="320" cy="196" r="13" fill="#38b6d3"/><circle cx="326" cy="190" r="5" fill="#fff"/>
      <path d="M276 180 L252 224 M364 180 L388 224" stroke="#43566d" stroke-width="7" stroke-linecap="round"/>
      ${beacon(320, 98)}`;
    return svgWrap(inner, opts, opts.label || "쿼드콥터 드론 일러스트");
  }

  function rocket(opts) {
    opts = opts || {}; const gid = nextId("rocket");
    const inner = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cbd8e6"/><stop offset=".45" stop-color="#ffffff"/><stop offset="1" stop-color="#9fb6ca"/></linearGradient></defs>
      <g class="rocket-flame"><path d="M292 218 Q320 262 348 218 Q334 232 320 232 Q306 232 292 218Z" fill="#ff8a3d"/><path d="M306 218 Q320 244 334 218Z" fill="#ffd23f"/></g>
      <path d="M286 218 L286 92 Q286 34 320 8 Q354 34 354 92 L354 218Z" fill="url(#${gid})" stroke="#7d93ab" stroke-width="3"/>
      <path d="M286 92 L354 92 L354 126 L286 126Z" fill="#26364a"/>
      <rect x="286" y="150" width="68" height="18" fill="#d64545"/>
      <circle cx="320" cy="66" r="17" fill="#173a5e"/><circle cx="326" cy="60" r="6" fill="#bfe6ff"/>
      <path d="M286 168 L238 226 L286 226Z M354 168 L402 226 L354 226Z" fill="#d64545"/>
      <path d="M300 190 L340 190" stroke="#7d93ab" stroke-width="4"/>
      <g fill="#ffd23f"><circle cx="150" cy="60" r="4"/><circle cx="480" cy="44" r="5"/><circle cx="520" cy="130" r="4"/><circle cx="110" cy="150" r="4"/></g>`;
    return svgWrap(inner, opts, opts.label || "로켓과 우주선 일러스트");
  }

  function evtol(opts) {
    opts = opts || {};
    const rotor = (x, y) => `<g transform="translate(${x} ${y})"><ellipse class="prop-blur" rx="52" ry="8" fill="#43566d" opacity=".2"/><g class="drone-rotor" stroke="#26364a" stroke-width="6" stroke-linecap="round"><path d="M-48 0 L48 0"/></g><circle r="8" fill="#26364a"/></g>`;
    const inner = `<ellipse cx="320" cy="240" rx="230" ry="12" fill="#31506e" opacity=".15"/>
      <path d="M170 128 Q320 96 470 128" stroke="#43566d" stroke-width="12" fill="none" stroke-linecap="round"/>
      ${rotor(150, 118)}${rotor(320, 96)}${rotor(490, 118)}
      <path d="M190 196 Q196 126 300 112 L430 116 Q520 128 532 168 Q520 206 420 212 L280 212 Q206 210 190 196Z" fill="#eef4fa" stroke="#7d93ab" stroke-width="3"/>
      <path d="M392 122 Q478 128 512 160 L420 166 Q396 146 392 122Z" fill="#173a5e"/>
      ${windows(248, 140, 4, 30, 6)}${door(366, 136, 54)}
      <path d="M210 190 Q360 212 520 176" stroke="#6a4fd0" stroke-width="8" fill="none"/>
      <path d="M250 212 L228 234 M470 210 L494 234 M214 238 L510 238" stroke="#43566d" stroke-width="7" stroke-linecap="round" fill="none"/>
      ${beacon(320, 104)}`;
    return svgWrap(inner, opts, opts.label || "도심항공교통 eVTOL 일러스트");
  }

  function electric(opts) {
    opts = opts || {};
    const inner = airliner("generic", { accent:"#12805c" }).replace(/<svg[^>]*>|<\/svg>/g, "")
      .replace(/<g class="jet-engine"[\s\S]*?<\/g>\s*(?=<g transform="translate\(150)/, "");
    const props = [300, 405].map(x => `<g transform="translate(${x} 188)"><ellipse class="prop-blur" rx="10" ry="52" fill="#43566d" opacity=".16"/>
      <g class="propeller" stroke="#26364a" stroke-width="8" stroke-linecap="round"><path d="M0 -48 L0 48"/></g>
      <rect x="-30" y="-14" width="58" height="28" rx="14" fill="#dff5e9" stroke="#12805c" stroke-width="2"/><circle r="9" fill="#12805c"/></g>`).join("");
    return svgWrap(inner + props + `<path d="M150 92 L178 92 L162 116 L184 116 L140 146 L152 120 L132 120Z" fill="#ffd23f" stroke="#d9a400" stroke-width="2"/>`, opts, opts.label || "전기 비행기 일러스트");
  }

  const AIRCRAFT_TYPES = ["airliner","a380","b747","b787","a350","concorde","dc3","wright","fighter","helicopter","seaplane","drone","rocket","evtol","electric"];
  function aircraft(type, opts) {
    opts = opts || {};
    switch (type) {
      case "a380": return airliner("a380", opts);
      case "b747": return airliner("b747", opts);
      case "b787": return airliner("b787", opts);
      case "a350": return airliner("a350", opts);
      case "concorde": return airliner("concorde", opts);
      case "dc3": return dc3(opts);
      case "wright": return wright(opts);
      case "fighter": return fighter(opts);
      case "helicopter": return helicopter(opts);
      case "seaplane": return seaplane(opts);
      case "drone": return drone(opts);
      case "rocket": return rocket(opts);
      case "evtol": return evtol(opts);
      case "electric": return electric(opts);
      default: return airliner("generic", opts);
    }
  }
  const EXHIBIT_TYPE = {
    wright:"wright", dc3:"dc3", b707:"airliner", concorde:"concorde", b747:"b747",
    a380:"a380", b787:"b787", a350:"a350", f35:"fighter", kf21:"fighter",
    uh60:"helicopter", kla100:"electric", kuh1:"helicopter",
    seaplane:"seaplane", drone:"drone", spaceship:"rocket"
  };
  function aircraftForExhibit(a, opts) {
    const type = EXHIBIT_TYPE[a && a.id] || "airliner";
    const accent = a && a.id === "kf21" ? "#2456a6" : undefined;
    return aircraft(type, Object.assign({}, opts, { accent: (opts && opts.accent) || accent, label: (a && a.name) || type }));
  }

  // ---- Comparison / scene objects (drawn, same viewBox) ----
  function objectSvg(name, opts) {
    opts = opts || {};
    let inner = "";
    if (name === "bus") {
      inner = `<rect x="70" y="58" width="500" height="132" rx="26" fill="#ffb03a" stroke="#b96a00" stroke-width="4"/>
        ${windows(104, 82, 8, 52, 10, "#173a5e")}<rect x="496" y="78" width="58" height="66" rx="10" fill="#173a5e"/>
        <rect x="70" y="150" width="500" height="16" fill="#0b6bcb"/>
        <circle cx="150" cy="198" r="30" fill="#17202c"/><circle cx="150" cy="198" r="13" fill="#d7e3ef"/>
        <circle cx="480" cy="198" r="30" fill="#17202c"/><circle cx="480" cy="198" r="13" fill="#d7e3ef"/>`;
    } else if (name === "train") {
      inner = `<rect x="46" y="62" width="548" height="126" rx="30" fill="#dbe7f2" stroke="#5d7189" stroke-width="4"/>
        <path d="M46 150 L594 150 L594 188 L46 188Z" fill="#0b6bcb"/>${windows(86, 88, 9, 52, 9)}
        <rect x="500" y="82" width="62" height="86" rx="10" fill="#173a5e"/>
        <g fill="#26364a"><circle cx="140" cy="208" r="20"/><circle cx="210" cy="208" r="20"/><circle cx="440" cy="208" r="20"/><circle cx="510" cy="208" r="20"/></g>
        <path d="M30 232 L610 232" stroke="#7a5a36" stroke-width="8"/><path d="M70 222 L70 240 M150 222 L150 240 M230 222 L230 240 M310 222 L310 240 M390 222 L390 240 M470 222 L470 240 M550 222 L550 240" stroke="#7a5a36" stroke-width="7"/>`;
    } else if (name === "whale") {
      inner = `<path d="M40 142 Q150 70 340 78 Q500 86 560 128 L612 82 Q626 72 622 96 L606 140 Q626 176 610 196 Q590 176 552 158 Q430 208 250 196 Q96 184 40 142Z" fill="#4a7fb5" stroke="#2c5a86" stroke-width="4"/>
        <path d="M90 158 Q300 198 540 150 Q430 204 250 196 Q140 188 90 158Z" fill="#dbeeff"/>
        <circle cx="520" cy="132" r="7" fill="#10283f"/><path d="M300 188 Q340 224 390 214 Q350 188 330 176Z" fill="#35648f"/>
        <path d="M150 196 Q170 220 150 238 M220 202 Q240 226 220 242 M300 204 Q320 228 300 244" stroke="#38b6d3" stroke-width="5" fill="none" stroke-linecap="round" class="water-wave"/>`;
    } else if (name === "apt" || name === "apartment") {
      let wins = "";
      for (let r = 0; r < 10; r++) for (let c = 0; c < 4; c++)
        wins += `<rect x="${238 + c * 44}" y="${26 + r * 21}" width="28" height="13" rx="3" fill="${(r + c) % 3 ? "#bfe6ff" : "#ffd23f"}"/>`;
      inner = `<rect x="214" y="12" width="212" height="228" fill="#e8ddcf" stroke="#9a8468" stroke-width="4"/>
        <rect x="214" y="12" width="212" height="16" fill="#b23a48"/>${wins}
        <rect x="300" y="206" width="40" height="34" fill="#5d4a32"/>`;
    } else if (name === "field" || name === "soccer") {
      inner = `<rect x="30" y="42" width="580" height="176" rx="10" fill="#3d9b4f" stroke="#fff" stroke-width="5"/>
        <path d="M320 42 L320 218" stroke="#fff" stroke-width="5"/><circle cx="320" cy="130" r="42" fill="none" stroke="#fff" stroke-width="5"/>
        <rect x="30" y="82" width="86" height="96" fill="none" stroke="#fff" stroke-width="5"/>
        <rect x="524" y="82" width="86" height="96" fill="none" stroke="#fff" stroke-width="5"/>
        <g stroke="#2c7a3c" stroke-width="16" opacity=".5"><path d="M110 42 L110 218 M210 42 L210 218 M430 42 L430 218 M530 42 L530 218"/></g>`;
    } else if (name === "person" || name === "human") {
      inner = `<circle cx="320" cy="42" r="30" fill="#f2c49b"/><path d="M292 34 Q320 4 348 34 Q340 18 320 18 Q300 18 292 34Z" fill="#3a2c22"/>
        <path d="M288 82 Q320 68 352 82 L360 150 L336 150 L332 236 L308 236 L304 150 L280 150Z" fill="#0b6bcb"/>
        <path d="M288 92 L238 150 M352 92 L402 150" stroke="#f2c49b" stroke-width="20" stroke-linecap="round"/>
        <path d="M304 150 L332 150 L332 236 L308 236Z" fill="#26364a"/>`;
    } else if (name === "tower") {
      inner = `<path d="M292 240 L306 108 L334 108 L348 240Z" fill="#dbe7f2" stroke="#7d93ab" stroke-width="4"/>
        <path d="M262 108 L378 108 L360 58 L280 58Z" fill="#173a5e"/><path d="M282 66 L358 66 L368 98 L272 98Z" fill="#7dd3fc" opacity=".8"/>
        <path d="M320 58 L320 22" stroke="#43566d" stroke-width="6"/><circle class="beacon" cx="320" cy="18" r="7" fill="#ff3b30"/>
        <rect x="306" y="150" width="28" height="20" fill="#bfe6ff"/><rect x="306" y="188" width="28" height="20" fill="#bfe6ff"/>`;
    } else if (name === "terminal") {
      inner = `<rect x="70" y="118" width="500" height="112" fill="#e8eef5" stroke="#7d93ab" stroke-width="4"/>
        <path d="M46 118 Q320 62 594 118Z" fill="#0b6bcb"/>${windows(104, 142, 9, 50, 10)}
        <rect x="286" y="176" width="68" height="54" fill="#173a5e"/>
        <path d="M70 230 L570 230" stroke="#43566d" stroke-width="8"/>`;
    } else if (name === "cart") {
      inner = `<rect x="150" y="118" width="300" height="78" rx="14" fill="#ffd23f" stroke="#b98a00" stroke-width="4"/>
        <rect x="178" y="76" width="92" height="52" rx="10" fill="#d64545"/><rect x="282" y="64" width="104" height="64" rx="10" fill="#0b6bcb"/>
        <path d="M450 140 L528 116 L548 196 L450 196Z" fill="#e8eef5" stroke="#7d93ab" stroke-width="4"/>
        <path d="M492 128 L528 116 L538 152 L500 156Z" fill="#173a5e"/>
        <circle cx="220" cy="212" r="24" fill="#17202c"/><circle cx="220" cy="212" r="10" fill="#d7e3ef"/>
        <circle cx="470" cy="212" r="24" fill="#17202c"/><circle cx="470" cy="212" r="10" fill="#d7e3ef"/>`;
    } else if (name === "sun") {
      inner = `<g class="sun-rays" stroke="#ffb03a" stroke-width="10" stroke-linecap="round">${Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `<path d="M${320+Math.cos(a)*78} ${130+Math.sin(a)*78} L${320+Math.cos(a)*104} ${130+Math.sin(a)*104}"/>`}).join("")}</g>
        <circle cx="320" cy="130" r="66" fill="#ffd23f" stroke="#ffb03a" stroke-width="5"/>
        <circle cx="296" cy="118" r="7" fill="#7a4a00"/><circle cx="344" cy="118" r="7" fill="#7a4a00"/>
        <path d="M292 146 Q320 168 348 146" fill="none" stroke="#7a4a00" stroke-width="6" stroke-linecap="round"/>`;
    } else if (name === "cloud") {
      inner = `<g class="cloud-drift" fill="#ffffff" stroke="#c9d9ea" stroke-width="4">
        <ellipse cx="250" cy="150" rx="110" ry="52"/><ellipse cx="340" cy="118" rx="96" ry="62"/><ellipse cx="430" cy="152" rx="104" ry="48"/>
        <rect x="170" y="142" width="340" height="52" rx="26" stroke="none"/></g>`;
    } else if (name === "tree") {
      inner = `<rect x="306" y="150" width="28" height="88" fill="#7a5a36"/>
        <circle cx="320" cy="96" r="72" fill="#3d9b4f"/><circle cx="258" cy="128" r="48" fill="#2c7a3c"/><circle cx="386" cy="128" r="50" fill="#57b368"/>
        <g fill="#d64545"><circle cx="286" cy="86" r="9"/><circle cx="352" cy="112" r="9"/><circle cx="318" cy="142" r="9"/></g>`;
    } else if (name === "house") {
      inner = `<rect x="190" y="118" width="260" height="118" fill="#fff3df" stroke="#b98a5a" stroke-width="4"/>
        <path d="M160 122 L320 38 L480 122Z" fill="#b23a48"/><rect x="292" y="166" width="56" height="70" fill="#7a5a36"/>
        <rect x="222" y="146" width="48" height="42" fill="#bfe6ff"/><rect x="376" y="146" width="48" height="42" fill="#bfe6ff"/>`;
    } else if (name === "car") {
      inner = `<path d="M92 178 Q110 128 190 120 L250 76 Q270 62 330 62 L420 66 Q500 78 548 126 Q576 140 570 178Z" fill="#d64545" stroke="#8f2430" stroke-width="4"/>
        <path d="M262 84 L330 82 L330 120 L226 120Z M348 82 L414 86 L470 120 L348 120Z" fill="#173a5e"/>
        <circle cx="190" cy="190" r="34" fill="#17202c"/><circle cx="190" cy="190" r="15" fill="#d7e3ef"/>
        <circle cx="470" cy="190" r="34" fill="#17202c"/><circle cx="470" cy="190" r="15" fill="#d7e3ef"/>`;
    } else if (name === "bird") {
      inner = `<g class="bird-flap" fill="none" stroke="#33506e" stroke-width="10" stroke-linecap="round">
        <path d="M170 150 Q250 84 320 138 Q390 84 470 150"/></g>
        <ellipse cx="320" cy="150" rx="34" ry="20" fill="#4a7fb5"/><circle cx="352" cy="140" r="15" fill="#4a7fb5"/>
        <path d="M366 140 L392 146 L366 154Z" fill="#ffb03a"/>`;
    } else if (name === "bag") {
      inner = `<rect x="218" y="76" width="204" height="158" rx="26" fill="#6a4fd0" stroke="#46317f" stroke-width="5"/>
        <path d="M272 76 Q272 34 320 34 Q368 34 368 76" fill="none" stroke="#46317f" stroke-width="12"/>
        <path d="M218 128 L422 128 M320 76 L320 234" stroke="#46317f" stroke-width="6"/>
        <circle cx="262" cy="246" r="12" fill="#26364a"/><circle cx="378" cy="246" r="12" fill="#26364a"/>`;
    } else if (name === "pilot") {
      inner = `<circle cx="320" cy="66" r="42" fill="#f2c49b"/>
        <path d="M272 58 Q320 14 368 58 L368 70 L272 70Z" fill="#173a5e"/><rect x="262" y="64" width="116" height="12" rx="6" fill="#0b6bcb"/>
        <circle cx="320" cy="42" r="10" fill="#ffd23f"/>
        <path d="M252 238 Q258 132 320 124 Q382 132 388 238Z" fill="#173a5e"/>
        <path d="M320 124 L296 168 L320 196 L344 168Z" fill="#ffffff"/><path d="M320 140 L308 196 L320 218 L332 196Z" fill="#d64545"/>
        <g fill="#ffd23f"><rect x="258" y="140" width="42" height="12" rx="6"/><rect x="340" y="140" width="42" height="12" rx="6"/></g>`;
    } else {
      inner = aircraft("airliner").replace(/<svg[^>]*>|<\/svg>/g, "");
    }
    const crops = { person:"248 0 144 260", human:"248 0 144 260", apt:"198 0 244 260", apartment:"198 0 244 260", tower:"238 0 164 260", pilot:"228 0 184 260", bag:"196 0 248 260", tree:"196 0 248 260" };
    return svgWrap(inner, Object.assign({}, opts, { viewBox: opts.viewBox || crops[name] }), name + " 일러스트");
  }

  // ---- Small UI icons (stroke style, currentColor) ----
  const ICON_PATHS = {
    ticket:'<path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M13 6v2M13 11v2M13 16v2"/>',
    wing:'<path d="M3 17c6-8 12-12 18-13-1 7-5 13-12 16l-6 1 3-4Z"/><path d="M6 17c4-4 8-7 12-9"/>',
    plane:'<path d="M2 12l20-7-6 7 6 7Z"/><path d="M8 12h8M12 12l-2 6"/>',
    history:'<path d="M4 5a8 8 0 1 1-1 6"/><path d="M3 4v5h5M12 8v5l3 2"/>',
    people:'<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c.6-3.4 2.8-5 5.5-5s4.9 1.6 5.5 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 15.2c2.3.2 4 1.8 4.5 4.8"/>',
    radar:'<circle cx="12" cy="13" r="2"/><path d="M12 13L18 6M6.5 17.5a8 8 0 0 1 0-9M17.5 8.5a8 8 0 0 1 0 9M4 20a11 11 0 0 1 0-14M20 6a11 11 0 0 1 0 14"/>',
    future:'<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/>',
    puzzle:'<path d="M9 4h4v3a2.5 2.5 0 1 0 4 0V4h3v16h-7v-3a2.5 2.5 0 1 0-4 0v3H4V9h5Z" transform="scale(.92)"/>',
    child:'<circle cx="12" cy="8" r="4"/><path d="M5 21c.8-4 3.6-6 7-6s6.2 2 7 6"/><path d="M9.5 8h.01M14.5 8h.01M10 11c.7.6 3.3.6 4 0"/>',
    youth:'<path d="M6 21V8a6 6 0 0 1 12 0v13"/><path d="M6 21h12M9 21v-6h6v6M12 8v3"/>',
    adult:'<circle cx="12" cy="8" r="3.6"/><path d="M5 21c.8-4.2 3.6-6.4 7-6.4s6.2 2.2 7 6.4"/>',
    owl:'<circle cx="8.5" cy="10" r="3.4"/><circle cx="15.5" cy="10" r="3.4"/><circle cx="8.5" cy="10" r="1" fill="currentColor"/><circle cx="15.5" cy="10" r="1" fill="currentColor"/><path d="M5 5l3 2M19 5l-3 2M10 16l2 2 2-2M7 21c2-1.4 8-1.4 10 0"/>',
    check:'<path d="M4 12.5l5 5L20 6.5"/>',
    warn:'<path d="M12 3L22 20H2Z"/><path d="M12 10v5M12 18h.01"/>',
    sound:'<path d="M4 10v4h4l5 5V5l-5 5Z"/><path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    paint:'<path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.4-2.2-.7-1.4.2-2.8 1.8-2.8H18a3.5 3.5 0 0 0 3.5-3.5C21.5 7.4 17.2 3 12 3Z"/><circle cx="7.5" cy="10" r="1.2" fill="currentColor"/><circle cx="12" cy="7" r="1.2" fill="currentColor"/><circle cx="16.5" cy="10" r="1.2" fill="currentColor"/>',
    wrench:'<path d="M14.5 6.5a4.2 4.2 0 0 1 5.6-4L17 5.6l1 2.6 2.7.6a4.2 4.2 0 0 1-5.4 4.2L7 21.3a2 2 0 0 1-2.8-2.8Z"/>',
    headset:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="7" rx="2"/><rect x="17" y="14" width="4" height="7" rx="2"/><path d="M19 21c-2 1.4-6 1.8-9 1"/>',
    ruler:'<rect x="2.5" y="9" width="19" height="7" rx="1.5"/><path d="M6.5 9v3M10.5 9v4M14.5 9v3M18.5 9v4"/>',
    flow:'<path d="M4 6h13M13 3l4 3-4 3M20 18H7M11 15l-4 3 4 3"/>',
    bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1.2-1 2.1h-5c0-.9-.3-1.6-1-2.1A6 6 0 0 1 12 3Z"/>',
    leaf:'<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z"/><path d="M5 19c3-6 7-10 12-12"/>',
    battery:'<rect x="3" y="8" width="15" height="9" rx="2"/><path d="M21 11v3M11 9.5L8.5 13H11l-1 3 4-4.5h-2.5Z"/>',
    robot:'<rect x="5" y="9" width="14" height="10" rx="3"/><path d="M12 9V4M8 4h8"/><circle cx="9.5" cy="14" r="1.2" fill="currentColor"/><circle cx="14.5" cy="14" r="1.2" fill="currentColor"/><path d="M9.5 17.5h5"/>',
    tower:'<path d="M9 21l1.5-9h3L15 21M7 12h10l-1.6-5H8.6Z"/><path d="M12 7V3"/>',
    shield:'<path d="M12 3l7 2.5V11c0 5-3 8.4-7 10-4-1.6-7-5-7-10V5.5Z"/><path d="M9 12l2 2 4-4"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5Z"/>',
    weather:'<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 12 3.8 3.8 0 0 0 7 18Z"/><path d="M8 21l1-2M13 21l1-2M18 21l1-2"/>',
    building:'<rect x="6" y="3" width="12" height="18"/><path d="M9.5 7h2M13.5 7h2M9.5 11h2M13.5 11h2M9.5 15h2M13.5 15h2"/>',
    map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14"/>',
    hand:'<path d="M8 21v-7M8 14a2 2 0 0 1 4 0V6a1.8 1.8 0 0 1 3.6 0v5a1.8 1.8 0 0 1 3.4.8c.8 3.4-.6 9.2-5 9.2H8"/>',
    briefcase:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2M3 13h18"/>',
    question:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5A2.6 2.6 0 1 1 12 13v1.5M12 17.5h.01"/>'
  };
  function icon(name, size) {
    const path = ICON_PATHS[name] || ICON_PATHS.plane;
    const s = size || 22;
    return `<svg class="ui-icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  // ---- Puzzle pieces: shaped detailed parts (viewBox 0 0 200 160) ----
  function piece(id) {
    const wrap = (inner, label) => `<svg viewBox="0 0 200 160" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
    switch (id) {
      case "wing": return wrap(`<path d="M14 118 L128 44 Q150 30 164 44 L186 128 Q150 140 92 132 L28 134Z" fill="#d7e5f2" stroke="#7d93ab" stroke-width="4"/>
        <path d="M40 116 L140 58 M66 126 L156 82 M96 132 L172 106" stroke="#8aa4bd" stroke-width="4" fill="none"/>
        <path d="M128 44 L186 128 L164 132 L112 58Z" fill="#0b6bcb" opacity=".35"/>`, "날개 조각");
      case "wheel": return wrap(`<path d="M100 8 L100 62" stroke="#43566d" stroke-width="12" stroke-linecap="round"/>
        <circle cx="100" cy="104" r="48" fill="#17202c"/><circle cx="100" cy="104" r="30" fill="#43566d"/>
        <g stroke="#d7e3ef" stroke-width="7"><path d="M100 78 L100 130 M74 104 L126 104 M82 86 L118 122 M118 86 L82 122"/></g>
        <circle cx="100" cy="104" r="11" fill="#ffd23f"/>`, "바퀴 조각");
      case "tail": return wrap(`<path d="M58 148 L96 22 Q112 4 128 28 L146 148Z" fill="#0b6bcb" stroke="#075a8f" stroke-width="4"/>
        <path d="M76 118 Q104 62 128 42" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
        <circle cx="108" cy="92" r="15" fill="#ffd23f"/>`, "꼬리날개 조각");
      case "prop": return wrap(`<ellipse class="prop-blur" cx="100" cy="80" rx="20" ry="72" fill="#43566d" opacity=".16"/>
        <g class="propeller" stroke="#26364a" stroke-width="17" stroke-linecap="round"><path d="M100 12 L100 148"/><path d="M84 24 L116 136" opacity=".4"/></g>
        <circle cx="100" cy="80" r="19" fill="#ffd23f" stroke="#b98a00" stroke-width="4"/>`, "프로펠러 조각");
      case "window": return wrap(`<rect x="22" y="34" width="156" height="92" rx="44" fill="#eef4fa" stroke="#7d93ab" stroke-width="4"/>
        ${windows(48, 62, 3, 42, 11)}`, "창문 조각");
      case "engine": return wrap(`<g transform="translate(100 80) scale(1.55)">${jetEngine(0, 0, 1, "#0b6bcb")}</g>`, "엔진 조각");
      case "door": return wrap(`<rect x="58" y="12" width="84" height="136" rx="38" fill="#eef4fa" stroke="#7d93ab" stroke-width="5"/>
        <rect x="82" y="34" width="36" height="30" rx="14" fill="#173a5e"/>
        <circle cx="124" cy="88" r="7" fill="#43566d"/><path d="M70 122 L130 122" stroke="#8aa4bd" stroke-width="5"/>`, "문 조각");
      case "tower": return objectSvg("tower");
      case "plane": return aircraft("airliner");
      case "cart": return objectSvg("cart");
      case "sun": return objectSvg("sun");
      case "cloud": return objectSvg("cloud");
      default: return aircraft("airliner");
    }
  }

  function heroScene() {
    const cloud = (x, y, s, cls) => `<g class="hero-cloud ${cls}" transform="translate(${x} ${y}) scale(${s})" fill="#ffffff" opacity=".94">
      <ellipse cx="0" cy="0" rx="62" ry="24"/><ellipse cx="42" cy="-16" rx="48" ry="28"/><ellipse cx="-44" cy="-8" rx="42" ry="20"/></g>`;
    return `<svg class="hero-scene" viewBox="0 0 1200 420" role="img" aria-label="활주로에서 이륙하는 여객기와 관제탑이 있는 항공박물관 풍경" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="heroSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7ec8f7"/><stop offset=".62" stop-color="#cdeeff"/><stop offset="1" stop-color="#fff3d6"/>
        </linearGradient>
        <linearGradient id="heroRunway" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#5b6b84"/><stop offset="1" stop-color="#334155"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="420" fill="url(#heroSky)"/>
      <g class="hero-sun"><circle cx="1046" cy="72" r="42" fill="#ffd23f"/><circle cx="1046" cy="72" r="58" fill="#ffd23f" opacity=".25"/></g>
      ${cloud(170, 78, 1, "cloud-a")}${cloud(560, 52, .72, "cloud-b")}${cloud(920, 118, .9, "cloud-c")}${cloud(330, 132, .55, "cloud-b")}
      <g class="hero-birds" stroke="#33506e" stroke-width="4" fill="none" stroke-linecap="round">
        <path d="M236 118 q14-12 28 0 q14-12 28 0"/><path d="M700 92 q11-10 22 0 q11-10 22 0"/>
      </g>
      <path d="M0 318 Q260 282 520 308 T1200 300 L1200 420 L0 420Z" fill="#8fce7a"/>
      <path d="M0 342 L1200 326 L1200 420 L0 420Z" fill="url(#heroRunway)"/>
      <g class="runway-stripes" fill="#ffffff" opacity=".92">
        ${Array.from({length:9},(_,i)=>`<rect x="${40+i*132}" y="374" width="74" height="10" rx="5" transform="skewX(-18)"/>`).join("")}
      </g>
      <g transform="translate(884 118) scale(.92)">
        <path d="M86 226 L98 96 L126 96 L138 226Z" fill="#e8eef5" stroke="#7d93ab" stroke-width="4"/>
        <path d="M62 96 L162 96 L144 48 L80 48Z" fill="#173a5e"/>
        <path d="M82 58 L142 58 L150 86 L74 86Z" fill="#7dd3fc" opacity=".85"/>
        <path d="M112 48 L112 16" stroke="#43566d" stroke-width="6"/><circle class="beacon" cx="112" cy="12" r="7" fill="#ff3b30"/>
        <rect x="100" y="132" width="24" height="18" fill="#bfe6ff"/><rect x="100" y="168" width="24" height="18" fill="#bfe6ff"/>
      </g>
      <g transform="translate(58 238) scale(.86)">
        <rect x="0" y="58" width="300" height="72" fill="#e8eef5" stroke="#7d93ab" stroke-width="4"/>
        <path d="M-16 58 Q150 8 316 58Z" fill="#0b6bcb"/>
        ${windows(24, 78, 5, 52, 8)}
      </g>
      <g class="hero-plane">
        <g transform="translate(196 138) scale(.84) rotate(-7 320 130)">
          ${airliner("generic", { accent:"#0b6bcb" }).replace(/<svg[^>]*>|<\/svg>/g, "")}
        </g>
      </g>
      <g class="hero-plane-small" opacity=".92">
        <g transform="translate(690 36) scale(.42) rotate(-4 320 130)">
          ${airliner("b787", { accent:"#6a4fd0" }).replace(/<svg[^>]*>|<\/svg>/g, "")}
        </g>
      </g>
    </svg>`;
  }

  function coloringSvg() {
    const plane = airliner("generic", { accent:"#ffffff" }).replace(/<svg[^>]*>|<\/svg>/g, "");
    return `<svg id="colorSvg" viewBox="0 0 640 300" role="img" aria-label="색칠할 여객기와 공항 그림" xmlns="http://www.w3.org/2000/svg">
      <rect class="paint" data-name="하늘" x="0" y="0" width="640" height="300" fill="#dff3ff"/>
      <circle class="paint" data-name="태양" cx="566" cy="52" r="34" fill="#ffe28a"/>
      <g class="paint" data-name="구름" fill="#ffffff"><ellipse cx="110" cy="58" rx="62" ry="24"/><ellipse cx="150" cy="44" rx="44" ry="26"/></g>
      <g transform="translate(0 18)">${plane}</g>
      <g class="paint-regions">
        <path class="paint" data-name="동체" d="M70 150 Q80 112 170 104 L470 100 Q560 104 600 132 Q560 160 460 164 L150 164 Q84 162 70 150Z" fill="#ffffff" opacity=".72"/>
        <polygon class="paint" data-name="날개" points="270,158 400,148 470,228 330,196" fill="#ffffff" opacity=".72"/>
        <polygon class="paint" data-name="꼬리날개" points="84,108 126,38 156,104" fill="#ffffff" opacity=".72"/>
        <ellipse class="paint" data-name="엔진" cx="382" cy="204" rx="52" ry="22" fill="#ffffff" opacity=".72"/>
        <circle class="paint" data-name="창문" cx="300" cy="128" r="13" fill="#ffffff" opacity=".85"/>
        <circle class="paint" data-name="바퀴" cx="362" cy="238" r="17" fill="#ffffff" opacity=".85"/>
      </g>
      <rect class="paint" data-name="활주로" x="0" y="262" width="640" height="38" fill="#cfd8e3"/>
      <g fill="#ffffff"><rect x="60" y="278" width="70" height="7" rx="3"/><rect x="220" y="278" width="70" height="7" rx="3"/><rect x="380" y="278" width="70" height="7" rx="3"/></g>
    </svg>`;
  }

  return { aircraft, aircraftForExhibit, objectSvg, icon, piece, heroScene, coloringSvg, AIRCRAFT_TYPES, ICON_NAMES: Object.keys(ICON_PATHS) };
});

