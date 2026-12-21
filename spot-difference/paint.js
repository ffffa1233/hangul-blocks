(function(root){
'use strict';
// Clone-based difference renderer, polished edition. Nothing is drawn
// from shapes: every difference copies real painted pixels from the same
// painting (a star, a boat, a flower...) into a busy, textured area.
// Patches are drawn 1.35x larger at near-full alpha so a side-by-side
// comparison clearly shows them, while keeping the patch itself from
// reading as a stain or halo:
//  - an irregular noisy mask (no ellipse edge to spot),
//  - clone keying with a near-zero floor, so only the painted element
//    travels and its own background leaves no halo on flat areas,
//  - mild mean/std colour matching toward the destination surround,
//  - destination high-frequency texture laid back over the patch,
//  - grain matched to the painting.
// Removals clone nearby busy texture; colour changes hue-shift the
// element's own pixels (data hue is final degrees, warm elements rotate
// toward red/orange) with alpha weighted by pixel saturation and by
// proximity to the patch's dominant saturated hue, so skin, sleeves and
// pale background inside the patch are barely touched. Flat-background
// colour blobs (gold ground, sky, wall) are not used as differences at
// all; those spots clone or remove a real element instead.
function rng(seed){let s=seed>>>0||1;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}

// Smooth value-noise grid, bilinearly sampled: wobbles the mask radius so
// the blend boundary follows paint grain instead of a geometric ellipse.
function noiseGrid(rand,n){
  const g=[];for(let i=0;i<(n+1)*(n+1);i++)g.push(rand());
  return function(u,v){
    const x=Math.min(n-0.001,Math.max(0,u*n)),y=Math.min(n-0.001,Math.max(0,v*n));
    const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
    const s=t=>t*t*(3-2*t),a=g[yi*(n+1)+xi],b=g[yi*(n+1)+xi+1],
      c=g[(yi+1)*(n+1)+xi],d=g[(yi+1)*(n+1)+xi+1];
    return a+(b-a)*s(xf)+(c-a)*s(yf)+(a-b-c+d)*s(xf)*s(yf);
  };
}
function smoothstep(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}

function stats(px,w,h,ringOnly){
  const mean=[0,0,0],sq=[0,0,0];let n=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(ringOnly){const u=Math.abs(x/w-0.5)*2,v=Math.abs(y/h-0.5)*2;
      if(Math.max(u,v)<0.72)continue;}
    const i=(y*w+x)*4;n++;
    for(let c=0;c<3;c++){mean[c]+=px[i+c];sq[c]+=px[i+c]*px[i+c];}
  }
  const sd=[0,0,0];
  for(let c=0;c<3;c++){mean[c]/=n;sd[c]=Math.sqrt(Math.max(1,sq[c]/n-mean[c]*mean[c]));}
  return{mean,sd};
}

// Box blur via two down/up resamples, for the high-pass texture layer.
function blurred(canvas,w,h){
  const small=document.createElement('canvas');
  small.width=Math.max(2,Math.round(w/6));small.height=Math.max(2,Math.round(h/6));
  small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);
  const out=document.createElement('canvas');out.width=w;out.height=h;
  const o=out.getContext('2d');o.imageSmoothingEnabled=true;
  o.drawImage(small,0,0,w,h);
  return o.getImageData(0,0,w,h).data;
}

