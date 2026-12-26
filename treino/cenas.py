import numpy as np,cv2,json,os,sys,gen
from multiprocessing import Pool
W,H=1280,960
def scene(a):
    i,decks,hard=a;R=np.random.default_rng(5000+i);d=str(R.choice(decks))
    base=np.array([[20,95,50],[25,60,120],[120,25,45],[60,60,62],[110,72,42],[45,30,25]][R.integers(6)],np.float32)*R.uniform(.7,1.25)
    bg=np.ones((H,W,3),np.float32)*base
    n=R.standard_normal((H//4,W//4 if i%2 else 8,1),dtype=np.float32);bg+=cv2.resize(n,(W,H))[...,None]*R.uniform(2,9)
    for _ in range(R.integers(0,5)):cv2.circle(bg,(int(R.integers(W)),int(R.integers(H))),int(R.integers(25,50)),tuple(float(v) for v in R.integers(20,255,3)),-1)
    nb=int(R.choice([0,3,4,5]));cs=R.choice(52,nb+2,replace=False);cw=R.uniform(95,170);truth=[]
    P=np.float32([[0,0],[W,0],[W,H],[0,H]]);t=R.uniform(0,.16)
    tilt=cv2.getPerspectiveTransform(P,np.float32([[W*t,H*t*.6],[W*(1-t),H*t*.6],[W,H],[0,H]]))
    for k,c in enumerate(cs):
        hero=k>=nb;x=(W/2+(k-nb-.5)*cw*R.uniform(1.25,1.6)) if hero else W/2+(k-(nb-1)/2)*min(cw*1.35,W/5.4);y=H*.76 if hero else H*.32
        an=R.normal(0,8 if not hard else 22);M=cv2.getRotationMatrix2D((120,168),an,cw/240);M[:,2]+=[x-120,y-168+R.normal(0,8)]
        A=tilt@np.vstack([M,[0,0,1]]);f=gen.face(d,int(c)).astype(np.float32)
        m=np.zeros((336,240),np.uint8);r=13;cv2.rectangle(m,(r,0),(239-r,335),255,-1);cv2.rectangle(m,(0,r),(239,335-r),255,-1)
        for q in[(r,r),(239-r,r),(r,335-r),(239-r,335-r)]:cv2.circle(m,q,r,255,-1)
        S=np.float32([[1,0,6],[0,1,8],[0,0,1]]);sh=cv2.GaussianBlur(cv2.warpPerspective(m,S@A,(W,H)),(0,0),5)[...,None]/255.;bg*=1-.4*sh
        s=cv2.warpPerspective(cv2.GaussianBlur(f,(0,0),.6),A,(W,H),flags=cv2.INTER_AREA);al=cv2.warpPerspective(m,A,(W,H))[...,None]/255.;bg=bg*(1-al)+s*al
        p=A@[120,168,1];truth.append([int(c),float(p[0]/p[2]),float(p[1]/p[2]),bool(hero)])
    im=gen.degrade(np.clip(bg,0,255).astype(np.uint8),R,1 if hard else .7)
    fn=f'scenes/{"d" if hard else "n"}{i}';cv2.cvtColor(im,cv2.COLOR_RGB2RGBA).tofile(fn+'.raw')
    if i<6:cv2.imwrite(fn+'.jpg',cv2.cvtColor(im,cv2.COLOR_RGB2BGR))
    return dict(f=fn+'.raw',d=d,t=truth,hard=hard)
if __name__=='__main__':
    os.makedirs('scenes',exist_ok=True)
    with Pool(4) as p:r=p.map(scene,[(i,gen.HOLD,h) for h in(False,True) for i in range(80)])
    json.dump(r,open('scenes/t.json','w'))
