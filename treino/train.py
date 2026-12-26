import os;os.environ['TF_CPP_MIN_LOG_LEVEL']='3'
import numpy as np,tensorflow as tf,time
from tensorflow import keras as K;L=K.layers
D=np.load('data.npz');X,Y,V,U=[D[k] for k in'XYVU']
lab=lambda y:(np.where(y<0,13,y>>2),np.where(y<0,4,y&3))
i=K.Input((64,32,3));x=L.Rescaling(1/127.5,-1)(i)
for n in(12,24,48,64):x=L.Conv2D(n,3,padding='same',use_bias=False)(x);x=L.BatchNormalization()(x);x=L.ReLU()(x);x=L.MaxPool2D()(x)
x=L.Flatten()(x);x=L.Dropout(.2)(x);x=L.Dense(64,activation='relu')(x);x=L.Dropout(.2)(x)
m=K.Model(i,[L.Dense(14,name='r')(x),L.Dense(5,name='s')(x)])
E=7;B=256;ce=K.losses.SparseCategoricalCrossentropy(from_logits=True)
m.compile(K.optimizers.Adam(K.optimizers.schedules.CosineDecay(3e-3,E*len(X)//B)),loss=[ce,ce])
ds=tf.data.Dataset.from_tensor_slices((X,lab(Y))).shuffle(20000).batch(B).prefetch(2)
t=time.time();r,s=lab(U)
for e in range(E):
    h=m.fit(ds,verbose=0);a,b=m.predict(V,verbose=0,batch_size=512);ok=(a.argmax(1)==r)&(b.argmax(1)==s);p=U>=0
    print(e,round(h.history['loss'][0],3),'carta',ok[p].mean().round(4),'neg',ok[~p].mean().round(4),round(time.time()-t),flush=True)

import gen;R=np.random.default_rng(3)
for d in gen.HOLD:
    z=[gen.one(R,[d],0) for _ in range(300)];a,b=m.predict(np.stack([q for q,_ in z]),verbose=0);y=np.array([q for _,q in z]);print(d,((a.argmax(1)==y>>2)).mean().round(3),(b.argmax(1)==(y&3)).mean().round(3),flush=True)
m.save('m.keras')
