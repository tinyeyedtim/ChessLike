import{f1,rng}from'./core.js';
// Every shape is told to R (a style): R.part(path,{k:material,cx,r}) and R.line(path,width)
const CX=160,FL=414,E=.17;
const prof=(L)=>(h)=>{if(h<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(h<=L[i][0]){let t=(h-L[i-1][0])/(L[i][0]-L[i-1][0]);if(L[i][2]!==0)t=t*t*(3-2*t);return L[i-1][1]+(L[i][1]-L[i-1][1])*t}return L[L.length-1][1]};
function lathe(L,cx=CX,fl=FL){const p=prof(L),a=L[0][0],b=L[L.length-1][0],n=Math.max(4,Math.ceil((b-a)/4)),l=[],r=[];for(let i=0;i<=n;i++){const h=a+(b-a)*i/n;l.push(`${f1(cx-p(h))},${f1(fl-h)}`);r.unshift(`${f1(cx+p(h))},${f1(fl-h)}`)}const R0=p(a),R1=p(b);return`M${l.join('L')}A${f1(R1)},${f1(R1*E)} 0 0 1 ${r[0]}L${r.join('L')}A${f1(R0)},${f1(R0*E)} 0 0 1 ${l[0]}Z`}
const at=(p,th,h)=>{const r=p(h);return[CX+r*Math.sin(th),FL-h+r*E*Math.cos(th)]};
const arc=(p,h,a=-1.5,b=1.5)=>{let d='';for(let i=0;i<=16;i++){const q=at(p,a+(b-a)*i/16,h);d+=(i?'L':'M')+f1(q[0])+','+f1(q[1])}return d};
const up=(p,th,h0,h1)=>{let d='';for(let i=0;i<=14;i++){const q=at(p,th,h0+(h1-h0)*i/14);d+=(i?'L':'M')+f1(q[0])+','+f1(q[1])}return d};
const dot=(x,y,a,b=a)=>`M${f1(x-a)},${f1(y)}a${f1(a)},${f1(b)} 0 1,0 ${f1(2*a)},0a${f1(a)},${f1(b)} 0 1,0 ${f1(-2*a)},0Z`;
const P=(R,L,k='body')=>{const rs=Math.max(...L.map(x=>x[1]));R.part(lathe(L),{k,cx:CX,r:rs});return prof(L)};
function studs(R,r,h,n,s,k='gold'){const p=()=>r;for(let i=0;i<n;i++){const t=-1.35+2.7*i/(n-1),q=at(p,t,h),c=Math.cos(t);R.part(dot(q[0],q[1],Math.max(1.2,s*c),s),{k,cx:q[0],r:s,thin:1})}}
function base(R){
  let p=P(R,[[0,94],[6,99],[18,97],[24,88]]);R.line(arc(p,9),1.6);R.line(arc(p,14),1);
  for(let i=-9;i<=9;i++)R.line(up(p,i*.155,9,14),1);
  p=P(R,[[24,84],[31,92],[38,84]]);R.line(arc(p,31),1);
  p=P(R,[[38,76],[50,74]],'gold');studs(R,75.5,44,13,4,'gem');P(R,[[50,79],[56,79]]);
}
function body(R,top,rt,bot=66,o={}){
  const L=[[56,bot],[56+(top-56)*.42,rt+(bot-rt)*.3],[top,rt]],p=P(R,L,'cloth'),H=top-56;
  // Folds, an embroidered hem, and a front panel with a coat of arms.
  for(const t of[-1.25,-1.02,-.8,.8,1.02,1.25])R.line(up(p,t,58,top-4),1.4);
  for(const t of[-1.12,-.9,.9,1.12])R.line(up(p,t,60,56+H*.55),.9);
  R.line(arc(p,64),1.3);R.line(arc(p,74),1.3);
  for(let i=0;i<22;i++){const t=-1.4+2.8*i/21,a=at(p,t,64),b=at(p,t+.065,74),c=at(p,t+.13,64);R.line(`M${f1(a[0])},${f1(a[1])}L${f1(b[0])},${f1(b[1])}L${f1(c[0])},${f1(c[1])}`,.8)}
  if(!o.plain){const e=(s,h)=>at(p,s*.52,h).map(f1).join(',');let l=[],r=[];for(let i=0;i<=10;i++){const h=76+(top-82)*i/10;l.push(e(-1,h));r.unshift(e(1,h))}R.part(`M${l.join('L')}L${r.join('L')}Z`,{k:'body',cx:CX,r:40,flat:1});
    R.line(up(p,-.42,80,top-9),.9);R.line(up(p,.42,80,top-9),.9);
    const y=FL-(76+(top-76)*.27),s=Math.min(1,(top-56)/110);R.part(`M${160-15*s},${y-16*s}h${30*s}v${15*s}q${-1*s},${14*s} ${-15*s},${20*s}q${-14*s},${-6*s} ${-15*s},${-20*s}Z`,{k:'trim',cx:160,r:16,thin:1});R.line(`M160,${y-14*s}v${31*s}M${160-14*s},${y-3*s}h${28*s}`,1.3);
    for(let h=y-28*s;h>FL-top+14;h-=13)R.line(`M160,${h-5}l3.5,5l-3.5,5l-3.5,-5Z`,.9)}
  return p}
function collar(R,h,r){P(R,[[h,r*.62],[h+5,r],[h+13,r*1.02],[h+19,r*.66]]);const p=()=>r*1.01;R.line(arc(p,h+7),1);R.line(arc(p,h+11),1);for(let i=-7;i<=7;i++)R.line(up(p,i*.19,h+7,h+11),.8)}
export const PIECE={
p(R){base(R);body(R,140,26);collar(R,138,46);const y=FL-203;
  // A foot soldier's helmet, with a plume.
  R.part(`M158,${y-40}C150,${y-66} 170,${y-84} 200,${y-78}C222,${y-72} 232,${y-50} 224,${y-26}C216,${y-44} 200,${y-52} 186,${y-46}Z`,{k:'cloth',cx:185,r:40});for(let i=0;i<9;i++)R.line(`M${166+i*3},${y-46}Q${182+i*4},${y-72+i*3} ${198+i*3},${y-72+i*5}`,.9);
  R.part(dot(160,y,46,46),{k:'body',cx:160,r:46,ball:1});
  R.part(`M154,${y-46}h12v40h-12Z`,{k:'gold',cx:160,r:6,thin:1});
  R.part(`M115,${y-6}Q160,${y+10} 205,${y-6}l-1,14Q160,${y+25} 116,${y+8}Z`,{k:'gold',cx:160,r:46,flat:1});
  R.part(`M122,${y+1}Q138,${y+7} 153,${y+8}v5Q136,${y+12} 123,${y+6}ZM167,${y+8}Q182,${y+7} 198,${y+1}l-1,5Q184,${y+12} 167,${y+13}Z`,{k:'hole',cx:160,r:46,thin:1});
  for(let i=0;i<4;i++)for(const s of[-1,1])R.part(dot(160+s*(8+i*7),y+26-i*.6,2,4),{k:'hole',cx:160,r:4,thin:1});
  for(let i=0;i<7;i++){const t=-1.1+i*.366;R.part(dot(160+42*Math.sin(t),y-12+8*Math.cos(t),2.2),{k:'gem',cx:160,r:3,thin:1})}
  R.line(`M126,${y-20}Q134,${y-36} 148,${y-41}M172,${y-41}Q188,${y-36} 195,${y-19}`,1.2)},
r(R){base(R);const p=P(R,[[56,68],[96,53],[164,48],[172,50]]);const bricks=(p,a,b,g)=>{let k=0;for(let h=a;h<b;h+=g,k++){R.line(arc(p,h,-1.45,1.45),1);for(let i=-5;i<=5;i++){const t=i*.3+(k%2?.15:0);if(Math.abs(t)<1.4)R.line(up(p,t,h,Math.min(b,h+g)),1)}}};bricks(p,60,170,11);
  // Door, ivy, a hanging banner.
  R.part(`M144,${FL-62}v-26q16,-24 32,0v26q-16,5 -32,0Z`,{k:'wood',cx:160,r:17});R.line(`M152,${FL-61}v-36M160,${FL-60}v-40M168,${FL-61}v-36M145,${FL-82}q15,4 30,0`,1.2);R.part(dot(170,FL-76,2),{k:'gold',cx:170,r:2,thin:1});
  R.part(`M140,${FL-160}h40v46l-10,-7l-10,11l-10,-11l-10,7Z`,{k:'cloth',cx:160,r:26});R.line(`M136,${FL-161}h48`,3);R.line(`M160,${FL-154}v28M148,${FL-143}h24M144,${FL-156}v36M176,${FL-156}v36`,1.2);
  const g=rng(5);let d='';for(let i=0;i<34;i++){const h=60+i*3,x=198-i*.5+Math.sin(i*.6)*5-(h-60)*.12,y=FL-h;d+=`M${f1(x)},${f1(y)}l${f1(1.5-g()*3)},-3.4`;R.part(dot(x+(g()-.5)*13,y+(g()-.5)*5,3.4,2.4),{k:'leaf',cx:x,r:4,thin:1})}R.line(d,1);
  const q=P(R,[[170,52],[182,68],[238,68]]);bricks(q,184,236,10.5);for(let i=-3;i<=3;i++){const a=at(q,i*.42,180);R.part(`M${f1(a[0]-5)},${f1(a[1]+7)}v-12h10v12q-5,5 -10,0Z`,{k:'body',cx:a[0],r:6,thin:1})}
  for(const t of[-.62,.62]){const a=at(q,t,204);R.part(`M${f1(a[0]-3)},${f1(a[1])}v-17q3,-6 6,0v17Z`,{k:'hole',cx:a[0],r:3,thin:1})}
  R.part(dot(160,FL-238,68,68*E),{k:'hole',cx:160,r:68,flat:1});
  for(const[t,w]of[[-1.25,9],[-.72,17],[0,22],[.72,17],[1.25,9]]){const a=at(()=>68,t,238);R.part(`M${f1(a[0]-w/2-1)},${f1(a[1]+1)}v-29h${w+2}v29Z`,{k:'body',cx:a[0],r:w});R.line(`M${f1(a[0]-w/2)},${f1(a[1]-14)}h${w}M${f1(a[0])},${f1(a[1]-14)}v-14M${f1(a[0]-w/2-2)},${f1(a[1]-25)}h${w+4}`,1)}
  R.line(`M160,${FL-262}v-66`,3.4);R.part(`M161,${FL-327}q18,-9 34,0t26,-3l-9,13l9,13q-14,6 -28,0t-32,2Z`,{k:'cloth',cx:185,r:34});R.line(`M170,${FL-316}q14,-7 34,-1`,1)},
n(R){base(R);const y=FL;P(R,[[56,66],[86,54],[96,56]]);const p=P(R,[[92,60],[104,60]],'gold');studs(R,60,98,11,3.4,'gem');
  // Mane behind the neck, then the head, then the armor on it.
  R.part(`M150,${y-318}C112,${y-300} 74,${y-262} 66,${y-206}l12,-6C60,${y-178} 60,${y-150} 66,${y-126}l12,-10C72,${y-118} 78,${y-106} 88,${y-98}L128,${y-104}L160,${y-280}Z`,{k:'cloth',cx:110,r:50});
  for(let i=0;i<20;i++){const t=i/19;R.line(`M${f1(146-t*42)},${f1(y-304+t*196)}Q${f1(112-t*30)},${f1(y-296+t*186)} ${f1(88-t*16+(i%3)*5)},${f1(y-252+t*140)}`,1.1)}
  R.part(`M100,${y-100}C94,${y-168} 104,${y-236} 142,${y-282}L134,${y-326}L162,${y-300}L184,${y-326}L188,${y-286}C222,${y-266} 244,${y-228} 260,${y-196}C268,${y-178} 262,${y-160} 246,${y-156}C232,${y-152} 222,${y-160} 210,${y-166}C196,${y-172} 186,${y-170} 178,${y-162}C192,${y-146} 212,${y-128} 218,${y-100}Q159,${y-86} 100,${y-100}Z`,{k:'body',cx:176,r:86});
  R.line(`M112,${y-112}C110,${y-170} 122,${y-226} 150,${y-262}M178,${y-162}C168,${y-178} 164,${y-196} 168,${y-216}M140,${y-104}C140,${y-130} 150,${y-150} 172,${y-168}M196,${y-104}C190,${y-124} 180,${y-138} 170,${y-146}M206,${y-172}q14,-3 26,2t18,2`,1.5);
  R.line(`M142,${y-318}q6,12 16,18M178,${y-316}q-3,14 -4,20`,1.2);
  // Neck armor in overlapping plates
  for(let i=0;i<5;i++){const h=y-112-i*27,x=106+i*i*1.1+i*1.5;R.part(`M${x-4},${h}Q${x+22},${h+13} ${x+48-i*2},${h-1}l-1,-19Q${x+20},${h-8} ${x-2},${h-21}Z`,{k:'gold',cx:x+20,r:30,flat:1});R.part(dot(x+4,h-9,2),{k:'gem',cx:x,r:2,thin:1});R.part(dot(x+40-i*2,h-8,2),{k:'gem',cx:x,r:2,thin:1})}
  R.part(`M160,${y-292}L186,${y-286}C214,${y-268} 234,${y-236} 248,${y-206}C240,${y-196} 230,${y-196} 222,${y-200}C214,${y-216} 204,${y-226} 192,${y-228}C178,${y-232} 166,${y-262} 160,${y-292}Z`,{k:'gold',cx:206,r:44,flat:1});R.line(`M172,${y-284}C196,${y-262} 222,${y-228} 236,${y-204}M180,${y-262}l12,-8M194,${y-246}l13,-9M208,${y-232}l12,-8`,1.2);
  R.part(`M190,${y-282}l20,-40l-7,45Z`,{k:'gem',cx:200,r:10});R.line(`M194,${y-288}l10,3M198,${y-298}l8,2M202,${y-307}l5,2`,1);
  R.part(`M184,${y-240}q12,-15 28,-4q-6,14 -28,4Z`,{k:'eye',cx:198,r:12,thin:1});R.part(dot(199,y-241,4.6,5.4),{k:'hole',cx:198,r:5,thin:1});R.line(`M180,${y-248}l36,9`,4);
  R.part(`M240,${y-186}q10,-6 14,4q-6,8 -14,-4Z`,{k:'hole',cx:246,r:7,thin:1});
  R.line(`M212,${y-167}q20,-8 44,1M222,${y-170}v6M230,${y-171}v7M238,${y-171}v7`,1.5);
  R.line(`M168,${y-262}L184,${y-170}M236,${y-206}L216,${y-168}M176,${y-206}Q200,${y-192} 226,${y-190}`,4.5);R.part(dot(180,y-192,6),{k:'gem',cx:180,r:6})},
b(R){base(R);body(R,180,26);P(R,[[176,30],[184,30]],'gold');collar(R,183,48);const y=FL;
  R.part(`M132,${y-204}C88,${y-246} 122,${y-300} 160,${y-330}C198,${y-300} 232,${y-246} 188,${y-204}Q160,${y-194} 132,${y-204}Z`,{k:'body',cx:160,r:52});
  R.part(`M122,${y-216}Q160,${y-200} 198,${y-216}l5,-15Q160,${y-214} 117,${y-231}Z`,{k:'gold',cx:160,r:44,flat:1});for(let i=-4;i<=4;i++)R.part(dot(160+i*8.8,y-214-Math.abs(i)*Math.abs(i)*.55,2.8),{k:'gem',cx:160,r:3,thin:1});
  R.part(`M151,${y-222}L151,${y-320}L160,${y-329}L169,${y-320}L169,${y-222}Q160,${y-219} 151,${y-222}Z`,{k:'cloth',cx:160,r:20,flat:1});
  R.part(`M155,${y-300}h10v14h12v10h-12v26h-10v-26h-12v-10h12Z`,{k:'gold',cx:160,r:14,thin:1});
  for(const s of[-1,1]){R.line(`M${160+s*18},${y-236}q${s*20},-12 ${s*14},-30q${-s*10},-8 ${-s*12},4q${s*2},8 ${s*7},3M${160+s*20},${y-274}q${s*12},-8 ${s*6},-20q${-s*8},-4 ${-s*8},5`,1.3)}
  R.line(`M176,${y-306}L204,${y-262}`,6);
  R.part(dot(160,y-338,11),{k:'gold',cx:160,r:11,ball:1});R.line(`M150,${y-338}q10,5 20,0`,1);
  // A stole with fringes
  for(const s of[-1,1]){const x=160+s*30;R.part(`M${x-7},${y-184}q${s*8},34 ${s*4},62h15q${s*3},-30 ${-s*5},-62Z`,{k:'gold',cx:x,r:10});R.line(`M${x-2+s*4},${y-122}v8M${x+3+s*4},${y-122}v8M${x+s*2},${y-150}h8M${x+4+s*2},${y-155}v11`,1.1)}},
q(R){base(R);body(R,212,28);P(R,[[204,32],[213,32]],'gold');studs(R,32,208,7,2.8,'gem');collar(R,214,50);const y=FL;
  R.line(`M124,${y-216}q36,40 72,0`,1.4);for(let i=0;i<9;i++){const t=i/8;R.part(dot(126+68*t,y-212+Math.sin(t*3.14)*20,3.2),{k:'pearl',cx:160,r:3,thin:1})}R.part(`M160,${y-188}l7,8l-7,12l-7,-12Z`,{k:'gem',cx:160,r:7,thin:1});
  R.part(`M126,${y-236}C122,${y-268} 104,${y-300} 90,${y-330}L122,${y-308}L128,${y-346}L160,${y-312}L192,${y-346}L198,${y-308}L230,${y-330}C216,${y-300} 198,${y-268} 194,${y-236}Q160,${y-226} 126,${y-236}Z`,{k:'body',cx:160,r:66});
  R.part(`M123,${y-246}Q160,${y-233} 197,${y-246}l5,-18Q160,${y-250} 118,${y-264}Z`,{k:'gold',cx:160,r:46,flat:1});for(let i=-3;i<=3;i++)R.part(`M${160+i*11},${y-249-i*i*.7}l4.4,-5l-4.4,-5l-4.4,5Z`,{k:'gem',cx:160,r:4,thin:1});
  R.line(`M112,${y-300}q8,14 12,30M130,${y-326}q0,26 4,54M190,${y-326}q0,26 -4,54M208,${y-300}q-8,14 -12,30M138,${y-274}q-8,-14 2,-20q8,2 3,9M182,${y-274}q8,-14 -2,-20q-8,2 -3,9`,1.2);
  R.part(`M160,${y-306}l9,14l-9,16l-9,-16Z`,{k:'gem',cx:160,r:9});R.line(`M151,${y-292}h18`,1);
  for(const[x,h]of[[90,336],[128,353],[192,353],[230,336]])R.part(dot(x,y-h,8.5),{k:'pearl',cx:x,r:9,ball:1});R.part(dot(160,y-324,12),{k:'gold',cx:160,r:12,ball:1})},
k(R){base(R);body(R,212,32,68);P(R,[[204,36],[214,36]],'gold');studs(R,36,209,7,3,'gem');
  // A fur collar with little tails
  P(R,[[212,40],[220,58],[234,58],[242,40]],'fur');for(let i=-5;i<=5;i++){const x=160+54*Math.sin(i*.27),h=FL-226+9*Math.cos(i*.27);R.part(`M${f1(x-2.6)},${f1(h-6)}h5.2l-2.6,13Z`,{k:'hole',cx:x,r:3,thin:1})}let d='';for(let i=0;i<26;i++){const t=-1.45+i*.116,x=160+58*Math.sin(t),h=FL-219+9*Math.cos(t);d+=`M${f1(x)},${f1(h)}l-2,6`}R.line(d,1);
  const y=FL;R.part(`M126,${y-242}C118,${y-272} 106,${y-296} 102,${y-320}Q160,${y-300} 218,${y-320}C214,${y-296} 202,${y-272} 194,${y-242}Q160,${y-231} 126,${y-242}Z`,{k:'cloth',cx:160,r:58});
  for(const s of[-1,0,1])R.part(`M${160+s*32-8},${y-248+Math.abs(s)*-2}Q${160+s*44-8},${y-280} ${160+s*50-7},${y-316+(s?0:8)}h14Q${160+s*44+8},${y-280} ${160+s*32+8},${y-248+Math.abs(s)*-2}Z`,{k:'gold',cx:160+s*40,r:12});
  for(const s of[-1,0,1])for(let i=0;i<4;i++)R.part(dot(160+s*(35+i*4),y-262-i*13,2.6),{k:'pearl',cx:160,r:3,thin:1});
  R.part(`M124,${y-242}Q160,${y-229} 196,${y-242}l4,-17Q160,${y-246} 120,${y-259}Z`,{k:'gold',cx:160,r:44,flat:1});for(let i=-3;i<=3;i++)R.part(i%2?dot(160+i*10.6,y-245-i*i*.7,3.6):`M${160+i*10.6-4},${y-250-i*i*.7}h8v9h-8Z`,{k:'gem',cx:160,r:4,thin:1});
  R.part(`M102,${y-318}Q160,${y-352} 218,${y-318}Q160,${y-296} 102,${y-318}Z`,{k:'gold',cx:160,r:58,flat:1});R.line(`M118,${y-318}Q160,${y-337} 202,${y-318}`,1.2);studs(R,55,312,9,2.6,'pearl');
  R.part(`M152,${y-332}v-20h-15l3,-8l-3,-8h15v-17l8,-5l8,5v17h15l-3,8l3,8h-15v20Z`,{k:'gold',cx:160,r:22});R.part(`M160,${y-370}l6,9l-6,9l-6,-9Z`,{k:'gem',cx:160,r:6,thin:1})}
};
/** A crooked castle on a rock, with a lot going on. x, y is the middle of its foot. */
export function castle(R,seed=3){const g=rng(seed);
  const flag=(x,y,s,w=1)=>{R.line(`M${x},${y}v${-s}`,2);R.part(`M${x},${y-s}q${w*s*.35},${-s*.16} ${w*s*.6},0t${w*s*.4},0l${-w*s*.16},${s*.16}l${w*s*.16},${s*.17}q${-w*s*.3},${s*.12} ${-w*s*.55},0t${-w*s*.45},0Z`,{k:'cloth',cx:x+w*s*.4,r:s*.5,thin:1})};
  const tower=(x,y,w,h,roof,k='body')=>{const r=w/2;R.part(`M${x-r-3},${y}L${x-r},${y-h}h${w}L${x+r+3},${y}Z`,{k,cx:x,r});
    let d='';for(let i=0;i<h*w/95;i++){const a=x-r+3+g()*(w-12),b=y-4-g()*(h-8);d+=`M${f1(a)},${f1(b)}h${f1(4+g()*5)}v${g()<.5?3.5:0}`}R.line(d,.8);
    for(let b=y-h+16;b<y-14;b+=26+g()*16){const a=x+(g()-.5)*w*.45;R.part(`M${f1(a-3)},${f1(b)}v-7q3,-5 6,0v7Z`,{k:g()<.55?'glow':'hole',cx:a,r:3,thin:1})}
    R.part(`M${x-r-5},${y-h+3}l-1,-11h${w+12}l-1,11Z`,{k,cx:x,r:r+5,thin:1});let c=`M${x-r-6},${y-h-8}`;const n=Math.max(3,Math.round((w+12)/9)|1),s=(w+12)/n;for(let i=0;i<n;i++)c+=i%2?`v7h${f1(s)}v-7`:`v-7h${f1(s)}v7`;R.part(c+'Z',{k,cx:x,r:r+5,thin:1});
    if(roof){const t=y-h-10;R.part(`M${x-r-7},${t}Q${x-r*.35},${t-roof*.35} ${x},${t-roof}Q${x+r*.35},${t-roof*.35} ${x+r+7},${t}Q${x},${t+7} ${x-r-7},${t}Z`,{k:'cloth',cx:x,r:r+7});let q='';for(let i=1;i<roof/8;i++){const v=i*8/roof,e=(r+6)*Math.pow(1-v,1.5);q+=`M${f1(x-e)},${f1(t-v*roof)}q${f1(e)},4 ${f1(2*e)},0`}R.line(q,.9);flag(x,t-roof+2,26+g()*10,g()<.5?1:-1)}};
  const wall=(x0,x1,y,h)=>{R.part(`M${x0},${y}v${-h}h${x1-x0}v${h}Z`,{k:'body',cx:(x0+x1)/2,r:(x1-x0)/2,flat:1});let c=`M${x0},${y-h}`;const n=Math.round((x1-x0)/9)|1,s=(x1-x0)/n;for(let i=0;i<n;i++)c+=i%2?`v6h${f1(s)}v-6`:`v-6h${f1(s)}v6`;R.line(c,1.6);let d='';for(let i=0;i<(x1-x0)*h/110;i++)d+=`M${f1(x0+g()*(x1-x0-9))},${f1(y-3-g()*(h-8))}h${f1(4+g()*5)}`;R.line(d,.8)};
  // The rock
  R.part('M-250,60L-222,20L-196,26L-178,-14L-140,-6L-120,-24L130,-24L160,-4L190,-12L214,24L244,30L268,60Z',{k:'rock',cx:0,r:260});
  let d='';for(let i=0;i<60;i++){const x=-210+g()*430,y=54-g()*60*(1-Math.abs(x)/320);d+=`M${f1(x)},${f1(y)}l${f1(4+g()*8)},${f1(7+g()*10)}l${f1(-3-g()*4)},${f1(3+g()*4)}`}R.line(d,1);
  tower(-30,-60,60,190,82);tower(46,-60,44,150,70);tower(-104,-50,40,128,62);tower(118,-50,46,118,66);
  wall(-120,130,-22,62);R.line('M-74,-120q30,16 44,2M20,-150q14,8 22,0',1.2);
  tower(-66,-22,34,92,46);tower(78,-22,36,86,50);tower(-150,-6,36,84,44);tower(162,-6,34,74,42);
  R.part('M-18,-22v-28q18,-26 36,0v28Z',{k:'hole',cx:0,r:18});R.line('M-10,-22v-36M0,-22v-40M10,-22v-36M-17,-36h34M-17,-46h34',1.4);
  R.part('M-20,-22L-34,34h62L20,-22Z',{k:'wood',cx:0,r:28,flat:1});R.line('M-23,-12h45M-26,0h50M-29,12h55M-32,24h58',1.2);
  // Tiny people, a ladder, washing on a line, a crane, birds
  for(let i=0;i<11;i++){const x=-108+i*21+g()*9,y=-85;soldier(R,x,y,.62,g()<.5)}
  soldier(R,-6,12,.8);soldier(R,10,26,.85,1);
  R.line('M196,14l-14,-80M204,14l-14,-80M195,8h8M193,-4h8M191,-16h8M189,-28h8M187,-40h8M185,-52h8',1.3);
  R.line('M-130,-112q22,12 26,-30',1);for(const x of[-126,-118,-111])R.part(`M${x},-108h6v8h-6Z`,{k:'pearl',cx:x,r:4,thin:1});
}
export function soldier(R,x,y,s=1,spear=0){const p=(a,b)=>`${f1(x+a*s)},${f1(y+b*s)}`;R.line(`M${p(-2,0)}L${p(-1,-8)}M${p(3,0)}L${p(1,-8)}`,1.6*s+.3);R.part(`M${p(-4,-7)}L${p(-3,-17)}L${p(3,-17)}L${p(4,-7)}Z`,{k:'cloth',cx:x,r:4*s,thin:1});R.part(dot(x,y-20*s,3.3*s),{k:'body',cx:x,r:3*s,thin:1});R.line(`M${p(-3.5,-21)}L${p(0,-26)}L${p(3.5,-21)}`,1.2);if(spear)R.line(`M${p(6,1)}L${p(6,-32)}M${p(4,-28)}L${p(6,-34)}L${p(8,-28)}`,1.1);else R.part(dot(x+3*s,y-11*s,3.4*s,4*s),{k:'trim',cx:x,r:3*s,thin:1})}
export{dot,base,body,collar,P as turn,arc,up,at,studs,E};
