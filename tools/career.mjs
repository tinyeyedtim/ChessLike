import { readFileSync } from 'node:fs';
const L=readFileSync('.tools/career.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>r.won);
const av=(l,f)=>(l.reduce((a,x)=>a+f(x),0)/l.length).toFixed(1);
for (let g=1;g<=10;g++){const l=L.filter(r=>r.leg===g); if(!l.length) continue; console.log('run',g,'n',l.length,'boards',[...new Set(l.map(x=>x.N))].join());
 for (const s of ['me','foe']) { const c=(x,t)=>x[s].filter(p=>p[0]===t).length; console.log('  ',s,'size',av(l,x=>x[s].length+(s==='foe'?1:0)),'pnbrq'.split('').map(t=>`${t} ${av(l,x=>c(x,t))} (max ${Math.max(...l.map(x=>c(x,t)))})`).join(', '),'| ups/army',av(l,x=>x[s].reduce((a,p)=>a+p[1].length,0)),'pieces with 3:',av(l,x=>x[s].filter(p=>p[1].length===3).length)); }
 console.log('   foe cards',av(l,x=>x.mods.length),'my active',av(l,x=>x.act)); }
const e=L.filter(r=>r.leg>=9).slice(-2); for (const x of e) console.log(x.leg,'ME',x.me.map(p=>p[0]+'['+p[1]+']').join(' '),'\n   FOE',x.foe.map(p=>p[0]+'['+p[1]+']').join(' '),x.mods.join());
