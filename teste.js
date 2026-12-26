// Testa o motor de cálculo embutido no index.html. Uso: node teste.js
const fs=require('fs'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const src=html.slice(html.indexOf('function makeEngine'),html.indexOf('const ORDER='));
const ORDER=html.match(/const ORDER='([^']+)'/)[1].split(' ');
const E=new Function(src+';return makeEngine')()(ORDER);
const R='23456789TJQKA',P=s=>s.split(' ').filter(Boolean).map(x=>R.indexOf(x[0])*4+'shdc'.indexOf(x[1]));
const last=o=>{let r;for(r of E.run({range:100,opp:1,board:[],...o}));return r};

// Frequência de cada categoria nas 2.598.960 mãos de 5 cartas
const n=Array(9).fill(0);
for(let a=0;a<52;a++)for(let b=0;b<a;b++)for(let c=0;c<b;c++)for(let d=0;d<c;d++)for(let e=0;e<d;e++){
  const m=[0,0,0,0];for(const x of[a,b,c,d,e])m[x&3]|=1<<(x>>2);n[E.score(...m)>>26]++}
assert.deepStrictEqual(n,[1302540,1098240,123552,54912,10200,5108,3744,624,40]);

// Com 7 cartas, o resultado é o da melhor combinação de 5
for(let i=0;i<20000;i++){
  const d=E.deck([]);for(let j=0;j<7;j++){const k=j+Math.floor(Math.random()*(52-j));[d[j],d[k]]=[d[k],d[j]]}
  const h=d.slice(0,7);let best=0;
  for(let x=0;x<7;x++)for(let y=0;y<x;y++)best=Math.max(best,E.scoreCards(h.filter((_,k)=>k!==x&&k!==y)));
  assert.strictEqual(E.scoreCards(h),best);
}

// Chances conhecidas contra uma mão qualquer
for(const[h,v]of[['As Ah',.852],['As Ks',.670],['7s 2h',.346]])assert(Math.abs(last({hero:P(h)}).eq-v)<.005,h);
// River em que a mesa tem a melhor mão: sempre empate
assert.strictEqual(last({hero:P('2c 3d'),board:P('As Ks Qs Js Ts')}).tie,1);
assert.strictEqual(new Set(ORDER).size,169);
assert.strictEqual(E.outs(P('As Ks'),P('2s 7s Jd')).length,15);
console.log('Todos os testes passaram.');
