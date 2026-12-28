// The bold comic look: saturated color, feathered black shadow, halftone dots, white-edged panels.
import{Noir,town,splash,BLACK}from'./noir.js';import{dots,burst,outline}from'./comic.js';import{PIECE,castle,soldier}from'./shapes.js';import{king}from'./faces.js';import{dragon,tree,tent,birds}from'./bits.js';import{cv,rng}from'./core.js';
export const RED='#e8141c',YE='#ffd400',BL='#0a5cff',WH='#fff';
export const HERO={body:['#ffffff','#8fb8e8'],gold:['#ffc800','#e07800'],cloth:['#0f62ff','#0a2f9a'],fur:['#ffffff','#a8bcd8'],pearl:['#fff','#a8bcd8'],gem:['#ff1a2a','#9a0818'],trim:['#ff1a2a','#9a0818'],wood:['#b8602a','#6a2c10'],leaf:['#2aa84a','#0f5a2a'],skin:['#ffc08a','#d8703a'],hair:['#d8dce4','#7a88a0'],shade:['#a84a24','#4a1c10'],rock:['#5a7ab0','#24407a'],glow:['#ffd400','#ffd400'],eye:['#fff','#fff'],iris:['#0a7aff','#0a7aff']};
export const FOE={body:['#6a6e84','#30324a'],gold:['#ff9a00','#b84200'],cloth:['#f0141c','#8a0410'],fur:['#9a94a0','#48445a'],pearl:['#ffd8a0','#a85a2a'],gem:['#ffe000','#d87800'],trim:['#ff9a00','#b84200'],wood:['#7a3a1c','#3a180c'],leaf:['#3a5a2a','#18280f'],skin:['#f0a070','#b8401c'],hair:['#343044','#16121f'],shade:['#6a1410','#2a0608'],rock:['#4a3a4a','#1c1420'],glow:['#ffe600','#ffe600'],eye:['#ffe600','#ffe600'],iris:['#e8141c','#e8141c']};
export class Bold extends Noir{constructor(x,side,o={}){super(x,side,{split:.16,...o});this.rim=o.rim??(side==='dark'?'#ff5a00':'#3ad0ff');const h={hole:[BLACK,BLACK]};this.P=side==='dark'?{...FOE,...h}:{...HERO,...h};if(o.all){this.P={};for(const k in HERO)this.P[k]=o.all;this.P.hole=[BLACK,BLACK];this.P.glow=o.glow??o.all}}}
export const poly=(x,P,f)=>{x.beginPath();P.forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.closePath();if(f){x.fillStyle=f;x.fill()}};
export const grad=(x,X,Y,X1,Y1,...s)=>{const g=x.createLinearGradient(X,Y,X1,Y1);s.forEach((c,i)=>Array.isArray(c)?g.addColorStop(...c):g.addColorStop(i/(s.length-1),c));return g};
/** A sky with rays from one point and dots that thicken toward the top. */
export const raysky=(x,X,Y,w,h,hx,hy,cols,ray='rgba(255,255,255,.16)',dot='rgba(4,4,30,.6)',gap=13)=>{x.fillStyle=grad(x,0,Y,0,Y+h,...cols);x.fillRect(X,Y,w,h);const L=Math.hypot(w,h)*1.3;for(let i=0;i<26;i+=2){const a=i/26*6.283+.1;poly(x,[[hx,hy],[hx+Math.cos(a)*L,hy+Math.sin(a)*L],[hx+Math.cos(a+.16)*L,hy+Math.sin(a+.16)*L]],ray)}dots(x,X,Y,X+w,Y+h,gap,(p,q)=>.95-(q-Y)/h*1.5,dot)};
export const FIRE=['#5a0410','#d80f1c',[.62,'#ff6a00'],'#ffe000'],DAY=['#0428a8','#0a7aff',[.7,'#2ac0ff'],'#d8f6ff'];
export const smoke=(x,X,Y,w,h,lit,seed,n=30)=>{const g=rng(seed),B=[...Array(n*2)].map(()=>{const t=g()*2-1,k=1-t*t*.7;return[X+t*w,Y-g()*h*k,(.09+.17*g()*k)*Math.min(w,h*1.6)]});const all=(k,f)=>{x.fillStyle=k;for(const q of B){const c=f(q);if(!c)continue;x.beginPath();x.arc(c[0],c[1],c[2],0,7);x.fill()}},low=q=>q[1]>Y-h*.5;all(BLACK,q=>[q[0],q[1],q[2]+7]);all('#1c1220',q=>q);all(lit[1],q=>low(q)&&[q[0]-q[2]*.05,q[1]+q[2]*.3,q[2]*.72]);all(lit[0],q=>q[1]>Y-h*.25&&[q[0]-q[2]*.08,q[1]+q[2]*.52,q[2]*.5]);x.strokeStyle=BLACK;x.lineCap='round';for(const[a,b,q]of B)for(let i=0;i<3;i++){x.lineWidth=2+g()*3.5;const u=-2.7+g()*1.6;x.beginPath();x.arc(a,b,q*(.62+i*.14),u,u+.5+g()*.7);x.stroke()}x.strokeStyle='#5a3a4a';for(const[a,b,q]of B)if(!low([a,b,q])){x.lineWidth=2.5;x.beginPath();x.arc(a,b,q*.9,-2.5,-1.3);x.stroke()}};
export const flames=(x,x0,x1,y,h,seed)=>{const g=rng(seed);for(const[k,m,o]of[[BLACK,1.14,5],['#e8141c',1.05,0],['#ff7a00',.78,0],['#ffe000',.46,0]]){const r=rng(seed);x.fillStyle=k;x.beginPath();x.moveTo(x0-20,y+60);let X=x0-20;while(X<x1+20){const w=26+r()*44,t=h*(.35+r()*.75)*m;x.quadraticCurveTo(X+w*.1,y-t*.4,X+w*.62+o,y-t);x.quadraticCurveTo(X+w*.62,y-t*.36,X+w,y-h*.1*m);X+=w}x.lineTo(x1+20,y+60);x.fill()}};
export const embers=(x,X,Y,w,h,n,seed=3)=>{const g=rng(seed);for(let i=0;i<n;i++){const s=1.5+g()*g()*9,a=X+g()*w,b=Y+g()*h;x.fillStyle=g()<.5?'#ffe600':'#ff7a00';poly(x,[[a,b-s],[a+s*.6,b],[a,b+s],[a-s*.5,b+s*.2]],x.fillStyle)}};
export const bolt=(x,X,Y,s,seed=2,k='#fff')=>{const g=rng(seed),A=[[X,Y]];let a=X,b=Y;for(let i=0;i<8;i++){a+=(i%2?-.42:.62)*s*(.4+g()*.4);b+=s*(.42+g()*.2);A.push([a,b])}const B=A.slice(0,-1).reverse().map(([p,q],i)=>[p+s*.05*(i+1.6),q+4]);for(const[c,w]of[[BLACK,20],[YE,9]]){poly(x,[...A,...B]);x.lineJoin='miter';x.strokeStyle=c;x.lineWidth=w;x.stroke()}poly(x,[...A,...B],k)};
export const hatch=(x,X,Y,w,h,n,m=1)=>{x.strokeStyle=BLACK;for(let i=0;i<n;i++){x.lineWidth=(1+i/n*6)*m;const t=(n-i)/n*w*.62;x.beginPath();x.moveTo(X+w-t,Y+h);x.lineTo(X+w,Y+h-t);x.stroke()}};
export{Noir,town,splash,BLACK,dots,burst,outline,PIECE,castle,soldier,king,dragon,tree,tent,birds,cv,rng};

/** The inked page before the color goes on: black, white and gray, and blood red where `red` allows it. */
export function inked(src, o = {}) {
  const { red = true, dim = 1, power = 1.1 } = o, w = src.width, h = src.height, c = cv(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0);
  const im = x.getImageData(0, 0, w, h), q = im.data;
  for (let i = 0; i < q.length; i += 4) {
    if (!q[i + 3]) continue;
    const [r, g, b] = [q[i], q[i + 1], q[i + 2]], l = (r * 0.34 + g * 0.52 + b * 0.14) / 255, v = 255 * dim * l ** power;
    // Strong reds stay, everything else turns gray.
    const k = red ? Math.max(0, Math.min(1, (r - 1.9 * Math.max(g, b) - 20) / 50)) : 0;
    q[i] = v + (r * 0.8 * dim - v) * k; q[i + 1] = v * (1 - k * 0.94); q[i + 2] = v * 1.02 * (1 - k * 0.92);
  }
  x.putImageData(im, 0, 0); return c;
}
