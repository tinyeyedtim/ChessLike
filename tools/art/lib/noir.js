import{Comic,INK,dots,word}from'./comic.js';import{points,bbox,rng}from'./core.js';
// Deep shadow with one light from the left, a feathered ink edge, and a thin colored light from behind.
export const BLACK='#07070c';
const L={body:['#cfd3d6','#8d97a3'],gold:['#d9a441','#8a5a1e'],cloth:['#39618f','#1f3658'],fur:['#d5d2cc','#8f8f92'],pearl:['#eee9dc','#9a9a9c'],gem:['#d8202c','#7c0f1a'],trim:['#c3202c','#6e0e18'],hole:[BLACK,BLACK],wood:['#7a5236','#40281c'],leaf:['#4e6a4e','#263a2c'],eye:['#efece2','#efece2'],iris:['#3f7fb5','#3f7fb5'],glow:['#ffb52e','#ffb52e'],rock:['#4a5566','#252c3a'],skin:['#d9b596','#8f6550'],hair:['#8c8a88','#45464c'],shade:['#5b4238','#2a1c1c']};
const D={...L,body:['#59606e','#2a2e3a'],gold:['#a8752c','#5a3812'],cloth:['#a3131f','#560910'],fur:['#6b6a70','#35353c'],gem:['#ff3b2e','#8a0f14'],trim:['#a8752c','#5a3812'],glow:['#ff2a1c','#ff2a1c'],skin:['#a9a5a0','#5c5b60'],hair:['#2f3038','#15151b'],shade:['#26262e','#0c0c12'],wood:['#4a3428','#22160f'],eye:['#ff2a1c','#ff2a1c'],pearl:['#b9b4aa','#5f5f66']};
export class Noir extends Comic{
  constructor(x,side='light',o={}){super(x,side,o);this.g=rng(o.seed??5);this.rim=o.rim??(side==='dark'?'#e0182a':'#7fb2dc');this.P=side==='dark'?D:L}
  part(d,o){const x=this.x,[b,s]=this.P[o.k]??this.P.body,P=new Path2D(d),tiny=o.thin&&o.r<7,pts=points(d,tiny?2:3.5),[ax,ay,bx,by]=bbox(pts),g=this.g,sp=this.o.split??-.02;
    x.save();x.clip(P);
    if(o.eye||o.k==='hole'){x.fillStyle=b;x.fill(P)}
    else if(tiny){x.fillStyle=o.cx-(this.o.mid??160)>18?s:b;x.fill(P)}
    else{const rw=o.thin?1.6:Math.min(5,o.r*.07);x.fillStyle=this.rim;x.fill(P);x.save();x.translate(-rw,-.6);x.fillStyle=BLACK;x.fill(P);x.restore();
      x.fillStyle=BLACK;x.fillRect(ax-1,ay-1,Math.max(0,o.cx+o.r*.55-ax),by-ay+2);
      const e=o.cx+o.r*sp,edge=(off,len,col)=>{x.fillStyle=col;x.beginPath();x.moveTo(ax-2,ay-2);let Y=ay-2;const st=this.o.st??4.5;while(Y<by+st){const w=e+off+Math.sin(Y*.045+o.cx)*o.r*.07;x.lineTo(w,Y);x.lineTo(w+len*(.35+g()*.9),Y+st*.5);Y+=st}x.lineTo(ax-2,by+2);x.fill()};
      edge(o.r*.06,Math.min(26,o.r*.32),s);edge(-o.r*.3,Math.min(18,o.r*.24),b)}
    x.restore();
    for(const l of pts){let A=0;for(let i=1;i<l.length;i++)A+=l[i-1][0]*l[i][1]-l[i][0]*l[i-1][1];this.turn=A>0?-1:1;if(!o.eye)this.brush(l,(tiny?1.3:o.thin?1.9:3.4)*(this.o.w??1),1,BLACK)}
    if(o.eye&&o.k==='glow'){x.save();x.globalCompositeOperation='screen';const X=(ax+bx)/2,Y=(ay+by)/2,r=(bx-ax)*1.5,q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,b+'bb');q.addColorStop(1,b+'00');x.fillStyle=q;x.fillRect(X-r,Y-r,2*r,2*r);x.restore()}}
  line(d,w){for(const l of points(d,3.5))this.brush(l,Math.max(.9,w*1.05)*(this.o.w??1),0,BLACK)}
}
/** Wet night town, layer behind layer. x0..x1 wide, standing on y. */
export function town(x,x0,x1,y,h,layers,win,seed=4){const g=rng(seed);layers.forEach((col,k)=>{const n=layers.length,H=h*(1-k*.2);let X=x0-40;while(X<x1+20){const w=34+g()*66+k*14,t=H*(.38+g()*.6),r=g(),Y=y-t;x.fillStyle=col;x.beginPath();x.moveTo(X,y);x.lineTo(X,Y);
      if(r<.36){x.lineTo(X-5,Y);x.lineTo(X+w*.5,Y-w*(1.1+g()));x.lineTo(X+w+5,Y);x.lineTo(X+w,Y)}else if(r<.62){for(let i=0;i<=6;i++){x.lineTo(X+w*i/7,Y-(i%2?0:11));x.lineTo(X+w*(i+1)/7,Y-(i%2?0:11))}x.lineTo(X+w,Y)}else if(r<.86){x.lineTo(X-7,Y+5);x.lineTo(X+w*.5,Y-w*.5);x.lineTo(X+w*.62,Y-w*.4);x.lineTo(X+w*.62,Y-w*.72);x.lineTo(X+w*.78,Y-w*.72);x.lineTo(X+w*.78,Y-w*.26);x.lineTo(X+w+7,Y+5)}else{x.lineTo(X+w*.3,Y);x.lineTo(X+w*.42,Y-w*.9);x.lineTo(X+w*.48,Y-w*1.7);x.lineTo(X+w*.54,Y-w*.9);x.lineTo(X+w*.7,Y);x.lineTo(X+w,Y)}
      x.lineTo(X+w,y);x.fill();
      if(win)for(let a=Y+16;a<y-14;a+=20+g()*10)for(let b=X+9;b<X+w-10;b+=15)if(g()<.2){x.fillStyle=win[(g()*win.length)|0];x.beginPath();x.moveTo(b,a+11);x.lineTo(b,a+3);x.quadraticCurveTo(b+3.5,a-3,b+7,a+3);x.lineTo(b+7,a+11);x.fill()}
      if(k===n-1){x.strokeStyle='rgba(160,190,220,.25)';x.lineWidth=1.4;for(let i=0;i<w*t/900;i++){const a=X+4+g()*(w-16),b=Y+8+g()*(t-14);x.beginPath();x.moveTo(a,b);x.lineTo(a+5+g()*8,b);x.stroke()}}
      X+=w*(.72+g()*.3)}})}
