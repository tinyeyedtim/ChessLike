export function rng(s){return()=>{s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
export const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
export function noise(seed){const r=rng(seed),P=new Float32Array(65536).map(()=>r());const at=(x,y)=>P[((x&255)<<8)|(y&255)];return(x,y)=>{const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return(at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v}}
const el=document.createElementNS('http://www.w3.org/2000/svg','path');
/** Turns a path into lists of points, one list per piece of line. */
export function points(d,step=4){return d.split(/(?=M)/).filter(x=>x.trim()).map(s=>{el.setAttribute('d',s);const L=el.getTotalLength(),n=Math.max(2,Math.ceil(L/step)),o=[];for(let i=0;i<=n;i++){const p=el.getPointAtLength(L*i/n);o.push([p.x,p.y])}return o})}
export function bbox(pts){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const l of pts)for(const[x,y]of l){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return[a,b,c,d]}
export const f1=(n)=>n.toFixed(1);
