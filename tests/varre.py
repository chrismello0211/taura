# abre todas as paginas (todas as substancias, exames, guias, SOS) nos dois corpos e procura texto quebrado
import http.server, threading, os
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=os.path.dirname(os.path.dirname(os.path.abspath(__file__))),**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start(); U='http://127.0.0.1:%d/'%srv.server_port
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-background-networking','--disable-sync','--no-first-run']); n=0; ruim=[]
    for sx in 'hm':
        cx=b.new_context(viewport={'width':360,'height':740},locale='pt-BR',service_workers='block'); pg=cx.new_page(); er=[]; pg.on('pageerror',lambda e: er.append(str(e)))
        pg.goto(U+'favicon.png'); pg.evaluate("s=>localStorage.setItem('taura.v1',JSON.stringify(s))",{'v':1,'aceite':1,'perfil':{'nome':'Ana','nasc':1992,'sexo':sx,'sit':'conta'},'cfg':{'abre':'nada','vivo':False}}); pg.goto(U); pg.wait_for_selector('#tela > *')
        for cheio in (False,True):
            if cheio: pg.evaluate("exemplo()")
            r=pg.evaluate("""()=>{const R=['inicio','catalogo','cruzar','saude','pressao','diario','guia','mitos','glossario','fontes','fig','rim','unidades','cartao','relatorio','ajustes','sos',...TAURA_CATALOGO.map(c=>'s-'+c.id),...TAURA_EXAMES.map(e=>'m-'+e.id),...TAURA_GUIAS.map(g=>'g-'+g.id),...TAURA_SOS.map(s=>'sos-'+s.id)],o=[];
              for(const r of R){vai(r,true);const t=document.getElementById('tela').innerText,L=document.documentElement;if(/undefined|NaN|\\[object|null\\b/.test(t))o.push([r,t.match(/.{0,30}(undefined|NaN|\\[object|null\\b).{0,20}/)[0]]);if(t.length<60)o.push([r,'vazia']);if(L.scrollWidth>L.clientWidth)o.push([r,'vaza '+L.scrollWidth]);const s=[...document.querySelectorAll('#tela [data-ir]')].map(e=>e.dataset.ir).filter(h=>{const m=/^(sos|s|m|g|laudo)-(.+)$/.exec(h);if(!m)return !TELAS[h];return m[1]==='s'?!TA.CATI[m[2]]:m[1]==='m'?!TA.EXI[m[2]]:m[1]==='g'?!TAURA_GUIAS.some(g=>g.id===m[2]):m[1]==='sos'?!TAURA_SOS.some(g=>g.id===m[2]):!TA.S.exames.some(x=>x.id===m[2])});if(s.length)o.push([r,'link morto '+s]);const a=[...document.querySelectorAll('[data-a]')].map(e=>e.dataset.a).filter(k=>!ACOES[k]);if(a.length)o.push([r,'botao sem acao '+a])}return [R.length,o]}""")
            n+=r[0]; ruim+=[(sx,cheio,*q) for q in r[1]]
        ruim+=[('erro',e) for e in er]; cx.close()
    b.close()
print(n,'paginas abertas'); print(ruim[:20] if ruim else 'nada quebrado')
