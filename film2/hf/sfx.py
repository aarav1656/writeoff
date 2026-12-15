import json, sys
import numpy as np
from scipy.signal import butter, sosfilt
sr=48000
tm=json.load(open(sys.argv[1])); out=sys.argv[2]
n=int((tm['total']+1)*sr); y=np.zeros((n,2)); rng=np.random.default_rng(3)
def put(t,s,g=1.0):
    a=int(t*sr); b=min(n,a+len(s))
    if a<0 or a>=n: return
    y[a:b,0]+=s[:b-a]*g; y[a:b,1]+=s[:b-a]*g
def whoosh():
    d=0.42; m=int(d*sr); x=rng.standard_normal(m); tt=np.arange(m)/sr
    env=np.sin(np.pi*np.minimum(1,tt/d))**2
    sos=butter(2,[500,5200],'bp',fs=sr,output='sos'); x=sosfilt(sos,x)*env
    return x*0.22
def thud():
    d=0.5; m=int(d*sr); tt=np.arange(m)/sr
    return np.sin(2*np.pi*(38*tt+60*(1-np.exp(-tt*22))/22))*np.exp(-tt*9)*0.6
def click():
    d=0.12; m=int(d*sr); tt=np.arange(m)/sr
    return (np.sin(2*np.pi*1800*tt)*np.exp(-tt*60)*0.3+np.sin(2*np.pi*620*tt)*np.exp(-tt*40)*0.3)
for e in tm['events']:
    k=e['kind']; s={'whoosh':whoosh,'thud':thud,'click':click}[k]()
    put(e['t'],s)
y=np.clip(y,-1,1)
import wave
with wave.open(out,'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((y*32767).astype('<i2').tobytes())
print('sfx',len(tm['events']),'events')
