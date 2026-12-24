"""Testa o app de verdade no Chrome: tranca, apagar, exemplo, voltar, backup, laudo colado, ForgeX, offline e atualizacao.
   python3 tests/fluxos.py [nome do teste...]"""
import http.server, threading, json, sys, os, time, re, base64
from playwright.sync_api import sync_playwright
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TROCA={}
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=RAIZ,**k)
    def log_message(s,*a): pass
    def do_GET(s):
        n=s.path.split('?')[0].lstrip('/')
        if n in TROCA:
            b=TROCA[n]; s.send_response(200); s.send_header('Content-Type','text/javascript'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start(); U='http://127.0.0.1:%d/'%srv.server_port
BASE={'v':1,'aceite':1,'perfil':{'nome':'Chris','nasc':1990,'sexo':'h','sit':'conta'},'cfg':{'abre':'nada','vivo':False}}
n=0; falhas=[]
def ok(t,c,x=''):
    global n; n+=1
    if not c: falhas.append(t); print('  FALHA',t,str(x)[:300])
def nova(b,estado=BASE,sw='block',**k):
    cx=b.new_context(viewport={'width':390,'height':844},locale='pt-BR',timezone_id='America/Sao_Paulo',has_touch=True,service_workers=sw,accept_downloads=True,**k); pg=cx.new_page(); pg.set_default_timeout(20000); er=[]
    pg.on('pageerror',lambda e: er.append('ERRO '+str(e))); pg.on('console',lambda m: er.append(m.text) if m.type=='error' else None); pg.er=er
    if estado is not None: pg.goto(U+'favicon.png'); pg.evaluate("s=>localStorage.setItem('taura.v1',JSON.stringify(s))",estado)
    return cx,pg
def entra(pg,h=''): pg.goto(U+h); pg.wait_for_selector('#tela > *',state='attached')
def est(pg): return pg.evaluate("()=>JSON.parse(localStorage.getItem('taura.v1')||'null')")

def t_tranca(b):
    cx,pg=nova(b); entra(pg,'#ajustes'); pg.click('[data-a=pin]'); pg.fill('#pi-a','1234'); pg.fill('#pi-b','1235'); pg.click('#f-pin .bt'); ok('senhas diferentes nao passam',est(pg)['cfg'].get('pin') is None); pg.fill('#pi-b','1234'); pg.click('#f-pin .bt'); pg.wait_for_function("()=>JSON.parse(localStorage.getItem('taura.v1')).cfg.pin"); s=est(pg)['cfg']['pin']; ok('senha nao fica escrita','1234' not in json.dumps(s))
    pg.reload(); pg.wait_for_selector('#tranca:not([hidden]) [data-k]'); ok('app travado e inerte',pg.evaluate("()=>document.getElementById('app').inert"))
    tec=lambda k: pg.click(f'#tranca [data-k="{k}"]')
    for _ in range(4): tec(9)
    pg.wait_for_function("()=>document.getElementById('tr-t').textContent==='Senha errada'"); ok('continua travado',pg.is_visible('#tranca'))
    for k in '1234': tec(k)
    pg.wait_for_selector('#tranca',state='hidden'); ok('abriu',not pg.evaluate("()=>document.getElementById('app').inert"))
    pg.reload(); pg.wait_for_selector('#tranca:not([hidden]) [data-k]')
    for _ in range(5):
        for _ in range(4): tec(0)
        pg.wait_for_timeout(120)
    for k in '1234': tec(k)
    ok('cinco erros faz esperar','Espere' in pg.inner_text('#tr-t') or 'Muitas' in pg.inner_text('#tr-t'),pg.inner_text('#tr-t')); ok('segue travado mesmo com a senha certa',pg.is_visible('#tranca'))
    pg.click('#tr-sos'); ok('emergencia sem senha',pg.locator('#tranca a[href="tel:192"]').count()==1); pg.click('#tr-esq'); pg.click('#tr-ap'); pg.wait_for_selector('#po-sim'); ok('apagou pela tranca',est(pg) is None or not est(pg).get('aceite'),est(pg)); ok('sem erro',not [e for e in pg.er if 'ERRO' in e],pg.er); cx.close()

def t_apaga(b):
    cx,pg=nova(b,{**BASE,'pa':[{'id':'x','ts':1,'s':120,'d':80}],'usos':{'cipionato':{'st':'uso'}}}); entra(pg,'#ajustes'); pg.click('[data-a=apaga-tudo]'); pg.click('#cf-sim'); pg.wait_for_selector('#po-sim'); pg.wait_for_timeout(400); r=pg.evaluate("()=>JSON.stringify(localStorage)"); ok('nada sobrou',('cipionato' not in r) and ('Chris' not in r),r); cx.close()

def t_exemplo(b):
    cx,pg=nova(b,{**BASE,'pa':[{'id':'meu','ts':int(time.time()*1000),'s':121,'d':79}]}); entra(pg,'#saude'); pg.click('[data-a=exemplo]'); pg.click('#cf-sim'); pg.wait_for_selector('.ex-aviso'); ok('exemplo entrou',len(est(pg)['exames'])==3); t=pg.evaluate("async()=>{const b=TR.monta({uso:true,pa:true,ex:true,di:true});return new TextDecoder('latin1').decode(await b.arrayBuffer())}"); ok('PDF diz que e exemplo','Dados de exemplo' in t); pg.click('[data-a=sai-exemplo]'); pg.wait_for_selector('.ex-aviso',state='detached'); e=est(pg); ok('meus dados voltaram',len(e['pa'])==1 and e['pa'][0]['id']=='meu' and not e['exames'] and not e.get('exemplo'),e); cx.close()

def t_voltar(b):
    cx,pg=nova(b); entra(pg); pg.click('#barra [data-ir=catalogo]'); pg.wait_for_selector('.t-cat'); pg.evaluate("scrollTo(0,1500)"); pg.wait_for_timeout(150); y=pg.evaluate('scrollY')
    pg.evaluate("()=>{const b=[...document.querySelectorAll('.peca')].find(x=>{const r=x.getBoundingClientRect();return r.top>120&&r.bottom<700});b.click()}"); pg.wait_for_selector('.t-ficha'); pg.wait_for_timeout(500); ok('ficha abre no topo',pg.evaluate('scrollY')==0,pg.evaluate('scrollY')); pg.click('[data-a=volta]'); pg.wait_for_selector('.t-cat'); pg.wait_for_timeout(500); ok('voltou pro mesmo lugar',abs(pg.evaluate('scrollY')-y)<4,(pg.evaluate('scrollY'),y))
    pg.click('#barra [data-ir=guia]'); pg.wait_for_selector('.t-guia'); pg.go_back(); pg.wait_for_selector('.t-cat'); pg.go_back(); pg.wait_for_selector('.t-inicio'); ok('voltar do celular chega no inicio',True)
    pg.goto(U+'#s-trembolona'); pg.reload(); pg.wait_for_selector('.t-ficha'); 
    cx2,p2=nova(b); entra(p2,'#s-trembolona'); p2.click('[data-a=volta]'); p2.wait_for_selector('.t-cat'); ok('link direto volta pro catalogo',True); cx2.close()
    pg.goto(U+'#nao-existe'); pg.wait_for_selector('.t-inicio'); pg.goto(U+'#s-inventada'); pg.wait_for_selector('.vazio'); ok('sem erro',not [e for e in pg.er if 'ERRO' in e],pg.er); cx.close()

def t_folha(b):
    cx,pg=nova(b); entra(pg); pg.click('.argola'); pg.wait_for_selector('.folha'); pg.keyboard.press('Escape'); pg.wait_for_selector('#folha',state='hidden'); pg.click('.argola'); pg.click('.folha [data-a=pa-nova]'); pg.wait_for_selector('#f-pa'); pg.wait_for_timeout(350)
    pg.type('#pa-s1','14'); pg.fill('#pa-s1','146'); pg.fill('#pa-d1','92'); pg.fill('#pa-s2','138'); pg.fill('#pa-d2','88'); pg.fill('#pa-s3','140'); pg.fill('#pa-d3','86'); ok('media das duas ultimas','139 por 87' in pg.inner_text('#pa-res'),pg.inner_text('#pa-res')); pg.click('#f-pa .bt'); pg.wait_for_function("()=>JSON.parse(localStorage.getItem('taura.v1')).pa.length===1"); p=est(pg)['pa'][0]; ok('guardou',p['s']==139 and p['d']==87,p)
    pg.click('.argola'); pg.click('.folha [data-a=pa-nova]'); pg.fill('#pa-s1','13'); pg.fill('#pa-d1','8'); ok('13 por 8 vira 130 por 80','130 por 80' in pg.inner_text('#pa-res'),pg.inner_text('#pa-res')); pg.fill('#pa-s1','80'); pg.fill('#pa-d1','130'); pg.click('#f-pa .bt'); pg.wait_for_timeout(200); ok('invertida nao passa',len(est(pg)['pa'])==1); pg.keyboard.press('Escape'); pg.wait_for_selector('#folha',state='hidden')
    pg.click('.argola'); pg.click('.folha [data-a=pa-nova]'); pg.wait_for_timeout(350); pg.locator('#pa-s1').press_sequentially('182'); pg.keyboard.type('112'); ok('pula de campo sozinho',pg.input_value('#pa-d1')=='112',pg.input_value('#pa-d1')); ok('crise avisa','192' in pg.inner_text('#pa-res'),pg.inner_text('#pa-res')); pg.click('#f-pa .bt'); pg.wait_for_timeout(300); pg.goto(U+'#inicio'); pg.wait_for_selector('.alerta.s-crit'); ok('inicio mostra a crise','182 por 112' in pg.inner_text('.alertas')); ok('ForgeX pede pra nao treinar','não é dia de treino' in pg.inner_text('.fx')); ok('sem erro',not [e for e in pg.er if 'ERRO' in e],pg.er); cx.close()

def t_backup(b):
    e0={**BASE,'usos':{'trembolona':{'st':'ja'}},'emerg':{'alergia':'Dipirona','remedios':'','doencas':'','contato':'','fone':''}}; cx,pg=nova(b,e0); entra(pg,'#ajustes'); pg.click('[data-a=backup]'); pg.fill('#bk-s','touro2026')
    with pg.expect_download() as d: pg.click('#f-bk .bt')
    c=d.value.path(); t=open(c).read(); ok('arquivo cifrado','Dipirona' not in t and 'trembolona' not in t); ok('nome do arquivo',d.value.suggested_filename.startswith('taura-backup-'),d.value.suggested_filename)
    pg.wait_for_selector('#folha',state='hidden'); pg.evaluate("()=>{TA.S.usos={};TA.S.perfil.nome='Outro';TA.salva()}"); pg.click('[data-a=restaura]'); pg.set_input_files('#rs-a',c); pg.fill('#rs-s','errada99'); pg.click('#f-rs .bt'); pg.wait_for_function("()=>/Senha errada/.test(document.getElementById('aviso').textContent)"); pg.fill('#rs-s','touro2026'); pg.click('#f-rs .bt'); pg.wait_for_selector('.t-inicio'); e=est(pg); ok('voltou igual',e['perfil']['nome']=='Chris' and 'trembolona' in e['usos'] and e['emerg']['alergia']=='Dipirona',e); cx.close()

def t_agenda(b):
    cx,pg=nova(b); entra(pg,'#saude')
    with pg.expect_download() as d: pg.click('[data-a=agenda]')
    t=open(d.value.path(),newline='').read(); ok('agenda tem linhas certas',t.startswith('BEGIN:VCALENDAR\r\n') and t.rstrip().endswith('END:VCALENDAR') and 'RRULE:FREQ=DAILY;INTERVAL=90' in t,t); m=re.search(r'DTSTART;VALUE=DATE:(\d{8})',t); ok('data no futuro',m and m.group(1)>time.strftime('%Y%m%d'),m and m.group(1)); cx.close()

LAUDO="""LABORATORIO MODELO
Data da coleta: 18/11/2026 07:12
HEMOGRAMA COMPLETO
Hemoglobina ................. 17,4 g/dL      13,0 a 17,0
Hematócrito ................. 52,6 %         40,0 a 50,0
Plaquetas ................... 218.000 /mm3   150.000 a 450.000
COLESTEROL HDL: 27 mg/dL
COLESTEROL LDL: 158 mg/dL
TRANSAMINASE PIRUVICA (TGP)
Resultado: 58 U/L
CREATININA
Resultado 1,31 mg/dL
TESTOSTERONA TOTAL 1.310,0 ng/dL
"""
def t_laudo(b):
    cx,pg=nova(b); entra(pg,'#saude'); pg.click('[data-a=exame-novo]'); pg.wait_for_selector('#f-exame'); pg.click('.cola summary'); pg.fill('#ex-cola',LAUDO); pg.click('[data-a=le-laudo]'); pg.wait_for_function("()=>document.getElementById('ex-lido').textContent.length>5"); ok('leu e preencheu',pg.input_value('#ex-ht')=='52,6' and pg.input_value('#ex-tt')=='1310' and pg.input_value('#ex-plaq')=='218',[pg.input_value('#ex-ht'),pg.input_value('#ex-tt'),pg.input_value('#ex-plaq')]); ok('leu a data',pg.input_value('#ex-data')=='2026-11-18',pg.input_value('#ex-data')); print('   ',pg.inner_text('#ex-lido'))
    pg.fill('#ex-k','44'); ok('numero impossivel marcado',pg.evaluate("()=>document.getElementById('ex-k').nextElementSibling.textContent")=='Confira'); pg.click('#f-exame [type=submit]'); pg.wait_for_timeout(200); ok('nao salva com numero impossivel',not est(pg).get('exames')); pg.fill('#ex-k','4,4'); pg.reload(); pg.wait_for_selector('#f-exame'); ok('rascunho sobrevive a recarregar',pg.input_value('#ex-ht')=='52,6' and pg.input_value('#ex-k')=='4,4',pg.input_value('#ex-ht')); pg.click('#f-exame [type=submit]'); pg.wait_for_function("()=>JSON.parse(localStorage.getItem('taura.v1')).exames.length===1"); e=est(pg)['exames'][0]; ok('salvou tudo',e['v']['ht']==52.6 and e['v']['tt']==1310 and e['v']['tgp']==58 and e['v']['crea']==1.31 and e['data']=='2026-11-18',e); ok('sem erro',not [x for x in pg.er if 'ERRO' in x],pg.er); cx.close()

def t_forgex(b):
    """o ForgeX grava em tg_treinos: {id:{id,titulo,inicio,fim,series,volume,ex,apagado?}}"""
    H=3600000; D=24*H; agora=int(time.time()*1000); tr={'a':{'id':'a','titulo':'Peito e tríceps','inicio':agora-D,'fim':agora-D+62*60000,'series':18,'volume':9000,'ex':[]},'b':{'id':'b','titulo':'Perna pesada','inicio':agora-3*D,'fim':agora-3*D+70*60000,'series':20,'ex':[]},'c':{'id':'c','titulo':'Apagado','inicio':agora-H,'fim':agora,'series':1,'ex':[],'apagado':True},'d':{'id':'d','titulo':'Futuro','inicio':agora+9*D,'fim':agora+9*D,'ex':[]}}
    cx,pg=nova(b); entra(pg); ok('sem ForgeX no aparelho nao pergunta',pg.locator('.fx-pede').count()==0); pg.evaluate("t=>localStorage.setItem('tg_treinos',JSON.stringify(t))",tr); pg.reload(); pg.wait_for_selector('.fx-pede'); ok('nao mostra treino antes de permitir','Peito' not in pg.inner_text('.fx')); pg.click('[data-a=fx-sim]'); pg.wait_for_selector('.fx-pede',state='detached'); x=pg.inner_text('.fx'); ok('ultimo treino certo','Peito e tríceps' in x and '62 minutos e 18 séries' in x and '2 treinos nos últimos 7 dias' in x,x)
    antes=pg.evaluate("()=>localStorage.getItem('tg_treinos')"); pg.evaluate("()=>{const d=new Date();TA.S.exames=[{id:'e',data:TA.iso(d),v:{tgo:90,tgp:60,ggt:30,ck:900,bt:.8}}];TA.salva();vai('laudo-e')}"); pg.wait_for_selector('.fx-nota'); ok('laudo avisa treino perto da coleta','2 treinos registrados' in pg.inner_text('.fx-nota'),pg.inner_text('.fx-nota')); ok('nao mexe nos dados do ForgeX',antes==pg.evaluate("()=>localStorage.getItem('tg_treinos')"))
    pg.evaluate("()=>vai('ajustes')"); pg.click('[data-a=apaga-tudo]'); pg.click('#cf-sim'); pg.wait_for_selector('#po-sim'); ok('apagar tudo no TAURA nao toca no ForgeX',antes==pg.evaluate("()=>localStorage.getItem('tg_treinos')")); cx.close()
    cx,pg=nova(b); pg.evaluate("()=>localStorage.setItem('tg_treinos','{quebrado')"); entra(pg); pg.click('[data-a=fx-nao]'); pg.wait_for_selector('.fx-pede',state='detached'); pg.reload(); pg.wait_for_selector('.fx'); ok('nao pergunta de novo',pg.locator('.fx-pede').count()==0); ok('dado estranho nao derruba',not [e for e in pg.er if 'ERRO' in e],pg.er); cx.close()

def t_menor(b):
    cx,pg=nova(b,None); pg.goto(U); pg.wait_for_selector('#po-nao',timeout=60000); pg.click('#po-nao'); pg.wait_for_selector('.t-menor'); ok('barra escondida',not pg.is_visible('#barra')); pg.reload(); pg.wait_for_selector('.t-menor'); ok('continua na pagina de menor',True); pg.goto(U+'#catalogo'); pg.wait_for_timeout(300); ok('link direto nao abre o catalogo',pg.locator('.t-cat').count()==0); pg.click('#me-volta'); pg.wait_for_selector('#po-sim',timeout=60000); ok('da pra corrigir',True); cx.close()

def t_calmo(b):
    cx,pg=nova(b,{**BASE,'cfg':{'abre':'longa','vivo':True}},reduced_motion='reduce'); entra(pg); pg.wait_for_timeout(500); ok('sem filme com movimento reduzido',not pg.is_visible('#abertura')); cx.close()

CENA="()=>{const T=Abertura.touro;return T?[T.c.olho.map(x=>+x.toFixed(2)),+T.e.calor.toFixed(2),+T.e.fecha.toFixed(2)]:null}"
def t_filme(b):
    """o filme tem que mandar na camera em todas as portas de entrada: portao, abertura diaria e o botao dos ajustes"""
    cx,pg=nova(b,None); pg.goto(U); pg.wait_for_selector('#po-sim',timeout=60000); pg.wait_for_timeout(600); pg.click('#po-sim'); pg.wait_for_selector('#abertura.filme'); v=[]
    for _ in range(60):
        r=pg.evaluate(CENA)
        if not r: break
        v.append(r); pg.wait_for_timeout(90)
    ok('comeca colado no olho',any(x[0][2]<3.4 for x in v),v[:3]); ok('chifre esquenta',max(x[1] for x in v)>.8,[x[1] for x in v][::6]); ok('argola fecha no meio, nao no comeco',v[0][2]==0 and v[-1][2]==1,(v[0],v[-1])); pg.wait_for_function("()=>document.getElementById('abertura').hidden",timeout=20000); ok('cai na entrada',pg.is_visible('.t-ent')); ok('sem erro',not [e for e in pg.er if 'ERRO' in e],pg.er); cx.close()
    cx,pg=nova(b,{**BASE,'cfg':{'abre':'curta','vivo':False}}); pg.goto(U); pg.wait_for_selector('#abertura.filme',timeout=60000); pg.wait_for_timeout(300); pg.mouse.click(195,300); pg.wait_for_function("()=>document.getElementById('abertura').hidden",timeout=20000); ok('toque pula a curta e abre o inicio',pg.is_visible('.t-inicio')); pg.evaluate("vai('ajustes')"); pg.click('[data-a=ver-abertura]'); pg.wait_for_selector('#abertura.filme',timeout=60000); pg.wait_for_timeout(500); r=pg.evaluate(CENA); ok('rever a abertura toca o filme inteiro',r and r[0][2]<3.4,r); pg.click('.ab-pula'); pg.wait_for_function("()=>document.getElementById('abertura').hidden",timeout=20000); ok('volta pros ajustes',pg.is_visible('.t-aj')); ok('sem erro 2',not [e for e in pg.er if 'ERRO' in e],pg.er); cx.close()

def t_rede_lenta(b):
    """malha demorando ou faltando: o texto do portao aparece na hora e ninguem fica preso"""
    cx,pg=nova(b,None); pg.route('**/malha.js',lambda r: None); pg.goto(U,wait_until='commit'); pg.wait_for_selector('#po-sim',timeout=3000); ok('portao aparece sem o 3D',True); t0=time.time(); pg.click('#po-sim'); pg.wait_for_selector('.t-ent',timeout=20000); pg.wait_for_function("()=>document.getElementById('abertura').hidden",timeout=20000); ok('segue sem o 3D em menos de 10 s',time.time()-t0<10,time.time()-t0); ok('sem erro',not [e for e in pg.er if 'ERRO' in e],pg.er); cx.close()
    cx,pg=nova(b,{**BASE,'cfg':{'abre':'curta','vivo':False}}); pg.route('**/malha.js',lambda r: None); t0=time.time(); pg.goto(U,wait_until='commit'); pg.wait_for_selector('.t-inicio'); pg.wait_for_function("()=>document.getElementById('abertura').hidden",timeout=20000); ok('abertura diaria desiste rapido',time.time()-t0<5,time.time()-t0); cx.close()
    cx,pg=nova(b,None); pg.route('**/malha.js',lambda r: r.abort()); pg.goto(U,wait_until='commit'); pg.click('#po-sim'); pg.wait_for_function("()=>document.getElementById('abertura').hidden",timeout=20000); ok('malha faltando nao trava',pg.is_visible('.t-ent')); cx.close()
    cx,pg=nova(b,None); pg.route('**/malha.js',lambda r: None); pg.goto(U,wait_until='commit'); pg.click('#po-nao'); pg.wait_for_selector('.t-menor'); ok('menor sem esperar o 3D',True); cx.close()

def t_offline(b):
    cx,pg=nova(b,BASE,sw='allow'); entra(pg); pg.wait_for_function("()=>navigator.serviceWorker.ready.then(()=>true)"); pg.wait_for_function("async()=>{const k=await caches.keys();if(!k.length)return false;const c=await caches.open(k[0]);return (await c.keys()).length>=20}"); pg.reload(); pg.wait_for_selector('.t-inicio'); ok('service worker no comando',pg.evaluate("()=>!!navigator.serviceWorker.controller"))
    cx.set_offline(True); pg.reload(); pg.wait_for_selector('.t-inicio'); pg.goto(U+'#s-trembolona'); pg.wait_for_selector('.t-ficha'); ok('abre sem internet',True); r=pg.evaluate("async()=>[(await fetch('malha.js')).ok,(await fetch('archivo.woff2')).ok,(await fetch('touro.webp')).ok]"); ok('3D e letra sem internet',all(r),r); cx.set_offline(False)
    pg.goto(U+'#inicio'); pg.reload(); pg.wait_for_selector('.t-inicio'); pg.evaluate("async()=>{for(const k of await caches.keys())await caches.delete(k)}"); ok('cache apagado por outro app',pg.evaluate("()=>caches.keys()")==[]); pg.reload(); pg.wait_for_function("async()=>{const k=await caches.keys();if(!k.length)return false;return (await (await caches.open(k[0])).keys()).length>=20}"); cx.set_offline(True); pg.reload(); pg.wait_for_selector('.t-inicio'); ok('se recupera e volta a abrir sem internet',pg.evaluate("async()=>(await fetch('malha.js')).ok")); cx.set_offline(False)
    v=open(RAIZ+'/sw.js','rb').read(); TROCA['sw.js']=re.sub(rb"VERSAO = '[^']+'",b"VERSAO = '2099.1.1'",v); ok('troca de versao preparada',TROCA['sw.js']!=v); pg.goto(U+'#inicio'); pg.reload(); pg.wait_for_selector('#nova:not([hidden])'); ok('avisa versao nova',True); 
    with pg.expect_navigation(): pg.click('#nova')
    pg.wait_for_selector('.t-inicio'); k=pg.evaluate("()=>caches.keys()"); ok('cache velho saiu',k==['taura-2099.1.1'],k); TROCA.clear(); ok('dados continuam',est(pg)['perfil']['nome']=='Chris'); cx.close()

ROTAS=['inicio','catalogo','s-trembolona','s-oxandrolona','cruzar','saude','m-ht','pressao','diario','exame','guia','g-injecao','g-coracao','mitos','glossario','fontes','fig','rim','unidades','cartao','relatorio','ajustes','sos','sos-peito']
def t_largura(b):
    cx,pg=nova(b); entra(pg); pg.evaluate("exemplo()"); ruim=[]
    for w in (320,360,412,700,1280):
        pg.set_viewport_size({'width':w,'height':800})
        for r in ROTAS:
            pg.evaluate("r=>vai(r,true)",r); pg.wait_for_timeout(30); x=pg.evaluate("()=>{const L=document.documentElement.clientWidth;if(document.documentElement.scrollWidth<=L)return null;const o=[];document.querySelectorAll('#app *').forEach(e=>{const q=e.getBoundingClientRect();if(q.right>L+1&&q.width&&!e.closest('.rola')&&!e.closest('svg'))o.push(e.tagName+'.'+(e.className.baseVal??e.className)+':'+Math.round(q.right))});return [document.documentElement.scrollWidth,o.slice(0,4)]}")
            if x: ruim.append((w,r,x))
    ok('nada vaza pro lado',not ruim,ruim[:6]); ok('sem erro',not [e for e in pg.er if 'ERRO' in e],pg.er); cx.close()

T=[(k[2:],v) for k,v in list(globals().items()) if k.startswith('t_')]; quer=sys.argv[1:]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--disable-sync','--no-first-run'])
    for k,f in T:
        if quer and k not in quer: continue
        t0=time.time()
        try: f(b)
        except Exception as e: falhas.append(k); print('  QUEBROU',k,str(e)[:500])
        print(k,round(time.time()-t0,1),'s')
    b.close()
print(f'{n-len([x for x in falhas])} de {n} passaram' if not falhas else f'FALHAS: {falhas}'); os._exit(1 if falhas else 0)
