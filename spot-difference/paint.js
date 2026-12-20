(function(root){
'use strict';
// Painterly difference renderer: every difference is drawn into the right-hand
// canvas with soft edges, broken brush strokes and grain, in colours taken from
// the painting itself. No flat sticker shapes.
function rng(seed){let s=seed>>>0||1;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function hexRgb(h){const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255];}
function rgba(h,a){const c=hexRgb(h);return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';}
function mix(h1,h2,t){const a=hexRgb(h1),b=hexRgb(h2);return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')';}

// short curved brush dabs inside an ellipse, colours jittered between palette stops
function dabs(ctx,cx,cy,rx,ry,colors,rand,count,alpha,len,angle){
  ctx.save();ctx.lineCap='round';
  for(let i=0;i<count;i++){
    const a=rand()*Math.PI*2,rr=Math.sqrt(rand());
    const x=cx+Math.cos(a)*rx*rr,y=cy+Math.sin(a)*ry*rr;
    const c=colors[Math.floor(rand()*colors.length)];
    const ang=(angle==null?rand()*Math.PI:angle+(rand()-0.5)*0.9);
    const l=len*(0.5+rand());
    ctx.strokeStyle=rgba(c,alpha*(0.5+rand()*0.8));
    ctx.lineWidth=Math.max(1,len*0.32*(0.6+rand()*0.8));
    ctx.beginPath();ctx.moveTo(x-Math.cos(ang)*l/2,y-Math.sin(ang)*l/2);
    ctx.quadraticCurveTo(x+(rand()-0.5)*l*0.4,y+(rand()-0.5)*l*0.4,x+Math.cos(ang)*l/2,y+Math.sin(ang)*l/2);ctx.stroke();
  }
  ctx.restore();
}
function glow(ctx,cx,cy,r,color,strength){
  const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
  g.addColorStop(0,rgba(color,strength));g.addColorStop(0.45,rgba(color,strength*0.42));g.addColorStop(1,rgba(color,0));
  ctx.save();ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();ctx.restore();
}
function softDisc(ctx,cx,cy,r,color,alpha,rand){
  // irregular-edged painted disc: layered arcs with jittered radius
  for(let layer=0;layer<3;layer++){
    const rr=r*(1-layer*0.16);
    ctx.save();ctx.fillStyle=rgba(color,alpha*(0.35+layer*0.3));ctx.beginPath();
    for(let i=0;i<=14;i++){const a=i/14*Math.PI*2,j=1+(rand()-0.5)*0.14;
      const x=cx+Math.cos(a)*rr*j,y=cy+Math.sin(a)*rr*j;
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.closePath();ctx.fill();ctx.restore();
  }
}
function grain(ctx,cx,cy,rx,ry,colors,rand,count){
  ctx.save();
  for(let i=0;i<count;i++){const a=rand()*7,rr=Math.sqrt(rand());
    ctx.fillStyle=rgba(colors[Math.floor(rand()*colors.length)],0.16+rand()*0.3);
    ctx.fillRect(cx+Math.cos(a)*rx*rr,cy+Math.sin(a)*ry*rr,1.6,1.6);}
  ctx.restore();
}

const painters={
  moon(ctx,x,y,r,c,rand){
    glow(ctx,x,y,r*2.3,c[1]||c[0],0.34);
    // broken halo rings like van Gogh / Rousseau moonlight
    ctx.save();ctx.lineCap='round';
    for(let ring=0;ring<3;ring++){const rr=r*(1.35+ring*0.42);
      for(let i=0;i<9;i++){const a0=rand()*7;
        ctx.strokeStyle=rgba(c[2]||c[0],0.20-ring*0.05);ctx.lineWidth=r*0.16;
        ctx.beginPath();ctx.arc(x,y,rr,a0,a0+0.5+rand()*0.9);ctx.stroke();}}
    ctx.restore();
    softDisc(ctx,x,y,r*0.78,c[0],0.92,rand);
    // crescent shadow so it reads as a second moon, not a sticker circle
    ctx.save();ctx.globalCompositeOperation='destination-out';
    ctx.globalAlpha=0.0;ctx.restore();
    dabs(ctx,x-r*0.35,y-r*0.2,r*0.55,r*0.55,[c[1]||c[0],c[0]],rand,26,0.5,r*0.34,-0.7);
    dabs(ctx,x+r*0.45,y+r*0.35,r*0.4,r*0.4,[c[2]||c[0]],rand,14,0.35,r*0.3,0.8);
    grain(ctx,x,y,r,r,c,rand,40);
  },
  sun(ctx,x,y,r,c,rand){
    glow(ctx,x,y,r*2.5,c[1]||c[0],0.36);
    softDisc(ctx,x,y,r*0.72,c[0],0.9,rand);
    dabs(ctx,x,y,r*1.15,r*1.15,c,rand,60,0.4,r*0.4);
    grain(ctx,x,y,r,r,c,rand,36);
  },
  star(ctx,x,y,r,c,rand){
    glow(ctx,x,y,r*2,c[1]||c[0],0.42);
    softDisc(ctx,x,y,r*0.42,c[0],0.95,rand);
    ctx.save();ctx.lineCap='round';
    for(let i=0;i<7;i++){const a=i/7*Math.PI*2+rand()*0.5,l=r*(0.65+rand()*0.55);
      ctx.strokeStyle=rgba(c[0],0.34);ctx.lineWidth=Math.max(1,r*0.08);
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+Math.cos(a)*l*0.6,y+Math.sin(a)*l*0.6+(rand()-0.5)*3,x+Math.cos(a)*l,y+Math.sin(a)*l);ctx.stroke();}
    ctx.restore();
    dabs(ctx,x,y,r*0.8,r*0.8,c,rand,30,0.45,r*0.3);
  },
  cloud(ctx,x,y,r,c,rand){
    for(let i=0;i<7;i++){const ox=(rand()-0.5)*r*1.7,oy=(rand()-0.5)*r*0.55;
      softDisc(ctx,x+ox,y+oy,r*(0.42+rand()*0.3),c[i%c.length],0.34,rand);}
    dabs(ctx,x,y,r*1.25,r*0.5,c,rand,90,0.4,r*0.42,0);
    grain(ctx,x,y,r*1.2,r*0.5,c,rand,50);
  },
  bird(ctx,x,y,r,c,rand){
    ctx.save();ctx.lineCap='round';ctx.strokeStyle=rgba(c[0],0.88);
    for(let pass=0;pass<3;pass++){
      ctx.lineWidth=r*(0.17-pass*0.04);
      ctx.globalAlpha=0.55+pass*0.2;
      const j=()=>(rand()-0.5)*r*0.12;
      ctx.beginPath();
      ctx.moveTo(x-r+j(),y+r*0.18+j());
      ctx.quadraticCurveTo(x-r*0.45,y-r*0.55+j(),x+j(),y+j());
      ctx.quadraticCurveTo(x+r*0.5,y-r*0.6+j(),x+r*1.05+j(),y+r*0.1+j());
      ctx.stroke();
      // small body
      ctx.beginPath();ctx.moveTo(x-r*0.22,y+r*0.05);
      ctx.quadraticCurveTo(x,y+r*0.3,x+r*0.34,y+r*0.02);ctx.stroke();
    }
    ctx.restore();
  },
  boat(ctx,x,y,r,c,rand){
    ctx.save();
    // sail: soft triangle built from dabs, mast and hull as broken strokes
    ctx.fillStyle=rgba(c[1]||c[0],0.66);ctx.beginPath();
    ctx.moveTo(x,y-r*1.15);ctx.quadraticCurveTo(x+r*0.75,y-r*0.4,x+r*0.62,y+r*0.28);
    ctx.lineTo(x-r*0.08,y+r*0.28);ctx.closePath();ctx.fill();
    ctx.fillStyle=rgba(c[1]||c[0],0.6);ctx.beginPath();
    ctx.moveTo(x-r*0.12,y-r*0.95);ctx.quadraticCurveTo(x-r*0.7,y-r*0.35,x-r*0.55,y+r*0.28);
    ctx.lineTo(x-r*0.1,y+r*0.28);ctx.closePath();ctx.fill();
    ctx.strokeStyle=rgba(c[0],0.9);ctx.lineCap='round';ctx.lineWidth=Math.max(1.4,r*0.09);
    ctx.beginPath();ctx.moveTo(x,y-r*1.25);ctx.lineTo(x,y+r*0.35);ctx.stroke();
    ctx.fillStyle=rgba(c[0],0.85);ctx.beginPath();
    ctx.moveTo(x-r*0.95,y+r*0.34);ctx.lineTo(x+r*0.95,y+r*0.34);
    ctx.quadraticCurveTo(x+r*0.6,y+r*0.78,x,y+r*0.8);
    ctx.quadraticCurveTo(x-r*0.6,y+r*0.78,x-r*0.95,y+r*0.34);ctx.fill();
    ctx.restore();
    dabs(ctx,x,y-r*0.35,r*0.62,r*0.7,[c[1]||c[0],c[0]],rand,36,0.35,r*0.3,-1.2);
    // reflection under hull
    dabs(ctx,x,y+r*1.05,r*0.95,r*0.22,[c[0],c[1]||c[0]],rand,34,0.4,r*0.4,0);
  },
  flower(ctx,x,y,r,c,rand){
    ctx.save();ctx.strokeStyle=rgba(c[2]||'#5d7a42',0.8);ctx.lineCap='round';ctx.lineWidth=Math.max(1.4,r*0.09);
    ctx.beginPath();ctx.moveTo(x,y+r*0.3);ctx.quadraticCurveTo(x+r*0.2,y+r*0.8,x+r*0.04,y+r*1.3);ctx.stroke();ctx.restore();
    // petals as clusters of short thick strokes, broken edges, no outline
    ctx.save();ctx.lineCap='round';
    for(let i=0;i<46;i++){const a=rand()*Math.PI*2,rr=r*(0.25+rand()*0.62);
      const px=x+Math.cos(a)*rr*0.72,py=y+Math.sin(a)*rr*0.72;
      ctx.strokeStyle=rgba(rand()<0.72?c[0]:(c[1]||c[0]),0.5+rand()*0.45);
      ctx.lineWidth=r*(0.16+rand()*0.17);
      ctx.beginPath();ctx.moveTo(px-Math.cos(a)*r*0.2,py-Math.sin(a)*r*0.2);
      ctx.quadraticCurveTo(px,py,px+Math.cos(a)*r*0.24,py+Math.sin(a)*r*0.24);ctx.stroke();}
    ctx.restore();
    softDisc(ctx,x,y,r*0.3,c[1]||'#d9a441',0.92,rand);
    dabs(ctx,x,y,r*0.8,r*0.8,c,rand,34,0.36,r*0.27);
    grain(ctx,x,y,r*0.75,r*0.75,c,rand,26);
  },
  leaf(ctx,x,y,r,c,rand){
    ctx.save();ctx.lineCap='round';
    for(let i=0;i<7;i++){const a=-2.5+i*0.6+(rand()-0.5)*0.35;
      const tx=x+Math.cos(a)*r*0.95,ty=y+Math.sin(a)*r*0.95;
      ctx.strokeStyle=rgba(c[0],0.75);ctx.lineWidth=Math.max(1.2,r*0.06);
      ctx.beginPath();ctx.moveTo(x,y+r*0.55);ctx.quadraticCurveTo(x+Math.cos(a)*r*0.4,y+Math.sin(a)*r*0.4,tx,ty);ctx.stroke();
      for(let j=0;j<9;j++){const t=0.35+rand()*0.65;
        const px=x+Math.cos(a)*r*0.95*t,py=y+r*0.55+(Math.sin(a)*r*0.95-r*0.55)*t;
        const side=rand()<0.5?-1:1,la=a+side*(0.7+rand()*0.5),ll=r*(0.3+rand()*0.3)*(1.1-t*0.5);
        ctx.strokeStyle=rgba(c[Math.floor(rand()*c.length)],0.55+rand()*0.4);
        ctx.lineWidth=r*(0.11+rand()*0.1);
        ctx.beginPath();ctx.moveTo(px,py);
        ctx.quadraticCurveTo(px+Math.cos(la)*ll*0.6,py+Math.sin(la)*ll*0.6,px+Math.cos(la)*ll,py+Math.sin(la)*ll);ctx.stroke();}}
    ctx.restore();
    dabs(ctx,x,y,r*0.85,r*0.85,c,rand,36,0.32,r*0.3);
  },
  window(ctx,x,y,r,c,rand){
    glow(ctx,x,y,r*1.9,c[0],0.4);
    ctx.save();
    const w=r*1.05,h=r*1.4;
    const g=ctx.createLinearGradient(x,y-h/2,x,y+h/2);
    g.addColorStop(0,rgba(c[1]||c[0],0.96));g.addColorStop(1,rgba(c[0],0.9));
    ctx.fillStyle=g;
    ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,r*0.14);ctx.fill();
    // mullion cross, slightly irregular
    ctx.strokeStyle='rgba(60,40,18,0.55)';ctx.lineWidth=Math.max(1.4,r*0.11);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x+(rand()-0.5)*2,y-h/2);ctx.lineTo(x+(rand()-0.5)*2,y+h/2);
    ctx.moveTo(x-w/2,y+(rand()-0.5)*2);ctx.lineTo(x+w/2,y+(rand()-0.5)*2);ctx.stroke();
    ctx.restore();
    dabs(ctx,x,y,r*0.55,r*0.7,c,rand,30,0.4,r*0.28,1.57);
  },
  lamp(ctx,x,y,r,c,rand){
    glow(ctx,x,y,r*2.3,c[0],0.45);
    softDisc(ctx,x,y,r*0.34,c[1]||c[0],0.98,rand);
    dabs(ctx,x,y,r*0.85,r*0.85,c,rand,46,0.42,r*0.3);
    grain(ctx,x,y,r,r,c,rand,34);
  },
  glow(ctx,x,y,r,c,rand){
    glow(ctx,x,y,r*1.8,c[1]||c[0],0.34);
    dabs(ctx,x,y,r*0.95,r*0.95,c,rand,80,0.36,r*0.4);
    grain(ctx,x,y,r,r,c,rand,44);
  },
  reflection(ctx,x,y,r,c,rand){
    ctx.save();ctx.lineCap='round';
    for(let i=0;i<26;i++){const yy=y+(rand()-0.5)*r*1.5;
      const xx=x+(rand()-0.5)*r*1.5,l=r*(0.45+rand()*0.9)*(1-Math.abs(yy-y)/(r*1.6));
      ctx.strokeStyle=rgba(c[Math.floor(rand()*c.length)],0.4+rand()*0.45);
      ctx.lineWidth=Math.max(1.2,r*0.11*(0.6+rand()));
      ctx.beginPath();ctx.moveTo(xx-l/2,yy);
      ctx.quadraticCurveTo(xx,yy+(rand()-0.5)*r*0.14,xx+l/2,yy);ctx.stroke();}
    ctx.restore();
  },
  tint(ctx,x,y,r,c,rand){
    // colour-shift what is already painted: 'color' composite inside a feathered blob
    const size=Math.ceil(r*2.6);
    const off=document.createElement('canvas');off.width=size;off.height=size;
    const o=off.getContext('2d');
    const g=o.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
    g.addColorStop(0,rgba(c[0],0.92));g.addColorStop(0.62,rgba(c[0],0.72));g.addColorStop(1,rgba(c[0],0));
    o.fillStyle=g;o.beginPath();
    for(let i=0;i<=16;i++){const a=i/16*Math.PI*2,j=1+(rand()-0.5)*0.16;
      const px=size/2+Math.cos(a)*size/2*j,py=size/2+Math.sin(a)*size/2*j;
      if(i===0)o.moveTo(px,py);else o.lineTo(px,py);}
    o.closePath();o.fill();
    ctx.save();ctx.globalCompositeOperation='color';ctx.globalAlpha=0.55;
    ctx.drawImage(off,x-size/2,y-size/2);ctx.restore();
    ctx.save();ctx.globalCompositeOperation='overlay';ctx.globalAlpha=0.16;
    ctx.drawImage(off,x-size/2,y-size/2);ctx.restore();
    dabs(ctx,x,y,r*0.9,r*0.9,[c[0]],rand,36,0.22,r*0.34);
  },
  clone(ctx,x,y,r,c,rand,img,d,W,H){
    // clone-stamp a nearby patch over the element, feathered so no hard circle edge
    const sx=(d.x+(d.dx||12))/100*W, sy=(d.y+(d.dy||0))/100*H;
    const size=Math.ceil(r*2.7);
    const off=document.createElement('canvas');off.width=size;off.height=size;
    const o=off.getContext('2d');
    o.drawImage(img,sx-size/2,sy-size/2,size,size,0,0,size,size);
    o.globalCompositeOperation='destination-in';
    const g=o.createRadialGradient(size/2,size/2,size*0.1,size/2,size/2,size/2);
    g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(0.55,'rgba(0,0,0,0.97)');g.addColorStop(0.82,'rgba(0,0,0,0.55)');g.addColorStop(1,'rgba(0,0,0,0)');
    o.fillStyle=g;o.fillRect(0,0,size,size);
    ctx.save();ctx.drawImage(off,x-size/2,y-size/2);ctx.restore();
    // a few strokes sampled from the patch palette to break the seam
    try{
      const px=ctx.getImageData(Math.max(0,Math.min(W-1,Math.round(sx))),Math.max(0,Math.min(H-1,Math.round(sy))),1,1).data;
      const col='#'+[px[0],px[1],px[2]].map(v=>v.toString(16).padStart(2,'0')).join('');
      dabs(ctx,x,y,r*1.05,r*1.05,[col],rand,42,0.3,r*0.36);
    }catch(e){/* tainted canvas: seam strokes skipped */}
  }
};

function drawDiff(ctx,img,d,W,H,scale,seed){
  const rand=rng(seed);
  const x=d.x/100*W, y=d.y/100*H;
  const r=d.r/100*Math.min(W,H)*1.18*scale;
  const fn=painters[d.type]||painters.glow;
  fn(ctx,x,y,r,d.colors||['#e8d9a8'],rand,img,d,W,H);
}
function drawModified(canvas,img,diffs,scale){
  const W=img.naturalWidth,H=img.naturalHeight;
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0,W,H);
  diffs.forEach((d,i)=>drawDiff(ctx,img,d,W,H,scale||1,1234+i*777+d.x*31+d.y*17));
}
function drawPlain(canvas,img){
  canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  canvas.getContext('2d').drawImage(img,0,0);
}
const api={drawModified,drawPlain,drawDiff,painters:Object.keys(painters)};
if(typeof module!=='undefined')module.exports=api;
root.SpotPaint=api;
})(typeof window!=='undefined'?window:globalThis);
