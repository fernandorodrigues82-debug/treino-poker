const fs=require('fs'),cv=require('../visao.js'),V=cv(require('../modelo.js'));
const b=fs.readFileSync('chk.bin'),j=JSON.parse(fs.readFileSync('chk.json'));let d=0;for(let i=0;i<20;i++){const r=V.rede(b.subarray(i*6144,i*6144+6144));d=Math.max(d,Math.abs(Math.max(...r.v)-j[1][i]))}console.log('diferença JS x treino',d.toFixed(4));
const T=JSON.parse(fs.readFileSync('scenes/t.json')),dk={};let ms=0;const bad=[];
for(const h of[false,true]){let n=0,ach=0,ok=0,err=0,rej=0,fan=0;
 for(const s of T.filter(x=>x.hard===h)){const data=fs.readFileSync(s.f),t=Date.now(),r=V.ler({data,width:1280,height:960});ms+=Date.now()-t;const u=new Set();
  for(const[c,x,y]of s.t){n++;const i=r.findIndex((o,k)=>!u.has(k)&&Math.hypot(o.q.reduce((a,p)=>a+p[0],0)/4-x,o.q.reduce((a,p)=>a+p[1],0)/4-y)<35);const k=dk[s.d]??=[0,0,0];k[0]++;
   if(i<0){bad.push([s.f,'não achou',c]);continue}u.add(i);ach++;const o=r[i];if(o.p<.85||o.carta<0)rej++;else if(o.carta===c){ok++;k[1]++}else{err++;k[2]++;bad.push([s.f,s.d,'leu',o.carta,'era',c,o.p.toFixed(3)])}}
  r.forEach((o,k)=>{if(!u.has(k)&&o.carta>=0&&o.p>=.85)fan++})}
 console.log(h?'difícil':'normal',{cartas:n,achadas:ach,certas:ok,erradas:err,'sem certeza':rej,fantasmas:fan,'% certas':(100*ok/n).toFixed(1)})}
console.log('ms/quadro',(ms/T.length).toFixed(0),dk);console.log(bad.slice(0,16).map(x=>x.join(' ')).join('\n'));
