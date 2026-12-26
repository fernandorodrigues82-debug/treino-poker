import numpy as np,cv2,glob,os,sys
from multiprocessing import Pool
cv2.setNumThreads(1)
HOLD=['svgcards','svelte','v-large-index']+[f'g{i}' for i in range(120,130)]
SKIP=['doc','h-back.svg','v-high-contrast','v-pixel-art']
ALL=[os.path.basename(f)[:-4] for f in sorted(glob.glob('sheets/*.png'))]
TRAIN=[d for d in ALL if d not in HOLD+SKIP]
REAL=[d for d in TRAIN if d[0]!='g']
W,H=240,336;CW,CH=32,64   # recorte: 36% da largura x 46% da altura da carta
S={}
def sheet(d):
    if d not in S:S[d]=cv2.cvtColor(cv2.imread(f'sheets/{d}.png'),cv2.COLOR_BGR2RGB)
    return S[d]
def face(d,c):
    r,s=c>>2,c&3
    return sheet(d)[s*H:s*H+H,r*W:r*W+W]
def degrade(im,R,k=1):
    x=im.astype(np.float32)
    h,w=x.shape[:2]
    if R.random()<.7*k: # luz desigual
        a=R.uniform(0,6.28);g=np.cos(a)*np.linspace(-1,1,w)[None]+np.sin(a)*np.linspace(-1,1,h)[:,None];x*=(1+R.uniform(0,.3)*g)[...,None]
    if R.random()<.15*k: # reflexo
        yy,xx=np.mgrid[:h,:w];d=((xx-R.uniform(0,w))/(w*R.uniform(.1,.5)))**2+((yy-R.uniform(0,h))/(h*R.uniform(.1,.4)))**2;x+=(R.uniform(40,170)*np.exp(-d))[...,None]
    x*=R.uniform(.75,1.12,3)*R.uniform(.45,1.1);x+=R.uniform(0,35)
    if R.random()<.5*k:x=cv2.GaussianBlur(x,(0,0),R.uniform(.3,1.3))
    if R.random()<.2*k:
        n=R.integers(2,5);K=np.zeros((n,n),np.float32);K[n//2]=1/n;x=cv2.filter2D(x,-1,K if R.random()<.5 else K.T)
    x+=R.standard_normal(x.shape,dtype=np.float32)*np.float32(R.uniform(0,9))
    return np.clip(x,0,255).astype(np.uint8)
def norm(x):
    p=np.sort(x.reshape(-1,3),0)[int(.9*x.shape[0]*x.shape[1])].astype(np.float32)
    return np.clip(x/np.maximum(p,20)*200,0,255).astype(np.uint8)
def crop(im,quad):
    dst=np.float32([[0,0],[CW/.36,0],[CW/.36,CH/.46],[0,CH/.46]])
    return cv2.warpPerspective(im,cv2.getPerspectiveTransform(np.float32(quad),dst),(CW,CH),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def one(R,decks,neg=.18):
    real=[d for d in decks if d[0]!='g']
    d=R.choice(real) if real and R.random()<.5 else R.choice(decks)
    c=int(R.integers(52));f=face(d,c)
    w=int(np.exp(R.uniform(np.log(62),np.log(230))));h=int(w*1.4)
    ng=R.random()<neg;pad=14
    k=1 if ng else .6                                  # nos positivos basta a região do canto
    fw,fh=int(W*k),int(H*k);cw,ch=int(w*k),int(h*k)
    canvas=np.empty((ch+pad*(2 if ng else 1),cw+pad*(2 if ng else 1),3),np.uint8);canvas[:]=R.integers(0,210,3)
    canvas[pad:pad+ch,pad:pad+cw]=cv2.resize(f[:fh,:fw],(cw,ch),interpolation=cv2.INTER_AREA)
    canvas=degrade(canvas,R)
    q=np.float32([[0,0],[w,0],[w,h],[0,h]])+pad;q+=R.normal(0,.013*w,q.shape)
    if R.random()<.5: # margens e tamanhos de índice variados
        e=(q[1]-q[0]),(q[3]-q[0]);z=R.uniform(.88,1.12);q=q[0]+(q-q[0])*z+e[0]*R.uniform(-.04,.04)+e[1]*R.uniform(-.03,.03);q=q.astype(np.float32)
    y=c
    if ng:
        y=-1;m=R.integers(4)
        if m==0:q=np.roll(q,-1,0)                       # começo no canto errado
        elif m==1:q=q+np.float32([R.uniform(.25,.5)*w,R.uniform(.15,.4)*h])
        elif m==2:
            canvas=np.repeat(np.repeat(R.integers(0,255,(12,9,3)),12,0),12,1).astype(np.uint8);canvas=cv2.GaussianBlur(canvas,(0,0),R.uniform(.5,6));q=np.float32([[4,4],[100,4],[100,138],[4,138]])
        else:q=np.float32([q[1],q[0],q[3],q[2]])        # canto espelhado
    return norm(crop(canvas,q)),y
def job(a):
    seed,n,decks=a;R=np.random.default_rng(seed);o=[one(R,decks) for _ in range(n)]
    return np.stack([x for x,_ in o]),np.array([y for _,y in o])
def make(n,decks,seed):
    [sheet(d) for d in decks]
    with Pool(4) as p:r=p.map(job,[(seed+i,n//40,decks) for i in range(40)])
    return np.concatenate([a for a,_ in r]),np.concatenate([b for _,b in r])
if __name__=='__main__':
    import time;t=time.time()
    X,Y=make(120000,TRAIN,100);V,U=make(8000,HOLD,9000);np.savez('data.npz',X=X,Y=Y,V=V,U=U);print(X.shape,time.time()-t)
    cv2.imwrite('crops.png',cv2.cvtColor(np.concatenate([np.concatenate(list(X[i*24:i*24+24]),1) for i in range(5)]),cv2.COLOR_RGB2BGR))
