# malha.npz -> touro.bin (posicao u16, normal oct i8, ao/cav/chifre/focinho u8, pesos u8, indices u16)
import numpy as np, struct
d=np.load('malha.npz'); a=d['a']; f=d['f']; n=len(a)
p=a[:,:3]; lo=p.min(0); hi=p.max(0)
q=np.round((p-lo)/(hi-lo)*65535).astype('<u2')
nn=a[:,3:6]; nn=nn/np.linalg.norm(nn,axis=1,keepdims=True); s=np.abs(nn).sum(1,keepdims=True); e=nn/s
xy=e[:,:2].copy(); neg=e[:,2]<0; sg=np.where(e[:,:2]>=0,1,-1); xy[neg]=(1-np.abs(e[neg][:,[1,0]]))*sg[neg]
o=np.round(np.clip(xy,-1,1)*127).astype('i1')
u8=lambda x:np.round(np.clip(x,0,1)*255).astype('u1')
ch=a[:,9]; peso=a[:,8]
# ordem dos triangulos por proximidade (cache e compressao melhores)
c=p[f].mean(1); key=np.lexsort((np.round(c[:,0]*6),np.round(c[:,1]*6),np.round(c[:,2]*3))); f=f[key]
u,first=np.unique(f.reshape(-1),return_index=True); order=u[np.argsort(first)]; rm=np.empty(n,int); rm[order]=np.arange(len(order)); f=rm[f]
q,o=q[order],o[order]
A=np.stack([u8(a[:,6]),u8(a[:,7]*.5+.5),u8(ch),u8(peso)],1)[order]; W=np.stack([u8(a[:,10]),u8(a[:,11])],1)[order]
m=len(order); b=struct.pack('<4sII6f',b'TAUR',m,len(f),*lo,*hi)
b+=q.tobytes(); b+=b'\0'*(-len(b)%4); b+=o.tobytes(); b+=b'\0'*(-len(b)%4); b+=A.tobytes(); b+=W.tobytes(); b+=b'\0'*(-len(b)%4); b+=f.astype('<u2').tobytes()
import base64; open('../malha.js','w').write('/* TAURA: a malha 3D do touro, empacotada em texto pra abrir em qualquer lugar. */\nwindow.TOURO_B64="'+base64.b64encode(b).decode()+'";\n'); import zlib; print('vertices',m,'triangulos',len(f),'bytes',len(b),'gzip',len(zlib.compress(b,9)),'caixa',lo.round(2),hi.round(2))
