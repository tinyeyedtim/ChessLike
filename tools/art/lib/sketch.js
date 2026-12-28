import{rng,cv,noise,points,bbox}from'./core.js';
const PAPER='#f3ecdc';
const TONE={light:{body:.0,gold:.12,cloth:.3,fur:0,pearl:0,gem:.45,trim:.2,hole:.95,wood:.45,leaf:.35,eye:0,rock:.2,glow:.0,hair:.22,shade:.3,skin:0},dark:{body:.62,gold:.3,cloth:.72,fur:.12,pearl:.05,gem:.3,trim:.4,hole:1,wood:.6,leaf:.5,eye:0,rock:.45,glow:0,hair:.8,shade:.7,skin:.12}};
const TINT={light:{cloth:'#3f6fb5',gold:'#d8a63a',gem:'#c23b33',trim:'#c23b33',leaf:'#5f8a3d',wood:'#8a6238',glow:'#eeb53c'},dark:{cloth:'#8a2236',gold:'#b57a33',gem:'#5fa35a',trim:'#c0913a',leaf:'#4d6d3a',wood:'#6a4a2c',eye:'#e3b23c',glow:'#eeb53c'}};
const n1=noise(5),n2=noise(8),n3=noise(21);
export class Sketch{
  constructor(x,side='light',o={}){this.x=x;this.side=side;this.o=o;this.r=rng(o.seed??9);this.t=0;this.lead='38,35,40'}
  stroke(pts,w,a,j=1.1){const x=this.x,t=this.t+=17.3;x.lineCap='round';let[px,py]=pts[0];
    for(let i=0;i<pts.length;i++){const k=i/9,[a0,b0]=pts[i],X=a0+(n1(k+t,t)-.5)*j*2,Y=b0+(n2(k+t,t)-.5)*j*2;if(i){const pr=.45+n3(i/6+t,t*2)*.8;x.strokeStyle=`rgba(${this.lead},${Math.min(1,a*pr)})`;x.lineWidth=w*(.55+pr*.55);x.beginPath();x.moveTo(px,py);x.lineTo(X,Y);x.stroke()}px=X;py=Y}}
  part(d,o){const x=this.x,T=o.tone??TONE[this.side][o.k]??0,tint=o.tint??(this.o.tint===0?null:(this.o.tints??TINT[this.side])[o.k]),P=new Path2D(d);
    const tiny=o.thin&&o.r<7,pts=points(d,tiny?2:4),[ax,ay,bx,by]=bbox(pts),f=this.o.far??1;
    x.save();x.clip(P);x.fillStyle=this.o.paper??PAPER;x.fill(P);
    if(o.k==='hole'){x.fillStyle=`rgba(${this.lead},${.8*f})`;x.fill(P)}
    const dk=(X,Y)=>{const n=(X-o.cx)/o.r;let v=o.flat?.12+Math.max(0,n)*.45:n>-.3?Math.pow((n+.3)/1.3,1.35)*.95:Math.pow((-n-.3)/.7,1.4)*.45;if(o.ball)v=v*.7+Math.max(0,(Y-ay)/(by-ay)-.35)*.8;if(!o.flat&&n>.86)v*=.7;return T+(1-T)*v};
    // Tone rubbed in first, then rows of pencil hatching on top.
    if(!tiny){const s=5;for(let Y=ay;Y<by;Y+=s)for(let X=ax;X<bx;X+=s){const v=dk(X+s/2,Y+s/2)*f;x.fillStyle=`rgba(${this.lead},${v*.34*(.7+.6*n1(X/9,Y/9))})`;x.fillRect(X,Y,s,s)}}
    else if(o.k!=='hole'){x.fillStyle=`rgba(${this.lead},${T*.55*f})`;x.fill(P)}
    const hat=(ang,gap,th,k,col)=>{const c=Math.cos(ang),s=Math.sin(ang),mx=(ax+bx)/2,my=(ay+by)/2,L=Math.hypot(bx-ax,by-ay)/2+4;for(let q=-L;q<L;q+=gap*(.75+this.r()*.5)){let u=-L;const t=this.r()*99;while(u<L){const l=7+this.r()*9,X=mx+c*(u+l/2)-s*q,Y=my+s*(u+l/2)+c*q;if(X>ax-9&&X<bx+9&&Y>ay-9&&Y<by+9){const v=(dk(X,Y)-th)/(1-th);if(v>.02){x.strokeStyle=`rgba(${col??this.lead},${Math.min(.85,v*k)*(.6+this.r()*.6)*f})`;x.lineWidth=.7+v*.9;x.beginPath();const b=(this.r()-.5)*1.6;x.moveTo(X-c*l*.6,Y-s*l*.6);x.lineTo(X+c*l*.6+b,Y+s*l*.6+b);x.stroke()}}u+=l}}};
    if(tint){const h=[1,3,5].map(i=>parseInt(tint.slice(i,i+2),16));x.fillStyle=`rgba(${h},${.38*f})`;x.fill(P);if(!tiny)for(const a of[-.9,-.7]){const c=Math.cos(a),s=Math.sin(a);for(let q=0;q<(bx-ax)*(by-ay)/70;q++){const X=ax+this.r()*(bx-ax),Y=ay+this.r()*(by-ay),l=6+this.r()*9;x.strokeStyle=`rgba(${h},${(.25+this.r()*.35)*f})`;x.lineWidth=1.5;x.beginPath();x.moveTo(X-c*l,Y-s*l);x.lineTo(X+c*l,Y+s*l);x.stroke()}}}
    if(o.k!=='hole'&&!tiny){hat(-.95,3,.06,.75);hat(.6,3.4,.42,.6);if(T>.5||o.r>30)hat(.05,3.6,.68,.55)}
    x.restore();
    const w=(tiny?1:o.thin?1.2:1.9)*(this.o.w??1);for(const l of pts){this.stroke(l,w,.95*f,tiny?.4:.9);if(!tiny){this.stroke(l,w*.6,.5*f,2.1)}}
    if(!tiny&&!o.thin&&this.o.over!==0){const l=pts[0];for(let i=0;i<2;i++){const a=(this.r()*(l.length-8))|0,b=Math.min(l.length-1,a+8+(this.r()*14|0)),A=l[a],B=l[b];if(!A||!B)continue;const D=Math.hypot(B[0]-A[0],B[1]-A[1])||1;if(D>90)continue;x.strokeStyle=`rgba(${this.lead},.17)`;x.lineWidth=.9;x.beginPath();x.moveTo(A[0]-(B[0]-A[0])/D*9,A[1]-(B[1]-A[1])/D*9);x.lineTo(B[0]+(B[0]-A[0])/D*9,B[1]+(B[1]-A[1])/D*9);x.stroke()}}}
  line(d,w){const f=this.o.far??1;for(const l of points(d,4)){this.stroke(l,Math.max(.8,w*.85),.82*f,.6)}}
}
/** Paper: grain, fibres, smudges. Draw first, then `grain` last so the pencil breaks up on it. */
export function paper(x,w,h){x.fillStyle=PAPER;x.fillRect(0,0,w,h);const r=rng(4);for(let i=0;i<14;i++){const X=r()*w,Y=r()*h,R=80+r()*260,g=x.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,`rgba(${r()<.5?'150,120,70':'90,88,92'},${.05+r()*.06})`);g.addColorStop(1,'rgba(150,120,70,0)');x.fillStyle=g;x.fillRect(X-R,Y-R,2*R,2*R)}}
export function grain(x,w,h,k=1){const I=x.getImageData(0,0,w,h),d=I.data,r=rng(77),a=noise(61);for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const p=i/4,X=p%w,Y=p/w|0,g=(r()*.55+a(X/1.7,Y/1.7)*.6-.42);const L=(d[i]+d[i+1]+d[i+2])/765,up=g>0?g*(1-L)*105*k:g*13;d[i]+=up;d[i+1]+=up;d[i+2]+=up}x.putImageData(I,0,0)}
export{PAPER};
/** Charcoal on toned paper: soft black, and white chalk where the light falls. */
export class Charcoal extends Sketch{constructor(x,side,o={}){super(x,side,{paper:'#b3a58e',tints:{cloth:side==='dark'?'#a01c1c':undefined,gem:side==='dark'?'#c22a20':undefined,glow:side==='dark'?'#e0341e':'#f3ead2'},...o});this.lead='24,20,20'}
 part(d,o){super.part(d,o);const x=this.x;if(o.k==='hole'||o.k==='glow'||(this.side==='dark'&&o.k==='cloth'))return;const pts=points(d,4),[ax,ay,bx,by]=bbox(pts),P=new Path2D(d),tiny=o.thin&&o.r<7;x.save();x.clip(P);const k=this.o.chalk??(this.side==='dark'?.3:1);
  if(tiny){if(['pearl','eye'].includes(o.k)){x.fillStyle='rgba(255,250,238,.85)';x.fill(P)}}else{const c=Math.cos(-.95),s=Math.sin(-.95),n=(bx-ax)*(by-ay)/13;for(let i=0;i<n;i++){const X=ax+this.r()*(bx-ax),Y=ay+this.r()*(by-ay),m=(X-o.cx)/o.r;let v=1-Math.abs(m+.42)/.42;if(v<=0)continue;if(o.ball)v*=Math.max(0,1.1-(Y-ay)/(by-ay)*1.3);const l=4+this.r()*8;x.strokeStyle='rgba(255,250,238,'+(v*.55*k*(.5+this.r()*.7))+')';x.lineWidth=1+v*1.3;x.beginPath();x.moveTo(X-c*l,Y-s*l);x.lineTo(X+c*l,Y+s*l);x.stroke()}}x.restore()}}