export function rain(x,X,Y,W,H,n,a=.34,seed=8){const g=rng(seed);x.save();x.lineCap='round';for(let i=0;i<n;i++){const l=26+g()*90,p=X+g()*(W+100),q=Y+g()*H-30;x.strokeStyle=`rgba(205,225,240,${a*(.3+g()*.8)})`;x.lineWidth=.8+g()*1.7;x.beginPath();x.moveTo(p,q);x.lineTo(p-l*.24,q+l);x.stroke()}x.restore()}
export function splash(x,X,Y,r,col,seed=2,n=46){const g=rng(seed);x.fillStyle=col;x.beginPath();for(let i=0;i<=80;i++){const a=i/80*6.283,q=r*(.5+.12*Math.sin(a*5+seed)+.1*Math.sin(a*11)+g()*.1+(g()<.13?.45*g():0));x.lineTo(X+Math.cos(a)*q,Y+Math.sin(a)*q)}x.fill();for(let i=0;i<n;i++){const a=g()*6.283,d=r*(.55+g()*.8),s=r*.09*g()*g()+1.2;x.save();x.translate(X+Math.cos(a)*d,Y+Math.sin(a)*d);x.rotate(a);x.beginPath();x.ellipse(0,0,s*(1+g()*2.4),s,0,0,7);x.fill();x.restore()}}
export{word,dots,INK};
