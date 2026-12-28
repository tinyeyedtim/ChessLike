import{rng,cv,points,bbox}from'./core.js';
export const INK='#120a1c';
const C={light:{body:['#fff8e4','#8fb4e6','#fff'],gold:['#ffc81e','#f07a12','#fff3a0'],cloth:['#1f6bff','#1a2f9e','#6cc4ff'],fur:['#ffffff','#a9c4ea','#fff'],pearl:['#ffffff','#9fc0f0','#fff'],gem:['#ff2d4a','#a00a3c','#ff9aa8'],trim:['#ff2d4a','#a00a3c','#ff9aa8'],hole:['#1b1030','#120a1c','#1b1030'],wood:['#c46a28','#7a3214','#eb9b4e'],leaf:['#38c752','#128040','#9bf07a'],eye:['#fff','#dfe9ff','#fff'],rock:['#8a78c8','#4a3a92','#b7a8ee'],glow:['#ffe94a','#ffb01e','#fff']},
dark:{body:['#4b3a7c','#1e1240','#9a7ff0'],gold:['#ff7a1c','#b52a12','#ffcf5e'],cloth:['#e0163c','#7a0638','#ff6a6a'],fur:['#d9ccff','#7a62c4','#fff'],pearl:['#d9ff5e','#5fae1e','#fff'],gem:['#5dff8a','#0e9a5e','#e0ffe0'],trim:['#ffcf1e','#e07a12','#fff3a0'],hole:['#0c0616','#0c0616','#0c0616'],wood:['#8a3f2a','#4a1a24','#c06a44'],leaf:['#2fae6a','#0e6a4a','#8af0a0'],eye:['#ffee3a','#ff9a1e','#fff'],rock:['#5a3f9e','#2a1a62','#8a6ae0'],glow:['#ffe94a','#ffb01e','#fff']}};
export function dots(x,ax,ay,bx,by,gap,f,col){x.fillStyle=col;let k=0;for(let Y=Math.floor(ay/gap)*gap;Y<by+gap;Y+=gap*.866,k++)for(let X=Math.floor(ax/gap)*gap+(k%2?gap/2:0);X<bx+gap;X+=gap){const r=Math.min(1,Math.max(0,f(X,Y)))*gap*.62;if(r>.35){x.beginPath();x.arc(X,Y,r,0,7);x.fill()}}}
export class Comic{
  constructor(x,side='light',o={}){this.x=x;this.side=side;this.o=o}
  brush(pts,w,closed,col=INK){const x=this.x;x.strokeStyle=col;x.lineCap='round';const n=pts.length;for(let i=1;i<n;i++){const[a,b]=pts[i-1],[c,d]=pts[i],ang=Math.atan2(d-b,c-a);let k;if(closed)k=.75+.55*Math.max(0,this.turn*Math.cos(ang+.7+Math.PI/2)+.25);else{const t=i/n;k=.35+1.05*Math.sin(Math.PI*Math.min(1,t*1.05+.12))}x.lineWidth=Math.max(.7,w*k);x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}}
  part(d,o){const x=this.x,[b,s,h]=(this.o.pal??C[this.side])[o.k]??C[this.side].body,P=new Path2D(d),tiny=o.thin&&o.r<7,pts=points(d,tiny?2:3.5),[ax,ay,bx,by]=bbox(pts);
    x.save();x.clip(P);x.fillStyle=b;x.fill(P);
    if(!tiny&&o.k!=='hole'){const e=o.cx+o.r*.28;
      if(o.ball){x.fillStyle=s;x.fill(P);x.fillStyle=b;x.beginPath();x.arc(o.cx-o.r*.24,(ay+by)/2-o.r*.22,o.r*.98,0,7);x.fill()}
      else{x.fillStyle=s;x.beginPath();x.moveTo(e,ay-2);const m=(by-ay);x.bezierCurveTo(e+o.r*.12,ay+m*.35,e-o.r*.1,ay+m*.65,e+o.r*.04,by+12);x.lineTo(bx+4,by+12);x.lineTo(bx+4,ay-2);x.fill();
        dots(x,Math.max(ax,e-o.r*.55),ay,e+o.r*.1,by+10,this.o.dot??5.5,(X)=>1.05-(e-X)/(o.r*.5),s)}
      // A bright edge light on the dark side, and a shine on the light side
      if(!o.thin){x.fillStyle=h;if(o.r>20&&!o.flat&&o.k!=='rock'){x.globalAlpha=.95;x.beginPath();x.ellipse(o.cx-o.r*.62,(ay+by)/2,Math.max(2,o.r*.055),(by-ay)*.33,0,0,7);x.fill();x.globalAlpha=1}}
    }else if(tiny&&o.k!=='hole'){x.fillStyle=s;x.fillRect(o.cx+o.r*.2,ay,99,by-ay);x.fillStyle=h;x.beginPath();x.arc((ax+bx)/2-o.r*.35,(ay+by)/2-o.r*.35,o.r*.28,0,7);x.fill()}
    x.restore();
    for(const l of pts){let A=0;for(let i=1;i<l.length;i++)A+=l[i-1][0]*l[i][1]-l[i][0]*l[i-1][1];this.turn=A>0?-1:1;this.brush(l,(tiny?1.7:o.thin?2.4:4.6)*(this.o.w??1),1)}}
  line(d,w){for(const l of points(d,3.5))this.brush(l,Math.max(1.1,w*1.25)*(this.o.w??1),0)}
}
/** The picture with a fat outline around the whole figure. */
export function outline(c,e,col){const o=cv(c.width,c.height),x=o.getContext('2d');for(let i=0;i<32;i++)x.drawImage(c,Math.cos(i/32*6.283)*e,Math.sin(i/32*6.283)*e);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,o.width,o.height);x.globalCompositeOperation='source-over';x.drawImage(c,0,0);return o}
export function burst(x,cx,cy,r1,r2,n,seed,sx=1){const r=rng(seed);x.beginPath();for(let i=0;i<n*2;i++){const a=i/n/2*6.283-1.57,R=(i%2?r1:r2*(.8+r()*.4));x.lineTo(cx+Math.cos(a)*R*sx,cy+Math.sin(a)*R)}x.closePath()}
export function word(x,t,X,Y,size,fill,o={}){x.save();x.translate(X,Y);x.rotate(o.rot??0);x.transform(1,0,-.16,1,0,0);x.font=`900 ${size}px Impact, "Arial Black"`;x.textAlign=o.align??'center';x.textBaseline='middle';x.lineJoin='round';const w=o.w??size*.16;x.strokeStyle=INK;x.fillStyle=INK;x.lineWidth=w*1.2;for(let i=0;i<=(o.deep??8);i++)x.strokeText(t,i*.8,i);if(o.edge){x.strokeStyle=o.edge;x.lineWidth=w*.55;x.strokeText(t,0,0)}x.fillStyle=fill;x.fillText(t,0,0);x.restore()}
