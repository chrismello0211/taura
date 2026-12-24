# gera touro.webp (foto de reserva), icones e cartao de link a partir do proprio 3D
import http.server, threading, io, base64, os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFilter
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=RAIZ,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start(); U='http://127.0.0.1:%d'%srv.server_port
APP=RAIZ
def fundo(w,h,cy=.46,c0=(110,34,14),c1=(42,13,8),c2=(18,5,4)):
    im=Image.new('RGB',(w//4,h//4)); px=im.load()
    for y in range(h//4):
        for x in range(w//4):
            d=(((x/(w/4)-.5)/.62)**2+((y/(h/4)-cy)/.56)**2)**.5; a,b,t=(c0,c1,d/.62) if d<.62 else (c1,c2,min(1,(d-.62)/.5)); px[x,y]=tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))
    return im.resize((w,h),Image.BICUBIC).convert('RGBA')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--disable-sync','--no-first-run'])
    pg=b.new_page(viewport={'width':1040,'height':1240})
    pg.set_default_timeout(120000)
    pg.goto(U+'/fonte/palco.html')
    def tira(w,h,js):
        pg.evaluate("([w,h])=>{const c=document.getElementById('c');c.style.width=w+'px';c.style.height=h+'px'}",[w,h])
        d=pg.evaluate("""async(js)=>{if(!window.T){window.T=await Touro.cria(document.getElementById('c'),{foto:true,dprMax:1});}
          const T=window.T;T.aoAndar(()=>{});T.c.ajusta=false;T.c.treme=0;T.e.cab=[.02,0,0];T.e.orelha=[0,0];T.e.folego=.5;T.e.olho=1;T.e.frac=1;T.e.fecha=1;T.e.esc=1;T.e.calor=0;T.e.luz=[.62,1.05,.85,1];T.e.brilhoArgola=1;T.e.bal=[0,0];T.e.ondaF=0;
          (new Function('T',js))(T);T.quadro(0);return document.getElementById('c').toDataURL('image/png')}""",js)
        return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA')
    # 1000x1180 e o enquadramento da tela inicial; os 220 de cima existem so pra ponta do chifre aparecer inteira na abertura sem 3D
    ref=tira(1000,1180,"T.c.olho=[0,.0,9.2];T.c.alvo=[0,.13,0];T.c.fov=.5;T.c.recuo=1;T.c.dy=0;"); f=tira(1000,1400,"T.c.olho=[0,.0,9.2];T.c.alvo=[0,.13,0];T.c.fov=.5;T.c.recuo=1400/1180;T.c.dy=220/1400;")
    import numpy as np
    dif=np.abs(np.asarray(f.crop((0,220,1000,1400))).astype(int)-np.asarray(ref).astype(int)).mean(); print('foto',f.size,'diferenca do enquadramento',round(float(dif),2)); assert dif<3,'inverta o sinal de dy'
    f.resize((800,1120),Image.LANCZOS).save(APP+'touro.webp',quality=82,method=6); pg.evaluate("()=>{T.c.recuo=1;T.c.dy=0}")
    ic=tira(1024,1024,"T.c.olho=[0,-.20,8.2];T.c.alvo=[0,-.02,0];T.c.fov=.505;T.e.luz=[.85,1.25,1.0,1.25];")
    mk=tira(1024,1024,"T.c.olho=[0,.12,8.2];T.c.alvo=[0,.20,0];T.c.fov=.72;T.e.luz=[.85,1.25,1.0,1.25];")
    pg2=b.new_page(viewport={'width':256,'height':256}); pg2.set_content("""<style>body{margin:0;background:transparent}svg{display:block}</style><svg width=256 height=256 viewBox="0 0 256 256"><rect width=256 height=256 rx=58 fill="#3a120a"/><g transform="translate(128 118) scale(1.18) translate(-246 -84)"><path fill="#f4e8d6" d="M246 142C213 142 188 118 188 84 188 60 201 44 201 22 201 12 198 3 191-8 206 3 212 14 212 27 212 49 209.500 62 209.500 84 209.500 106 225 121 246 121 267 121 282.500 106 282.500 84 282.500 62 280 49 280 27 280 14 286 3 301-8 294 3 291 12 291 22 291 44 304 60 304 84 304 118 279 142 246 142Z"/><path d="M230 150a19 19 0 1 0 32 0" fill="none" stroke="#ff8a1e" stroke-width="11" stroke-linecap="round"/></g></svg>"""); pg2.screenshot(path='/tmp/fav.png',omit_background=True)
    b.close()
def poe(img,cy=.5): g=fundo(1024,1024,cy); g.alpha_composite(img); return g.convert('RGB')
I=poe(ic,.55); I.resize((512,512),Image.LANCZOS).save(APP+'icon-512.png'); I.resize((192,192),Image.LANCZOS).save(APP+'icon-192.png'); I.resize((180,180),Image.LANCZOS).save(APP+'apple-touch-icon.png')
poe(mk,.5).resize((512,512),Image.LANCZOS).save(APP+'icon-maskable-512.png')
Image.open('/tmp/fav.png').convert('RGBA').resize((96,96),Image.LANCZOS).save(APP+'favicon.png')
