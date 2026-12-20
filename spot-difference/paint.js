(function(root){
'use strict';
// Clone-based difference renderer. Nothing is drawn from shapes: every
// difference copies real painted pixels from the same painting (a star, a
// boat, a flower, a lit window...), pastes them at a plausible spot through
// a feathered elliptical mask, and matches brightness/saturation to the
// destination. Removals clone nearby background texture over the element;
// colour changes hue-shift the element's own pixels inside the mask.
function rng(seed){let s=seed>>>0||1;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}

// Feathered elliptical alpha mask: fully opaque core, long soft falloff so
// no ellipse edge can be seen against the surrounding paint.
function featherMask(w,h,rand,core){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const o=c.getContext('2d');
  o.save();o.translate(w/2,h/2);o.scale(w/2,h/2);
  const g=o.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba(0,0,0,1)');
  g.addColorStop(core==null?0.52:core,'rgba(0,0,0,0.98)');
  g.addColorStop(0.74,'rgba(0,0,0,0.72)');
  g.addColorStop(0.9,'rgba(0,0,0,0.3)');
  g.addColorStop(1,'rgba(0,0,0,0)');
  o.fillStyle=g;o.beginPath();o.arc(0,0,1,0,7);o.fill();o.restore();
  // break the falloff ring with noise so the blend follows paint grain,
  // not a geometric ellipse
  const img=o.getImageData(0,0,w,h),px=img.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,a=px[i+3]/255;
    if(a>0.02&&a<0.98){
      const n=0.82+rand()*0.36;
      px[i+3]=Math.max(0,Math.min(255,px[i+3]*n));
    }
  }
  o.putImageData(img,0,0);
  return c;
}

function meanColor(ctx,x,y,w,h){
  try{
    const d=ctx.getImageData(Math.max(0,Math.round(x)),Math.max(0,Math.round(y)),
      Math.max(1,Math.round(w)),Math.max(1,Math.round(h))).data;
    let r=0,g=0,b=0,n=0;
    for(let i=0;i<d.length;i+=16){r+=d[i];g+=d[i+1];b+=d[i+2];n++;}
    return[r/n,g/n,b/n];
  }catch(e){return null;}
}

function applyDiff(ctx,img,d,W,H,scale,seed){
  const rand=rng(seed);
  const dw=Math.max(8,d.w/100*W*scale), dh=Math.max(8,d.h/100*H*scale);
  const dx=d.x/100*W-dw/2, dy=d.y/100*H-dh/2;
  // source patch: same relative size, centred on (sx,sy); hue uses itself
  const sw=d.w/100*W, sh=d.h/100*H;
  const sx=(d.op==='hue'?d.x:d.sx)/100*W-sw/2;
  const sy=(d.op==='hue'?d.y:d.sy)/100*H-sh/2;

  const patch=document.createElement('canvas');
  patch.width=Math.ceil(dw);patch.height=Math.ceil(dh);
  const p=patch.getContext('2d');
  const filters=[];
  if(d.op==='hue')filters.push('hue-rotate('+d.hue+'deg)','saturate(1.08)');
  if(d.bright)filters.push('brightness('+d.bright+')');
  if(d.sat)filters.push('saturate('+d.sat+')');
  // gentle colour match: nudge patch brightness toward destination mean
  if(d.op!=='hue'){
    const srcMean=meanColor(ctx,sx,sy,sw,sh);
    const dstMean=meanColor(ctx,dx,dy,dw,dh);
    if(srcMean&&dstMean){
      const lum=c=>0.2126*c[0]+0.7152*c[1]+0.0722*c[2];
      const ratio=lum(dstMean)/Math.max(1,lum(srcMean));
      // only part-way: the cloned element must stay recognisable, and a
      // full match would wash a bright star into dark sky
      const adj=1+(Math.max(0.6,Math.min(1.6,ratio))-1)*(d.op==='remove'?0.85:0.38);
      filters.push('brightness('+adj.toFixed(3)+')');
    }
  }
  if(filters.length)p.filter=filters.join(' ');
  p.save();
  if(d.flip){p.translate(patch.width,0);p.scale(-1,1);}
  // slight overscan so the feathered edge samples real surrounding paint
  p.drawImage(img,sx,sy,sw,sh,0,0,patch.width,patch.height);
  p.restore();
  p.filter='none';
  // grain: faint noise so a scaled patch keeps the painting's tooth
  p.globalCompositeOperation='overlay';
  for(let i=0;i<patch.width*patch.height/26;i++){
    const v=rand()<0.5?0:255;
    p.fillStyle='rgba('+v+','+v+','+v+','+(0.03+rand()*0.05)+')';
    p.fillRect(rand()*patch.width,rand()*patch.height,1.4,1.4);
  }
  if(d.op==='clone'){
    // key the element out of its own background: alpha grows with colour
    // distance from the patch border mean, so only the painted element
    // (star, boat, basket, dog...) travels, not a rectangle of its sky/wall
    try{
      const id=p.getImageData(0,0,patch.width,patch.height),px=id.data;
      let br=0,bg=0,bb=0,bn=0;
      const ring=(x,y)=>{const i=(y*patch.width+x)*4;br+=px[i];bg+=px[i+1];bb+=px[i+2];bn++;};
      for(let x=0;x<patch.width;x+=3){ring(x,1);ring(x,patch.height-2);}
      for(let y=0;y<patch.height;y+=3){ring(1,y);ring(patch.width-2,y);}
      br/=bn;bg/=bn;bb/=bn;
      for(let i=0;i<px.length;i+=4){
        const dist=Math.hypot(px[i]-br,px[i+1]-bg,px[i+2]-bb);
        const a=Math.max(0,Math.min(1,(dist-10)/42));
        const floor=d.key?0.42:0.06;px[i+3]=Math.round(px[i+3]*(floor+(1-floor)*a*a*(3-2*a)));
      }
      p.putImageData(id,0,0);
      // soften keyed edges by a down/up resample through the feather mask
      p.globalCompositeOperation='destination-in';
      p.drawImage(featherMask(patch.width,patch.height,rand,0.62),0,0);
    }catch(e){
      p.globalCompositeOperation='destination-in';
      p.drawImage(featherMask(patch.width,patch.height,rand),0,0);
    }
  }else{
    p.globalCompositeOperation='destination-in';
    p.drawImage(featherMask(patch.width,patch.height,rand,d.op==='remove'?0.34:0.44),0,0);
  }
  ctx.save();
  if(d.op==='hue')ctx.globalAlpha=0.45;
  ctx.drawImage(patch,dx,dy);
  ctx.restore();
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
