import ctypes, numpy as np, time, struct, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
L=ctypes.CDLL('./malha.so'); F=ctypes.c_float; I=ctypes.c_int
fp=np.ctypeslib.ndpointer(np.float32,flags='C')
L.grade.argtypes=[fp,I,I,I,F,F,F,F]; L.atributos.argtypes=[fp,I,fp]
h=.0135; x0,y0,z0=-2.42,-2.02,-2.30; nx,ny,nz=int(4.84/h)+1,int(4.90/h)+1,int(3.72/h)+1
t=time.time(); g=np.zeros((nz,ny,nx),np.float32); L.grade(g,nx,ny,nz,x0,y0,z0,h); print('grade',g.shape,round(time.time()-t,1),'s')
v,f,_,_=marching_cubes(g,0.0,spacing=(h,h,h),allow_degenerate=False); del g
v=v[:,::-1]+np.array([x0,y0,z0]); v=v.astype(np.float32); f=f.astype(np.int32)
print('malha bruta',len(v),len(f),round(time.time()-t,1),'s')
# so o maior pedaco
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
A=coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(len(v),)*2); nc,lab=connected_components(A,directed=False)
big=np.bincount(lab).argmax(); keepf=f[lab[f[:,0]]==big]; u,inv=np.unique(keepf,return_inverse=True); v=v[u]; f=inv.reshape(-1,3).astype(np.int32); print('pedacos',nc,'->',len(v),len(f))
# corta o que nunca aparece: costas
alvo=int(sys.argv[1]) if len(sys.argv)>1 else 26000
c=v[f].mean(1); vis=(c[:,2]>-2.05); f=f[vis]; u,inv=np.unique(f,return_inverse=True); v=v[u]; f=inv.reshape(-1,3)
vo,fo=v.astype(np.float32),f.astype(np.int32)
for al,ag in ((260000,3),(110000,4),(56000,5),(alvo,6)):
    vo,fo=fs.simplify(np.ascontiguousarray(vo),np.ascontiguousarray(fo).astype(np.int32),target_count=al,agg=ag); print('  passo',al,len(vo),len(fo))
print('simplificada',len(vo),len(fo))
out=np.zeros((len(vo),12),np.float32); L.atributos(np.ascontiguousarray(vo,np.float32),len(vo),out)
# orientacao dos triangulos conforme a normal
p=out[:,:3]; n=out[:,3:6]; fn=np.cross(p[fo[:,1]]-p[fo[:,0]],p[fo[:,2]]-p[fo[:,0]]); s=(fn*n[fo].mean(1)).sum(1)<0; fo=fo.copy(); fo[s]=fo[s][:,[0,2,1]]
np.savez('malha.npz',a=out,f=fo.astype(np.int32)); print('ok',round(time.time()-t,1),'s','cav',out[:,7].min(),out[:,7].max(),'ao',out[:,6].min(),out[:,6].max())
