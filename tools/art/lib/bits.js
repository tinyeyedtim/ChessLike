// Things to put in a scene, told to a drawing style R.
import{f1}from'./core.js';import{dot}from'./shapes.js';
const tree=(R,x,y,s,r)=>{R.line(`M${x},${y}v${-14*s}`,2);for(let i=0;i<4;i++){const w=(17-i*3.6)*s,h=y-8*s-i*11*s;R.part(`M${f1(x-w)},${f1(h)}l${f1(w*.3)},-4L${f1(x)},${f1(h-20*s)}L${f1(x+w*.7)},${f1(h-4)}l${f1(w*.3)},4q${f1(-w)},${f1(5*s)} ${f1(-2*w)},0Z`,{k:'leaf',cx:x,r:w,thin:1})}};
const tent=(R,x,y,s)=>{R.part(`M${x-34*s},${y}Q${x-8*s},${y-22*s} ${x},${y-58*s}Q${x+8*s},${y-22*s} ${x+34*s},${y}Z`,{k:'body',cx:x,r:34*s});R.part(`M${x-15*s},${y}Q${x-3*s},${y-24*s} ${x},${y-52*s}Q${x+3*s},${y-24*s} ${x+15*s},${y}Z`,{k:'cloth',cx:x,r:15*s});R.part(`M${x},${y-34*s}L${x-6*s},${y}h${12*s}Z`,{k:'hole',cx:x,r:6*s,thin:1});R.line(`M${x-34*s},${y}l-9,5M${x+34*s},${y}l9,5M${x},${y-58*s}v${-16*s}`,1.4);R.part(`M${x},${y-74*s}l${15*s},${5*s}l${-15*s},${5*s}Z`,{k:'cloth',cx:x+6,r:7,thin:1})};
const dragon=(R,x,y,s,f=1,fire=0)=>{const P=(a,b)=>f1(x+a*s*f)+','+f1(y+b*s);
  // A tube along a curve, thick in the chest and thin at the tail
  const K=[[-150,8,1],[-128,30,4],[-96,38,7],[-62,26,12],[-26,8,19],[8,2,22],[34,-10,17],[50,-32,11],[62,-52,9],[78,-60,9]],C=[];
  for(let i=0;i<K.length-1;i++){const a=K[Math.max(0,i-1)],b=K[i],c=K[i+1],d=K[Math.min(K.length-1,i+2)];for(let q=0;q<8;q++){const u=q/8;C.push([0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u)))}}C.push(K.at(-1));
  const side=(m)=>C.map((p,i)=>{const a=C[Math.max(0,i-1)],b=C[Math.min(C.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]-(b[1]-a[1])/L*p[2]*m,p[1]+(b[0]-a[0])/L*p[2]*m]});
  const poly=(l)=>'M'+l.map(p=>P(...p)).join('L')+'Z',top=side(-1),bot=side(1);
  const wing=(ox,oy,k,o)=>{const T=[[-104,-92],[-120,-40],[-84,-14],[-46,-2]].map(([a,b])=>[ox+a*k,oy+b*k]),e=[ox-18*k,oy-88*k];
    R.part('M'+P(ox+12,oy+8)+'Q'+P(ox+16*k,oy-50*k)+' '+P(...e)+'Q'+P(ox-60*k,oy-104*k)+' '+P(...T[0])+'Q'+P(ox-92*k,oy-62*k)+' '+P(...T[1])+'Q'+P(ox-86*k,oy-40*k)+' '+P(...T[2])+'Q'+P(ox-58*k,oy-22*k)+' '+P(...T[3])+'Q'+P(ox-22*k,oy-6*k)+' '+P(ox-14,oy+12)+'Z',{k:'cloth',cx:x+(ox-50*k)*s*f,r:70*k*s});
    for(const q of T)R.line('M'+P(...e)+'Q'+P((e[0]+q[0])/2+6,(e[1]+q[1])/2-8)+' '+P(...q),1.7);R.line('M'+P(...e)+'l'+f1(3*s*f)+','+f1(-11*s)+'l'+f1(5*s*f)+','+f1(12*s),1.8)};
  wing(26,-8,.8);
  R.line('M'+P(-20,22)+'L'+P(-30,42)+'L'+P(-20,52)+'M'+P(-20,52)+'l'+f1(9*s*f)+','+f1(3*s)+'M'+P(-20,52)+'l'+f1(-2*s*f)+','+f1(8*s)+'M'+P(20,18)+'L'+P(28,38)+'L'+P(42,42)+'M'+P(28,38)+'l'+f1(12*s*f)+','+f1(11*s)+'M'+P(28,38)+'l'+f1(2*s*f)+','+f1(12*s),4*Math.min(1.5,s));
  for(let i=6;i<C.length-3;i+=4){const p=top[i],q=top[i+3],m=C[i+1];R.part('M'+P(...p)+'L'+P((p[0]+q[0])/2-5,(p[1]+q[1])/2-4-m[2]*.45)+'L'+P(...q)+'Z',{k:'trim',cx:x+p[0]*s*f,r:5,thin:1})}
  R.part('M'+P(-146,8)+'L'+P(-172,-8)+'L'+P(-162,10)+'L'+P(-170,28)+'Z',{k:'cloth',cx:x-160*s*f,r:14*s});
  R.part(poly([...top,...bot.slice().reverse()]),{k:'body',cx:x-10*s*f,r:80*s,flat:1});
  let d='';for(let i=16;i<C.length-6;i+=2){const p=bot[i],c=C[i];d+='M'+P(...p)+'L'+P(p[0]+(c[0]-p[0])*.55,p[1]+(c[1]-p[1])*.55)}for(let i=12;i<C.length-8;i+=3)d+='M'+P(C[i][0]-4,C[i][1]-5)+'q'+f1(4*s*f)+','+f1(6*s)+' '+f1(8*s*f)+',0';R.line(d,1);
  if(fire)R.part('M'+P(112,-44)+'Q'+P(140,-58)+' '+P(176,-40)+'Q'+P(160,-36)+' '+P(190,-14)+'Q'+P(160,-22)+' '+P(166,2)+'Q'+P(144,-22)+' '+P(112,-38)+'Z',{k:'glow',cx:x+150*s*f,r:36*s});
  R.part('M'+P(68,-50)+'Q'+P(66,-74)+' '+P(84,-74)+'L'+P(114,-58)+'L'+P(120,-49)+'L'+P(96,-47)+'L'+P(114,-41)+'L'+P(108,-36)+'L'+P(84,-40)+'Z',{k:'body',cx:x+90*s*f,r:22*s});
  R.part('M'+P(74,-70)+'Q'+P(62,-84)+' '+P(46,-88)+'Q'+P(62,-94)+' '+P(84,-74)+'Z',{k:'trim',cx:x+66*s*f,r:9,thin:1});
  R.line('M'+P(84,-66)+'L'+P(97,-61)+'M'+P(98,-48)+'l'+f1(2*s*f)+','+f1(4*s)+'M'+P(105,-49)+'l'+f1(2*s*f)+','+f1(4*s)+'M'+P(110,-53)+'h'+f1(2*s*f),1.8);R.part(dot(x+91*s*f,y-60*s,2.6*s),{k:'glow',cx:x+91*s*f,r:3,thin:1});
  wing(6,-8,1)};
const birds=(R,x,y,n,g)=>{let d='';for(let i=0;i<n;i++){const a=x+g()*190,b=y+g()*90,s=5+g()*8;d+=`M${f1(a-s)},${f1(b-s*.3)}q${f1(s*.6)},${f1(-s*.5)} ${f1(s)},${f1(s*.4)}q${f1(s*.4)},${f1(-s*.9)} ${f1(s)},${f1(-s*.4)}`}R.line(d,1.5)};
export{tree,tent,dragon,birds};
