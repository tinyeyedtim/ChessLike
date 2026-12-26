import { readFileSync, readdirSync } from 'node:fs';
// Compares folders of test runs, battle by battle. node tools/compare.mjs <folder with .jsonl files>
const dir=process.argv[2];
const pc=(a)=>a.length?Math.round(100*a.reduce((x,y)=>x+y.win,0)/a.length)+'%('+a.length+')':'-';
for (const f of readdirSync(dir).sort()) { const L=readFileSync(dir+'/'+f,'utf8').trim().split('\n').map(JSON.parse), ok=L.filter(r=>!r.error), l=ok.flatMap(r=>r.log);
 console.log('\n'+f,'runs',ok.length,'err',L.length-ok.length,'won',(100*ok.filter(r=>r.won).length/ok.length).toFixed(1)+'%', 'mate',ok.filter(r=>r.how==='checkmate').length,'health',ok.filter(r=>r.how==='health').length);
 console.log(' by battle ',[1,2,3,4,5,6,7,8,9,10].map(b=>pc(l.filter(x=>x.b===b)).replace(/\(.*/,'')).join(' '));
 console.log(' enemy first share',(100*l.filter(x=>x.first).length/l.length).toFixed(0)+'%',' player first wins',pc(l.filter(x=>!x.first)),' enemy first',pc(l.filter(x=>x.first)));
 for (const [n,lo,hi] of [['b1-3',1,3],['b4-6',4,6],['b7-9',7,9],['b10',10,10]]) { const m=l.filter(x=>x.b>=lo&&x.b<=hi); console.log('  ',n,'me first',pc(m.filter(x=>!x.first)),'he first',pc(m.filter(x=>x.first)),'| start health >=8',pc(m.filter(x=>x.hp>=8)),'5-7',pc(m.filter(x=>x.hp>=5&&x.hp<8)),'<=4',pc(m.filter(x=>x.hp<5)),'avg',(m.reduce((a,x)=>a+x.hp,0)/m.length).toFixed(1)); } }
