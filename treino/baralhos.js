const fs=require('fs'),P=__dirname+'/decks/',{chromium}=require('playwright');
const R='23456789TJQKA',S='shdc';// ordem do app: espadas copas ouros paus
const w={s:'spade',h:'heart',d:'diamond',c:'club'};
const D={};const V='playing-cards-png-svg/package/cards/';
const fr={T:'10',J:'V',Q:'D',K:'R',A:'A'},frs={};
for(const x of fs.readdirSync(P+V))D['v-'+x]={dir:V+x+'/svg/',re:1};
const H='_heruka_urgyen_react-playing-cards/package/src/images/';
for(const x of fs.readdirSync(P+H).filter(x=>!x.includes(".")))D['h-'+x]={f:(r,s)=>H+x+'/'+r+s.toUpperCase()+'.svg'};
D.cardsjs={f:(r,s)=>'cardsJS/package/cards/'+(r==='T'?'10':r)+s.toUpperCase()+'.svg'};
D.svgcards={f:(r,s)=>'svg-cards/package/png/2x/'+w[s]+'_'+({T:10,J:'jack',Q:'queen',K:'king',A:1}[r]||r)+'.png'};
D.standard={f:(r,s)=>'_younestouati_playing-cards-standard-deck/package/cards/'+({T:10,J:11,Q:12,K:13,A:1}[r]||r)+s+'.svg'};
D.svelte={f:(r,s)=>'svelte-playing-cards/package/cards/'+w[s]+'s/'+({T:10,J:'JACK',Q:'QUEEN',K:'KING',A:'ACE'}[r]||r)+'-of-'+w[s].toUpperCase()+'S.svg'};
D.doc={f:(r,s)=>'deck-of-cards/package/example/faces/'+'shcd'.indexOf(s)+'_'+({T:10,J:11,Q:12,K:13,A:1}[r]||r)+'.svg'};
module.exports={D,R,S,P,fr};
if(require.main===module)(async()=>{
 const b=await chromium.launch(),out=__dirname+'/sheets/';
 const jobs=[];
 for(const[n,d]of Object.entries(D)){let h='';for(const s of S)for(const r of R){const f=d.dir?d.dir+s.toUpperCase()+'-'+(fr[r]||r)+'.svg':d.f(r,s);if(!fs.existsSync(P+f)){console.log('FALTA',n,f);continue}h+=`<img src="file://${P+f}">`}
  jobs.push([n,'<style>body{margin:0;width:3120px;background:#fff;display:flex;flex-wrap:wrap}img{width:240px;height:336px;object-fit:fill}</style>'+h])}
 // baralhos gerados com fontes e layouts variados
 let seed=7;const q=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,pick=a=>a[q()*a.length|0],u=(a,b)=>a+q()*(b-a);
 const ff=fs.readdirSync(__dirname+'/fonts').flatMap(f=>fs.readdirSync(__dirname+'/fonts/'+f+'/package/files').filter(x=>/-latin-[4-9]00-normal/.test(x)).map(x=>__dirname+'/fonts/'+f+'/package/files/'+x));
 const sys=['DejaVu Sans','DejaVu Serif','FreeSerif','FreeSans','Liberation Sans','Liberation Serif','Unifont'];
 const N=130;
 for(let k=0;k<N;k++){
  const font=pick(ff),sf=pick(sys.slice(0,4)),fs1=u(44,86),ss=fs1*u(.65,1.05),x=u(5,14),y=u(4,16),four=q()<.2,red=pick(['#c8102e','#d40000','#e0202b','#b01020','#e8343a']),bl=pick(['#000','#111','#1b1b22']),frame=q()<.6,gap=u(-10,4),cond=u(.68,1),fx=u(44,62),jumbo=q()<.3;
  const col=s=>four?{s:bl,h:red,d:'#1556b8',c:'#0b7a35'}[s]:'hd'.includes(s)?red:bl,g={s:'♠',h:'♥',d:'♦',c:'♣'};
  let h='';for(const s of S)for(const r of R){const c=col(s),t=r==='T'?'10':r,w1=t==='10'?cond*.72:cond;
   const idx=`<div class="i"><b style="transform:scaleX(${w1})">${t}</b><s>${g[s]}</s></div>`;
   let mid='';if('JQK'.includes(r)){const cs=[red,'#f0c030','#1f3f90','#111','#fff'];mid=`<div style="position:absolute;inset:26px ${fx}px;${frame?'border:2px solid #234;':''}overflow:hidden">`+Array.from({length:14},()=>`<div style="position:absolute;left:${u(-10,80)}%;top:${u(-5,90)}%;width:${u(10,60)}%;height:${u(5,30)}%;background:${pick(cs)};transform:rotate(${u(0,180)}deg);border-radius:${u(0,50)}%"></div>`).join('')+'</div>'}
   else if(jumbo||r==='A')mid=`<div style="position:absolute;inset:0;display:grid;place-items:center;font:${r==='A'?130:110}px '${sf}'">${g[s]}</div>`;
   else{const n=r==='T'?10:+r;const L=fx+14,Rr=240-L,C=120,ys=[60,132,168,204,276];const pos=[];const cols=n>=4?[L,Rr]:[C],per=n>=8?4:n>=6?3:2;if(n<4){for(let i=0;i<n;i++)pos.push([C,60+i*216/(n-1)])}else{for(const X of cols)for(let i=0;i<per;i++)pos.push([X,60+i*216/(per-1)]);for(let i=0;i<n-per*2;i++)pos.push([C,[168,96,240][n===5||n===9?0:i+1]])}
    mid=pos.map(([X,Y])=>`<div style="position:absolute;left:${X-25}px;top:${Y-32}px;width:50px;text-align:center;font:52px/64px '${sf}'">${g[s]}</div>`).join('')}
   h+=`<div class="c" style="color:${c}">${mid}${idx}<div style="position:absolute;inset:0;transform:rotate(180deg)">${idx}</div></div>`}
  jobs.push(['g'+k,`<style>@font-face{font-family:F;src:url(file://${font})}body{margin:0;width:3120px;background:#fff;display:flex;flex-wrap:wrap}.c{position:relative;width:240px;height:336px;overflow:hidden;background:#fff}.i{position:absolute;left:${x}px;top:${y}px;width:${Math.max(fs1*.62,34)}px;text-align:center;display:flex;flex-direction:column;align-items:center}.i b{font:${fs1}px/.95 F;white-space:nowrap}.i s{text-decoration:none;font:${ss}px/1 '${sf}';margin-top:${gap}px}</style>`+h])}
 const t=Date.now();await Promise.all([0,1,2,3].map(async()=>{const p=await b.newPage({viewport:{width:3120,height:1344}});let j;while(j=jobs.shift()){fs.writeFileSync(out+j[0]+'.html','<meta charset=utf-8>'+j[1]);await p.goto('file://'+out+j[0]+'.html');await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:out+j[0]+'.png'})}}));
 console.log((Date.now()-t)/1000+'s');await b.close()})()
