import{f1,rng}from'./core.js';import{dot}from'./shapes.js';import{head}from'./heads.js';
/** A king from the chest up. 0,0 is the bridge of the nose; about 520 wide and 640 high. */
export function king(R,o={}){const v=o.bad,g=rng(o.seed??6),B={cx:0,r:92},hair=o.hair??'hair';
  // Cloak, collar and the hair behind the head
  if(!o.head){o.behind?.(R);
  R.part('M-290,400C-280,250 -200,190 -96,150L96,150C200,190 280,250 290,400Z',{k:'cloth',cx:0,r:270});
  for(const s of[-1,1])for(let i=0;i<5;i++)R.line(`M${s*(90+i*34)},${170+i*16}Q${s*(110+i*36)},${270+i*8} ${s*(96+i*44)},396`,1.8);
  }if(!o.bald)R.part('M-86,-60C-128,10 -132,110 -98,190L98,190C132,110 128,10 86,-60Z',{k:hair,...B,r:120});
  if(!o.bald)for(const s of[-1,1])for(let i=0;i<6;i++)R.line(`M${s*(88+i*4)},${-20+i*8}Q${s*(118-i*3)},${70+i*10} ${s*(92+i*2)},${184-i*6}`,1.5);
  if(o.head){}else if(v&&!o.fur){R.part('M-214,300C-222,170 -196,60 -168,-6Q-146,84 -70,146L0,236L70,146Q146,84 168,-6C196,60 222,170 214,300Q0,366 -214,300Z',{k:'cloth',cx:0,r:200});R.line('M-160,16Q-140,110 -64,166L0,256L64,166Q140,110 160,16',2.2);for(const s of[-1,1])for(let i=0;i<4;i++)R.line(`M${s*(172+i*8)},${60+i*40}Q${s*(120+i*6)},${170+i*24} ${s*(30+i*12)},${270+i*14}`,1.6)}
  else{R.part('M-176,250C-190,190 -150,150 -100,140Q0,220 100,140C150,150 190,190 176,250Q0,330 -176,250Z',{k:'fur',cx:0,r:170});for(let i=0;i<46;i++){const a=-1.35+i*.06,X=158*Math.sin(a),Y=208+58*Math.cos(a)-(g()*40);R.line(`M${f1(X)},${f1(Y)}l${f1((g()-.5)*8)},${f1(11+g()*9)}`,1.2)}for(let i=-3;i<=3;i++)R.part(`M${i*42-5},${250-i*i*5}h10l-5,26Z`,{k:'hole',cx:i*42,r:5,thin:1})}
  if(o.bald)R.part('M-56,50Q-60,130 -84,206H84Q60,130 56,50Z',{k:'shade',cx:0,r:80});
  if(o.f)head(R,o.f,o);else{
  // Ears, then the face
  for(const s of[-1,1])R.part(`M${s*74},-22q${s*24},-14 ${s*20},16q${s*-4},26 ${s*-18},26Z`,{k:'skin',cx:s*50,r:60});
  R.part(v?'M-78,-74C-86,-10 -80,40 -52,84L-18,132L18,132L52,84C80,40 86,-10 78,-74Q0,-98 -78,-74Z':'M-80,-74C-90,-6 -84,54 -58,92Q0,148 58,92C84,54 90,-6 80,-74Q0,-98 -80,-74Z',{k:'skin',...B});
  // Cheekbones and tired lines
  for(const s of[-1,1]){R.line(`M${s*70},26Q${s*54},40 ${s*(v?34:42)},${v?66:58}M${s*17},14q${s*14},8 ${s*30},3M${s*20},20q${s*12},5 ${s*22},2`,1.7);if(v)R.part(`M${s*72},24Q${s*50},40 ${s*38},74Q${s*62},60 ${s*72},24Z`,{k:'shade',cx:0,r:92,thin:1})}
  R.line('M-30,-58q30,-9 60,0M-40,-48q14,-5 26,-3M14,-51q14,-2 26,3',1.4);
  // Eye sockets, eyes, brows
  if(o.eyes)o.eyes(R);else for(const s of[-1,1]){R.part(`M${s*14},-14Q${s*40},-32 ${s*64},-14Q${s*46},10 ${s*18},4Z`,{k:'shade',cx:0,r:92,thin:1});
    R.part(`M${s*20},-6Q${s*38},${v?-15:-19} ${s*56},-7Q${s*40},4 ${s*20},-6Z`,{k:v?'glow':'eye',cx:s*38,r:8,thin:1,eye:1});if(!v)R.part(dot(s*37,-8,5.5,5.8),{k:'iris',cx:s*37,r:5,thin:1,eye:1});R.part(dot(s*37,-8,v?2:2.4,v?4.5:2.8),{k:'hole',cx:s*37,r:3,thin:1,eye:1});
    R.part(v?`M${s*8},-10L${s*14},-23Q${s*46},-44 ${s*76},-44Q${s*56},-24 ${s*28},-15Z`:`M${s*10},-19Q${s*14},-32 ${s*40},-35Q${s*66},-36 ${s*74},-22Q${s*46},-26 ${s*24},-17Z`,{k:hair,cx:0,r:92,thin:1});for(let i=0;i<5;i++)R.line(`M${s*(20+i*10)},${-20-i*3}l${s*6},-7`,1.1)}
  R.line('M-5,-26q-3,-8 -1,-14M5,-26q3,-8 1,-14',1.8);
  // Nose
  R.part('M-7,-14L-16,34Q-22,46 -10,48Q0,56 10,48Q22,46 16,34L7,-14Q0,-20 -7,-14Z',{k:'skin',cx:-2,r:17,thin:1});R.line('M-12,46q4,-5 7,0M12,46q-4,-5 -7,0',2.2);
  if(v&&!o.clean)R.line('M46,-52L34,-24M30,2L18,52M42,-38l8,5M37,-28l7,5M27,14l8,3M23,30l8,3',2);
  // Beard first, mustache on top
  if(o.mouth)o.mouth(R);else{
  const bd=v?'M-66,58C-60,86 -48,108 -34,120C-26,160 -14,196 0,236C14,196 26,160 34,120C48,108 60,86 66,58Q44,78 26,74Q0,84 -26,74Q-44,78 -66,58Z':'M-84,20C-98,86 -92,150 -58,196Q-44,190 -38,212Q-18,206 0,238Q18,206 38,212Q44,190 58,196C92,150 98,86 84,20Q72,62 34,70Q0,80 -34,70Q-72,62 -84,20Z';
  R.part(bd,{k:hair,cx:0,r:v?60:96});for(let i=-9;i<=9;i++){const a=i/9,w=v?52:80;R.line(`M${f1(a*w)},${f1(v?84-a*a*14:88-a*a*36)}Q${f1(a*w*1.08)},${f1(v?130:150)} ${f1(a*w*(v?.18:.52))},${f1((v?222:214)-Math.abs(a)*(v?70:30))}`,1.4)}
  R.part('M-22,76Q0,68 22,76Q0,88 -22,76Z',{k:'hole',cx:0,r:20,thin:1});
  R.part(v?'M0,58Q-24,52 -46,72Q-66,88 -84,82Q-70,72 -56,60Q-28,42 0,54Q28,42 56,60Q70,72 84,82Q66,88 46,72Q24,52 0,58Z':'M0,60Q-26,82 -62,74Q-80,68 -84,54Q-66,60 -46,50Q-22,42 0,54Q22,42 46,50Q66,60 84,54Q80,68 62,74Q26,82 0,60Z',{k:hair,cx:0,r:80,thin:1});for(const s of[-1,1])for(let i=0;i<5;i++)R.line(`M${s*(8+i*9)},${53+i}q${s*12},${5+i} ${s*26},${11+i}`,1.1);
  }}
  o.over?.(R);
  // The crown
  if(o.crown){o.crown(R);if(!o.head)o.last?.(R);return}
  if(o.tower){R.part('M-92,-62L-98,-150Q0,-176 98,-150L92,-62Q0,-90 -92,-62Z',{k:'body',cx:0,r:98});for(let j=0;j<5;j++){R.line(`M-95,${-80-j*15}Q0,${-106-j*15} 95,${-80-j*15}`,1.2);for(let i=-5;i<=5;i++){const X=i*17+(j%2)*8;if(Math.abs(X)<92)R.line(`M${X},${f1(-105-j*15+X*X*.0029)}v14`,1.2)}}for(let i=-2;i<=2;i++){const X=i*42,Y=-162+i*i*3;R.part(`M${X-14},${Y+8}v-38h28v38Z`,{k:'body',cx:0,r:98})}R.part('M-9,-108v-24q9,-14 18,0v24Z',{k:'glow',cx:0,r:8,thin:1,eye:1})}
  else{const spikes=v?'M-90,-66L-112,-170L-66,-122L-56,-222L-22,-132L0,-252L22,-132L56,-222L66,-122L112,-170L90,-66Q0,-94 -90,-66Z':'M-90,-66L-104,-168L-58,-124L-44,-190L-18,-130L0,-206L18,-130L44,-190L58,-124L104,-168L90,-66Q0,-94 -90,-66Z';
    R.part(spikes,{k:'gold',cx:0,r:104});R.line(v?'M-66,-122L-56,-86M66,-122L56,-86M-22,-132L-18,-94M22,-132L18,-94M0,-236V-104M-56,-206L-46,-100M56,-206L46,-100':'M-58,-124L-50,-88M58,-124L50,-88M-18,-130L-16,-94M18,-130L16,-94',1.4);
    if(!v)for(const[X,Y]of[[-104,-172],[-44,-196],[0,-212],[44,-196],[104,-172]])R.part(dot(X,Y,9),{k:'pearl',cx:X,r:9,ball:1})}
  R.part('M-94,-56Q0,-88 94,-56l2,-24Q0,-114 -96,-80Z',{k:'gold',cx:0,r:96,flat:1});R.line('M-93,-62Q0,-94 93,-62M-95,-75Q0,-108 95,-75',1.1);
  for(let i=-4;i<=4;i++){const X=i*20,Y=-84+i*i*1.55;R.part(i%2?dot(X,Y,5):`M${X},${Y-8}l7,8l-7,8l-7,-8Z`,{k:'gem',cx:X,r:6,thin:1})}
  if(!o.head)o.last?.(R);
}
