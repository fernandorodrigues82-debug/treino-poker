import os;os.environ['TF_CPP_MIN_LOG_LEVEL']='3'
import numpy as np,json,base64
from tensorflow import keras as K
m=K.models.load_model('m.keras');out=[];buf=[]
def add(tipo,k,b,**a):
    q=[]
    for w in(k,b):
        e=float(abs(w).max())/32767 or 1e-9;buf.append(np.round(w/e).astype('<i2').tobytes());q.append(e)
    out.append(dict(tipo=tipo,**a,ek=q[0],eb=q[1]))
Ls=[l for l in m.layers if l.weights];i=0
while i<len(Ls):
    l=Ls[i]
    if 'conv' in l.name:
        k=l.get_weights()[0];g,be,mu,va=Ls[i+1].get_weights();s=g/np.sqrt(va+Ls[i+1].epsilon)
        add('conv',k*s,be-mu*s,i=k.shape[2],o=k.shape[3]);i+=2
    else:k,b=l.get_weights();add('densa',k,b,i=k.shape[0],o=k.shape[1]);i+=1
assert Ls[-2].name=='r'
open('../modelo.js','w').write('// Pesos da rede que lê os cantos das cartas (gerado pelo treino; não editar)\nconst MODELO='+json.dumps(dict(camadas=out,dados=base64.b64encode(b''.join(buf)).decode()))+";\nif(typeof module!=='undefined')module.exports=MODELO;\n")
V=np.load('data.npz')['V'][:20];r,s=m.predict(V,verbose=0);V.tofile('chk.bin');json.dump([r.argmax(1).tolist(),K.ops.softmax(r).numpy().max(1).tolist(),s.argmax(1).tolist()],open('chk.json','w'))
