// Leitura de cartas em uma imagem. Roda em um Web Worker no app e em Node nos testes.
// 1) acha retângulos claros; 2) corrige a perspectiva; 3) lê valor e naipe nos cantos com uma rede pequena.
// Carta = valor*4 + naipe (valor 0..12 = 2..A; naipe 0..3 = espadas, copas, ouros, paus)
function criarVisao(modelo){
  const CW=32,CH=64,FX=.36,FY=.46; // recorte do canto: 36% da largura e 46% da altura da carta

  // ---------- rede ----------
  const bytes=typeof atob==='function'?Uint8Array.from(atob(modelo.dados),c=>c.charCodeAt(0)):new Uint8Array(Buffer.from(modelo.dados,'base64'));
  const i16=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength>>1);let pos=0;
  const camadas=modelo.camadas.map(c=>{const le=(n,e)=>{const o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=i16[pos++]*e;return o};
    return{...c,k:le(c.tipo==='conv'?9*c.i*c.o:c.i*c.o,c.ek),b:le(c.o,c.eb)}});
  // Convolução 3x3 com ReLU seguida de max pooling 2x2. Dados em [y][x][canal]; pesos em [entrada 3x3xi][saída]
  function conv(x,h,w,c){
    const{i,o,k,b}=c,H=h>>1,W=w>>1,out=new Float32Array(H*W*o).fill(0),acc=new Float32Array(o);
    for(let y=0;y<h;y++)for(let z=0;z<w;z++){
      acc.set(b);
      for(let dy=-1;dy<2;dy++){const yy=y+dy;if(yy<0||yy>=h)continue;
        for(let dx=-1;dx<2;dx++){const xx=z+dx;if(xx<0||xx>=w)continue;
          let p=(yy*w+xx)*i,q=((dy+1)*3+dx+1)*i*o;
          for(let a=0;a<i;a++,p++,q+=o){const v=x[p];if(v!==0)for(let n=0;n<o;n++)acc[n]+=v*k[q+n]}
        }}
      const t=((y>>1)*W+(z>>1))*o;for(let n=0;n<o;n++)if(acc[n]>out[t+n])out[t+n]=acc[n];
    }
    return out;
  }
  function densa(x,c,relu){const{i,o,k}=c,r=Float32Array.from(c.b);for(let a=0;a<i;a++){const v=x[a];if(v!==0)for(let n=0,q=a*o;n<o;n++)r[n]+=v*k[q+n]}if(relu)for(let n=0;n<o;n++)if(r[n]<0)r[n]=0;return r}
  const softmax=v=>{const m=Math.max(...v),e=Array.from(v,x=>Math.exp(x-m)),s=e.reduce((a,b)=>a+b);return e.map(x=>x/s)};
  function rede(px){ // px: Uint8 CH*CW*3 já normalizado
    let x=new Float32Array(px.length),h=CH,w=CW;for(let i=0;i<px.length;i++)x[i]=px[i]/127.5-1;
    let n=0;for(;camadas[n].tipo==='conv';n++){x=conv(x,h,w,camadas[n]);h>>=1;w>>=1}
    x=densa(x,camadas[n],true);
    return{v:softmax(densa(x,camadas[n+1])),n:softmax(densa(x,camadas[n+2]))};
  }

  // ---------- geometria ----------
  function homografia(q){ // leva o quadrado unitário ao quadrilátero q
    const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,d=dx1*dy2-dx2*dy1;
    const g=(dx3*dy2-dx2*dy3)/d,h=(dx1*dy3-dx3*dy1)/d;
    return[x1-x0+g*x1,x3-x0+h*x3,x0,y1-y0+g*y1,y3-y0+h*y3,y0,g,h];
  }
  function recorte(im,q){
    const H=homografia(q),{data:d,width:W,height:A}=im,o=new Uint8Array(CW*CH*3),f=new Float32Array(CW*CH*3);
    for(let y=0,t=0;y<CH;y++)for(let x=0;x<CW;x++){
      const u=x*FX/CW,v=y*FY/CH,z=H[6]*u+H[7]*v+1;
      const X=Math.min(W-1.001,Math.max(0,(H[0]*u+H[1]*v+H[2])/z)),Y=Math.min(A-1.001,Math.max(0,(H[3]*u+H[4]*v+H[5])/z));
      const xi=X|0,yi=Y|0,a=X-xi,b=Y-yi,p=(yi*W+xi)*4,r=p+W*4;
      for(let c=0;c<3;c++)f[t++]=(d[p+c]*(1-a)+d[p+4+c]*a)*(1-b)+(d[r+c]*(1-a)+d[r+4+c]*a)*b;
    }
    // balanço de branco e exposição: o percentil 90 de cada cor vira 200
    for(let c=0;c<3;c++){const s=new Float32Array(CW*CH);for(let i=0;i<s.length;i++)s[i]=f[i*3+c];s.sort();
      const p=Math.max(s[Math.floor(.9*s.length)],20);for(let i=0;i<s.length;i++)o[i*3+c]=Math.min(255,f[i*3+c]/p*200)}
    return o;
  }
  const area=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
  function casco(P){ // fecho convexo, sentido horário na tela
    P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const meio=L=>{const h=[];for(const p of L){while(h.length>1&&cr(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop();return h};
    return[...meio(P),...meio(P.slice().reverse())];
  }
  function quadrilatero(h){ // remove o lado que menos aumenta a área até sobrarem 4 (tolera cantos arredondados)
    h=h.slice();
    while(h.length>4){
      let best=1e18,bi=-1,bp=null;const n=h.length;
      for(let i=0;i<n;i++){
        const a=h[(i+n-1)%n],b=h[i],c=h[(i+1)%n],d=h[(i+2)%n];
        const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-d[0],vy=c[1]-d[1],k=ux*vy-uy*vx;
        if(k>=-1e-9&&k<=1e-9)continue;
        const t=((c[0]-b[0])*vy-(c[1]-b[1])*vx)/k,s=((c[0]-b[0])*uy-(c[1]-b[1])*ux)/k;
        if(t<0||s<0)continue;
        const p=[b[0]+ux*t,b[1]+uy*t],e=Math.abs(area([b,p,c]));
        if(e<best){best=e;bi=i;bp=p}
      }
      if(bi<0)return null;
      h[bi]=bp;h.splice((bi+1)%n,1);
    }
    return h.length===4?h:null;
  }

  // ---------- detecção ----------
  function reduz(im,max){ // menor canal de cor, média por bloco: branco fica claro, feltro e madeira escuros
    const f=Math.max(1,Math.max(im.width,im.height)/max),w=Math.floor(im.width/f),h=Math.floor(im.height/f),o=new Uint8Array(w*h),d=im.data;
    const n=Math.max(1,Math.round(f));
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const X=Math.min(im.width-n,Math.floor(x*f)),Y=Math.min(im.height-n,Math.floor(y*f));let r=0,g=0,b=0;
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){const p=((Y+j)*im.width+X+i)*4;r+=d[p];g+=d[p+1];b+=d[p+2]}
      o[y*w+x]=Math.min(r,g,b)/(n*n);
    }
    return{g:o,w,h,f};
  }
  function otsu(g){const H=new Float64Array(256);for(const v of g)H[v]++;let tot=0;for(let i=0;i<256;i++)tot+=i*H[i];
    let w=0,s=0,b=0,t=128;for(let i=0;i<256;i++){w+=H[i];if(!w)continue;const z=g.length-w;if(!z)break;s+=i*H[i];const m=s/w-(tot-s)/z,k=w*z*m*m;if(k>b){b=k;t=i}}return t}
  function componentes({g,w,h},lim,saida){
    const m=new Uint8Array(w*h),fila=new Int32Array(w*h);for(let i=0;i<m.length;i++)m[i]=g[i]>lim[i]?1:0;
    const min=w*h*.0025,max=w*h*.6;
    for(let i0=0;i0<m.length;i0++){
      if(m[i0]!==1)continue;
      let a=0,b=0,borda=0;fila[b++]=i0;m[i0]=2;const L=new Map(); // extremos por linha bastam para o fecho convexo
      while(a<b){const i=fila[a++],x=i%w,y=(i-x)/w;
        const e=L.get(y);if(!e)L.set(y,[x,x]);else{if(x<e[0])e[0]=x;if(x>e[1])e[1]=x}
        if(x===0||y===0||x===w-1||y===h-1){borda++;}
        if(x>0&&m[i-1]===1){m[i-1]=2;fila[b++]=i-1}if(x<w-1&&m[i+1]===1){m[i+1]=2;fila[b++]=i+1}
        if(y>0&&m[i-w]===1){m[i-w]=2;fila[b++]=i-w}if(y<h-1&&m[i+w]===1){m[i+w]=2;fila[b++]=i+w}
      }
      if(b<min||b>max||borda>3)continue;
      const P=[];for(const[y,[p,q]]of L)P.push([p,y],[q+1,y],[p,y+1],[q+1,y+1]);
      const c=casco(P),ac=Math.abs(area(c));if(b/ac<.45)continue;
      const q=quadrilatero(c);if(!q)continue;
      const aq=Math.abs(area(q));if(aq/ac>1.13)continue;
      const l=q.map((p,i)=>Math.hypot(p[0]-q[(i+1)%4][0],p[1]-q[(i+1)%4][1])),A=(l[0]+l[2])/2,B=(l[1]+l[3])/2,rz=Math.max(A,B)/Math.min(A,B);
      if(rz>2.3||Math.min(...l)<12)continue;
      saida.push({q,rz,curto:A<=B?0:1,nota:aq/ac-1+(1-Math.min(1,b/ac))*.05,cx:(q[0][0]+q[1][0]+q[2][0]+q[3][0])/4,cy:(q[0][1]+q[1][1]+q[2][1]+q[3][1])/4,r:Math.sqrt(aq)/2});
    }
  }
  function media(g,w,h,r){ // média local por imagem integral
    const S=new Float64Array((w+1)*(h+1)),o=new Float32Array(w*h);
    for(let y=0;y<h;y++){let l=0;for(let x=0;x<w;x++){l+=g[y*w+x];S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+l}}
    for(let y=0;y<h;y++){const a=Math.max(0,y-r),b=Math.min(h,y+r+1);for(let x=0;x<w;x++){const c=Math.max(0,x-r),d=Math.min(w,x+r+1);
      o[y*w+x]=(S[b*(w+1)+d]-S[a*(w+1)+d]-S[b*(w+1)+c]+S[a*(w+1)+c])/((b-a)*(d-c))}}
    return o;
  }
  function acharCartas(im){
    const R=reduz(im,640),{g,w,h,f}=R,t=otsu(g),c=[];
    for(const k of[.8,1,1.2])componentes(R,new Float32Array(g.length).fill(t*k),c);
    const m=media(g,w,h,Math.round(Math.max(w,h)*.16));componentes(R,m.map(v=>v*1.12+4),c); // luz desigual
    c.sort((a,b)=>a.nota-b.nota);const o=[];
    for(const x of c)if(!o.some(y=>Math.hypot(x.cx-y.cx,x.cy-y.cy)<Math.max(x.r,y.r)*.8))o.push(x);
    return o.slice(0,12).map(x=>({...x,q:x.q.map(p=>[p[0]*f,p[1]*f])}));
  }
  function lerCanto(im,q){const p=rede(recorte(im,q));let v=0,n=0;for(let i=1;i<14;i++)if(p.v[i]>p.v[v])v=i;for(let i=1;i<5;i++)if(p.n[i]>p.n[n])n=i;
    return{carta:v===13||n===4?-1:v*4+n,p:p.v[v]*p.n[n]}}
  function lerCarta(im,x){
    const par=s=>{ // os dois cantos opostos precisam contar a mesma história
      const g=k=>lerCanto(im,[0,1,2,3].map(i=>x.q[(s+k+i)%4])),a=g(0),b=g(2);
      if(a.carta<0&&b.carta<0)return{carta:-1,p:0};
      if(a.carta===b.carta)return{carta:a.carta,p:1-(1-a.p)*(1-b.p)};
      const[m,o]=b.carta<0||a.carta>=0&&a.p>=b.p?[a,b]:[b,a];
      return{carta:m.carta,p:m.p*(o.carta<0?.9:1-o.p)};
    };
    let r=par(x.curto);if(x.rz<1.22){const s=par(x.curto+1);if(s.p>r.p)r=s}
    return r;
  }
  // im: {data RGBA, width, height}. Devolve [{carta, p, q:[4 pontos]}]; carta -1 = não reconhecida
  const ler=im=>acharCartas(im).map(x=>({...lerCarta(im,x),q:x.q}));
  return{ler,rede,recorte,acharCartas};
}
if(typeof module!=='undefined')module.exports=criarVisao;
else if(typeof importScripts==='function'){
  importScripts('modelo.js');const V=criarVisao(MODELO);
  onmessage=e=>{const{id,buf,width,height}=e.data,t=performance.now(),r=V.ler({data:new Uint8ClampedArray(buf),width,height});postMessage({id,r,ms:performance.now()-t})};
}