function applyDiff(ctx,img,d,W,H,scale,seed){
  const rand=rng(seed);
  const dw=Math.max(10,Math.round(d.w/100*W*scale*1.35));
  const dh=Math.max(10,Math.round(d.h/100*H*scale*1.35));
  const dx=Math.round(d.x/100*W-dw/2), dy=Math.round(d.y/100*H-dh/2);
  const sw=d.w/100*W, sh=d.h/100*H;
  const sx=(d.op==='hue'?d.x:d.sx)/100*W-sw/2;
  const sy=(d.op==='hue'?d.y:d.sy)/100*H-sh/2;

  // source patch pixels
  const patch=document.createElement('canvas');patch.width=dw;patch.height=dh;
  const p=patch.getContext('2d');
  if(d.op==='hue')p.filter='hue-rotate('+d.hue+'deg) saturate(1.12) brightness(1.05)';
  p.save();
  if(d.flip){p.translate(dw,0);p.scale(-1,1);}
  p.drawImage(img,sx,sy,sw,sh,0,0,dw,dh);
  p.restore();p.filter='none';
  const src=p.getImageData(0,0,dw,dh).data;

  // destination pixels (clamped read; diffs are kept inside the canvas)
  const cx=Math.max(0,Math.min(W-dw,dx)), cy=Math.max(0,Math.min(H-dh,dy));
  const dstCanvas=document.createElement('canvas');dstCanvas.width=dw;dstCanvas.height=dh;
  const dc=dstCanvas.getContext('2d');
  dc.drawImage(ctx.canvas,cx,cy,dw,dh,0,0,dw,dh);
  const dstImg=dc.getImageData(0,0,dw,dh), dst=dstImg.data;
  const dstBlur=blurred(dstCanvas,dw,dh);
  const srcBlur=blurred(patch,dw,dh);

  // colour match: patch mean/std nudged toward the destination surround
  const pStat=stats(src,dw,dh,false), dStat=stats(dst,dw,dh,true);
  const matchAmt=d.op==='remove'?0.42:(d.op==='clone'?0.12:0);
  const gain=[0,0,0],shift=[0,0,0];
  for(let c=0;c<3;c++){
    const ratio=Math.max(0.65,Math.min(1.5,dStat.sd[c]/pStat.sd[c]));
    gain[c]=1+(ratio-1)*matchAmt;
    shift[c]=(dStat.mean[c]-pStat.mean[c])*matchAmt;
  }

  // clone keying reference: source patch border mean colour
  let br=0,bg=0,bb=0,bn=0;
  const ring=(x,y)=>{const i=(y*dw+x)*4;br+=src[i];bg+=src[i+1];bb+=src[i+2];bn++;};
  for(let x=0;x<dw;x+=2){ring(x,0);ring(x,dh-1);}
  for(let y=0;y<dh;y+=2){ring(0,y);ring(dw-1,y);}
  br/=bn;bg/=bn;bb/=bn;

  // dominant saturated hue of the destination core (hue op only): pixels
  // of a different hue family (skin, green sleeves, dark background)
  // inside the patch keep their colour instead of taking the shift.
  let domHue=0;
  if(d.op==='hue'){
    let ss=0,cc=0;
    for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
      const u=Math.abs(x/dw-0.5)*2,v=Math.abs(y/dh-0.5)*2;
      if(Math.hypot(u,v)>=0.8)continue;
      const i=(y*dw+x)*4,r0=dst[i],g0=dst[i+1],b0=dst[i+2];
      const mx=Math.max(r0,g0,b0),mn=Math.min(r0,g0,b0);
      const sat=(mx-mn)/Math.max(mx,1);
      if(sat<0.05)continue;
      const ang=Math.atan2(Math.sqrt(3)*(g0-b0),2*r0-g0-b0);
      ss+=Math.sin(ang)*sat;cc+=Math.cos(ang)*sat;
    }
    domHue=Math.atan2(ss,cc);
  }

  const noise=noiseGrid(rand,7), noise2=noiseGrid(rand,13);
  const cap=d.op==='hue'?0.82:(d.op==='remove'?0.98:0.97);
  const core=d.op==='remove'?0.52:(d.op==='clone'?0.58:0.5);

  for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
    const i=(y*dw+x)*4;
    const u=(x+0.5)/dw-0.5, v=(y+0.5)/dh-0.5;
    // irregular radius: angular wobble + fine noise, long soft falloff
    const wob=0.78+0.44*noise(x/dw,y/dh);
    const r=Math.hypot(u*2,v*2)*wob;
    let a=1-smoothstep(core,1.0,r);
    a*=0.9+0.2*noise2(x/dw,y/dh);
    if(a<=0.003)continue;
    if(d.op==='clone'){
      // only the painted element travels; its own background stays behind
      const dist=Math.hypot(src[i]-br,src[i+1]-bg,src[i+2]-bb);
      const key=smoothstep(6,30,dist);
      a*=0.05+0.95*key;
    }
    if(d.op==='hue'){
      // saturated element pixels take the colour change; pale skin and
      // background inside the patch stay almost untouched
      const mx=Math.max(dst[i],dst[i+1],dst[i+2]),mn=Math.min(dst[i],dst[i+1],dst[i+2]);
      const sat=(mx-mn)/Math.max(mx,1);
      const ang=Math.atan2(Math.sqrt(3)*(dst[i+1]-dst[i+2]),2*dst[i]-dst[i+1]-dst[i+2]);
      const prox=Math.max(0,Math.cos(ang-domHue));
      const domW=0.2+0.8*Math.pow(prox,1.5);
      const blend=smoothstep(0.15,0.35,sat);
      a*=(0.4+0.6*smoothstep(0.08,0.35,sat))*((1-blend)+blend*domW);
    }
    a=Math.min(1,a)*cap;
    for(let c=0;c<3;c++){
      let pv=(src[i+c]-pStat.mean[c])*gain[c]+pStat.mean[c]+shift[c];
      // destination texture back over the patch (clone/hue); for removals
      // the cloned texture itself, so the erased element leaves no ghost
      const hp=d.op==='remove'?(src[i+c]-srcBlur[i+c]):(dst[i+c]-dstBlur[i+c]);
      pv+=hp*(d.op==='remove'?0.09:0.09);
      pv+=(rand()-0.5)*5; // grain
      dst[i+c]=Math.max(0,Math.min(255,dst[i+c]*(1-a)+pv*a));
    }
  }
  dc.putImageData(dstImg,0,0);
  ctx.drawImage(dstCanvas,cx,cy);
}

function drawModified(canvas,img,diffs,scale){
  const W=img.naturalWidth,H=img.naturalHeight;
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0,W,H);
  diffs.forEach((d,i)=>applyDiff(ctx,img,d,W,H,scale||1,987+i*613+d.x*31+d.y*17));
}
function drawPlain(canvas,img){
  canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  canvas.getContext('2d').drawImage(img,0,0);
}
const api={drawModified,drawPlain,applyDiff,ops:['clone','remove','hue']};
if(typeof module!=='undefined')module.exports=api;
root.SpotPaint=api;
})(typeof window!=='undefined'?window:globalThis);
