/* TAURA: arranque, rotas, touro da tela inicial, tranca e atualizacao. */
(() => {
  'use strict';
  const W = window, A = W.TA, T = W.TELAS, AC = W.ACOES, { $, $$, ic } = A;
  const app = $('#app'), tela = $('#tela'), tranca = $('#tranca'), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const S = () => A.S;

  /* ---------- rotas: #catalogo, #s-trembolona, #m-ht, #g-parar, #sos-peito ---------- */
  const RAIZ = { inicio: 'inicio', catalogo: 'catalogo', saude: 'saude', pressao: 'saude', diario: 'saude', guia: 'guia' };
  const PAI = { s: 'catalogo', m: 'saude', laudo: 'saude', exame: 'saude', g: 'guia', cruzar: 'catalogo', mitos: 'guia', glossario: 'guia', fontes: 'guia', ajustes: 'guia', relatorio: 'guia', cartao: 'sos', fig: 'guia', rim: 'guia', unidades: 'guia', sosi: 'sos' };
  const NOME = { catalogo: 'Catálogo', saude: 'Saúde', pressao: 'Pressão', diario: 'Diário', guia: 'Guia', sos: 'SOS', cruzar: 'Cruzar', mitos: 'Mitos', glossario: 'Glossário', fontes: 'Fontes', ajustes: 'Ajustes', relatorio: 'Relatório', cartao: 'Cartão', fig: 'Fígado ou treino', rim: 'Rim', unidades: 'Unidades', exame: 'Exame', laudo: 'Laudo', sosi: 'SOS' };
  const le = () => { const h = location.hash.replace(/^#/, ''); if (!h) return ['inicio']; const m = /^(sos|s|m|g|laudo)-(.+)$/.exec(h); if (m) return [m[1] === 'sos' ? 'sosi' : m[1], decodeURIComponent(m[2])]; return [T[h] ? h : 'inicio']; };
  let atual = null, passos = (history.state && history.state.p) || 0, indo = false, voltando = false; const rolagem = {};
  function vai(h, troca) { A.fechaFolha(); const n = '#' + (h || 'inicio'); if (location.hash === n || (h === 'inicio' && !location.hash)) { desenha(); scrollTo(0, 0); return; } if (troca) { history.replaceState({ p: passos }, '', n); desenha(); scrollTo(0, 0); } else { indo = true; location.hash = n; } }
  function desenha(mantem) {
    if (!S().aceite) { if (S().menor) { telaMenor(); return; } pinta(['entrada'], mantem); return; } pinta(le(), mantem);
  }
  function pinta(r, mantem) {
    const [n, id] = r, chave = r.join('-'), y = mantem ? scrollY : null; if (atual && atual !== chave) rolagem[atual] = scrollY; guardaTouro();
    const raiz = RAIZ[n]; app.dataset.tela = n; tela.innerHTML = T[n](id); $('#topo').innerHTML = topo(n, id); $$('#barra [data-ir]').forEach((b) => { const o = b.dataset.ir === raiz; b.classList.toggle('on', o); if (o) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); $('#barra').hidden = n === 'entrada';
    document.title = (NOME[n] || (W.TITULOS[n] && W.TITULOS[n](id)) || '') ? `${(W.TITULOS[n] && W.TITULOS[n](id)) || NOME[n]} | TAURA` : 'TAURA';
    A.depois(); if (T[n].monta) T[n].monta(); if (n === 'inicio') poeTouro(); const mudou = atual !== chave; atual = chave; if (mantem) scrollTo(0, y); else if (mudou) { scrollTo(0, voltando ? rolagem[chave] || 0 : 0); if (!voltando && W.__pronto) tela.focus({ preventScroll: true }); } voltando = false; rola();
  }
  const topo = (n, id) => n === 'entrada' ? `<span class="tp-marca">${W.Abertura.marca()}</span>` : `${RAIZ[n] && n !== 'pressao' && n !== 'diario' || n === 'pressao' || n === 'diario' ? `<a class="tp-marca" href="#inicio" data-ir="inicio" aria-label="Início">${W.Abertura.marca()}</a>` : `<button class="tp-volta" data-a="volta" aria-label="Voltar">${ic('esq')}<span>${n === 'sos' ? 'Voltar' : NOME[PAI[n]] || 'Voltar'}</span></button>`}${n === 'sos' || n === 'sosi' || n === 'cartao' ? '' : `<button class="tp-sos" data-ir="sos">${ic('alerta')}SOS</button>`}`;
  /* quantos passos ha pra tras fica no proprio historico: assim o botao Voltar do celular e o do app combinam */
  addEventListener('hashchange', () => { A.fechaFolha(); voltando = !indo; if (indo) { passos++; history.replaceState({ p: passos }, ''); } else passos = (history.state && history.state.p) || 0; indo = false; const troca = () => desenha(); if (document.startViewTransition && !calmo.matches && W.__brinco) { const b = W.__brinco; W.__brinco = null; b.style.viewTransitionName = 'brinco'; document.startViewTransition(() => { b.style.viewTransitionName = ''; troca(); }); } else troca(); });
  AC.volta = () => { if (passos > 0) history.back(); else { const [n] = le(); vai(PAI[n] || 'inicio', true); } };
  const rola = () => app.classList.toggle('rolou', scrollY > 24); addEventListener('scroll', rola, { passive: true });
  document.addEventListener('click', (ev) => {
    const i = ev.target.closest('[data-ir]'), a = ev.target.closest('[data-a]');
    if (a && (!i || i.contains(a))) { const f = AC[a.dataset.a]; if (f) { ev.preventDefault(); f(a, ev); return; } }
    if (i) { ev.preventDefault(); const b = i.classList.contains('peca') ? $('.brinco', i) : null; if (b) W.__brinco = b; vai(i.dataset.ir); }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') A.fechaFolha(); if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('g[data-a]')) { ev.preventDefault(); AC[ev.target.dataset.a](ev.target); } if (ev.key === 'Tab') { const f = $('#folha .folha'); if (f) { const l = $$('button,a[href],input,select,textarea', f).filter((x) => !x.disabled && x.offsetParent); if (!l.length) return; const p = l[0], u = l[l.length - 1]; if (ev.shiftKey && (document.activeElement === p || document.activeElement === f)) { ev.preventDefault(); u.focus(); } else if (!ev.shiftKey && document.activeElement === u) { ev.preventDefault(); p.focus(); } } } });

  /* ---------- o touro da tela inicial: um canvas so, que vai e volta ---------- */
  let palco = null, touro = null, criando = null, semGL = false, olheiro = null;
  function guardaTouro() { if (palco && palco.parentNode !== $('#guarda')) { if (touro) touro.desliga(); $('#guarda').append(palco); } if (olheiro) { olheiro.disconnect(); olheiro = null; } }
  function poeTouro() {
    const v = $('#vaga'); if (!v) return; if (!palco) { palco = document.createElement('div'); palco.className = 'palco'; palco.innerHTML = '<img src="touro.webp" alt="" class="foto" decoding="async"><canvas aria-hidden="true"></canvas>'; }
    v.append(palco); const pl = $('#placar'); if (semGL || !S().cfg.vivo) { palco.classList.remove('vivo'); if (pl) pl.classList.add('fixo'); return; } if (W.__filme) return;
    if (!criando) criando = W.Touro.cria($('canvas', palco), { dprMax: 2, caiu: () => { semGL = true; palco.classList.remove('vivo'); } }).then((t) => { touro = t; t.c.olho = [0, .0, 9.2]; t.c.alvo = [0, .13, 0]; t.c.fov = .5; t.c.ajusta = false; t.e.luz = [.62, 1.05, .85, 1]; t.e.brasas = calmo.matches ? 0 : .7; return t; }).catch((e) => { console.warn(e); semGL = true; return null; });
    criando.then((t) => { if (!t) { palco.classList.remove('vivo'); if (pl) pl.classList.add('fixo'); return; } if (palco.parentNode !== $('#vaga')) return; arma(t); });
  }
  function arma(t) {
    const c = A.checkup(), ok = c.filter((i) => i.st === 'ok').length, al = A.alertas(), cr = al.some((a) => a.st === 'crit'), alvo = ok / c.length; if (cr) t.cor([.9, .05, .02], [1.7, .30, .10], [1.6, .16, .05]); else t.cor([1.0, .16, .01], [1.7, .78, .16], ok === c.length ? [1.5, .85, .30] : [1.5, .62, .10]);
    let f = calmo.matches ? alvo : 0; const pl = $('#placar'), h = palco.clientHeight, w = palco.clientWidth; t.c.fov = 2 * Math.atan(Math.tan(.5 / 2) * Math.max(1, (h / Math.max(w, 1)) * .82)); t.vida.base = [.02, 0, 0];
    t.aoAndar((dt, tt) => { t.respira(dt, tt); f += (alvo - f) * Math.min(1, dt * 2.6); t.e.frac = alvo >= 1 && f > .985 ? 1 : f; if (pl && pl.isConnected) { const a = t.argolaNaTela(); if (a) { pl.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px) translate(-50%,-50%)`; pl.style.setProperty('--r', a.r.toFixed(1) + 'px'); pl.classList.add('on'); } } });
    t.quadro(.016); palco.classList.add('vivo'); if (calmo.matches) { t.quadro(.3); return; } t.liga();
    olheiro = new IntersectionObserver((e) => { const v = e[0].isIntersecting && !document.hidden; if (v) t.liga(); else t.desliga(); }, { threshold: .05 }); olheiro.observe(palco);
  }
  W.cutuca = () => { if (S().cfg.som) W.Abertura.Som.liga(); if (!touro) return; touro.bufa(); touro.pulsa(); if (S().cfg.som) setTimeout(() => W.Abertura.Som.bufa(), 30); W.Abertura.treme(45); };
  document.addEventListener('visibilitychange', () => { if (touro && palco && palco.parentNode && palco.parentNode.id === 'vaga') { if (document.hidden) touro.desliga(); else if (!calmo.matches && S().cfg.vivo) touro.liga(); } });
  addEventListener('pointermove', (ev) => { if (touro && touro.ligado && palco) { const r = palco.getBoundingClientRect(); if (ev.clientY < r.bottom + 200) touro.olhaPara((ev.clientX - r.left) / r.width * 2 - 1, (ev.clientY - r.top) / r.height * 2 - 1); } }, { passive: true });
  addEventListener('pointerup', () => { if (touro) setTimeout(() => touro.olhaPara(0, 0), 900); }, { passive: true });
  addEventListener('resize', () => { clearTimeout(W.__rs); W.__rs = setTimeout(() => { if (touro && atual === 'inicio') arma(touro); if (['pressao', 'diario'].includes(atual) || (atual || '').startsWith('m-')) desenha(true); }, 180); });

  /* ---------- abertura ---------- */
  const caixa = $('#abertura');
  async function passaFilme(curta, revela = true) {
    W.__filme = true; if (touro) touro.desliga(); caixa.hidden = false; caixa.className = 'on'; scrollTo(0, 0);
    if (S().cfg.som && !curta) W.Abertura.Som.liga();
    /* com senha ligada, o que aparece dentro da argola e a tranca, nunca o conteudo */
    const alvo = tranca.hidden ? app : tranca;
    try { if (!W.Abertura.touro) await Promise.race([W.Abertura.monta(caixa), espera(curta ? 2500 : 8000).then(() => { if (!W.Abertura.touro) throw new Error('malha demorou'); })]); app.hidden = false; alvo.style.clipPath = 'circle(0px at 50% 50%)'; alvo.classList.add('dentro'); await W.Abertura.toca({ curta, app: revela ? alvo : null }); } catch (e) { console.warn('abertura sem 3D:', e); if (!curta || e.message !== 'malha demorou') await semFilme(); }
    alvo.classList.remove('dentro'); alvo.style.clipPath = ''; caixa.hidden = true; caixa.className = ''; W.__filme = false; if (atual === 'inicio') poeTouro();
  }
  const semFilme = () => new Promise((r) => { caixa.innerHTML = `<img class="ab-foto" src="touro.webp" alt=""><div class="ab-letras parada">${W.Abertura.marca('grande')}<p class="ab-slogan">Força sob controle.</p></div>`; caixa.hidden = false; app.hidden = false; setTimeout(() => { caixa.innerHTML = ''; r(); }, calmo.matches ? 700 : 1500); });
  W.passaFilme = passaFilme;

  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  /* o texto aparece na hora; o touro entra quando a malha termina de baixar */
  async function portao() {
    caixa.hidden = false; caixa.className = 'on portao'; let vivo = false, foi = false, pronto = Promise.resolve();
    const foto = () => { $$('canvas,.ab-letras,.ab-pula', caixa).forEach((x) => x.remove()); caixa.insertAdjacentHTML('afterbegin', '<img class="ab-foto escura" src="touro.webp" alt="">'); };
    if (calmo.matches) foto(); else pronto = W.Abertura.monta(caixa).then(() => { if (foi) W.Abertura.desmonta(); else { vivo = true; W.Abertura.espreita(); } }).catch((e) => { console.warn(e); if (!foi) foto(); });
    caixa.insertAdjacentHTML('beforeend', `<div class="porta"><h1>Só entra com 18 anos ou mais</h1><p>Aqui se fala de anabolizante sem propaganda: o risco de cada um, como ler teus exames e quando correr pro médico.</p><button class="bt" id="po-sim">Tenho 18 anos ou mais</button><button class="tx" id="po-nao">Sou menor de idade</button></div>`);
    $('#po-nao').onclick = () => { foi = true; W.Abertura.desmonta(); caixa.hidden = true; menor(); };
    $('#po-sim').onclick = async () => { const p = $('.porta', caixa); $$('button', p).forEach((b) => { b.disabled = true; }); p.classList.add('sai'); W.Abertura.Som.liga(); W.Abertura.Som.toque(); W.Abertura.treme(15); desenha(); await Promise.all([espera(320), Promise.race([pronto, espera(6000)])]); p.remove(); if (vivo) await passaFilme(false); else { foi = true; await semFilme(); caixa.hidden = true; } W.__pronto = true; };
  }
  function menor() { S().menor = true; A.salva(); app.hidden = false; telaMenor(); }
  W.menor = menor;
  function telaMenor() {
    guardaTouro(); atual = 'menor'; app.dataset.tela = 'menor'; $('#barra').hidden = true; $('#topo').innerHTML = `<span class="tp-marca">${W.Abertura.marca()}</span>`;
    tela.innerHTML = `<div class="t-menor"><h1>Este app ainda não é pra você</h1><p class="grande">Mas esta parte é: anabolizante antes de terminar de crescer fecha o osso, e a altura para ali. Também pode desligar tua produção de hormônio por muito tempo.</p><section class="faixa osso"><h2>Já usou, ou alguém te ofereceu?</h2><p>Pare e conte pra um adulto de confiança. O posto de saúde atende adolescente com sigilo, e ninguém ali vai te prender. Médico do adolescente se chama hebiatra.</p></section><section class="bloco"><h2>Se estiver passando mal</h2><div class="sos-tel"><a href="tel:192"><b>192</b><span>SAMU</span></a><a href="tel:188"><b>188</b><span>CVV, pra conversar</span></a></div></section><section class="bloco"><h2>Quer ganhar corpo?</h2><p>Treino bem feito, comida de verdade e oito horas de sono rendem muito nessa idade, porque teu hormônio já está no auge.</p></section><div class="pad"><button class="tx" id="me-volta">Marquei errado, tenho 18 ou mais</button></div></div>`; scrollTo(0, 0); $('#me-volta').onclick = () => { S().menor = false; A.salva(); location.reload(); };
  }

  /* ---------- tranca ---------- */
  let erros = 0, ateQuando = 0, saiu = 0;
  function trava() { if (!S().cfg.pin || !S().aceite) return; A.fechaFolha(); let v = ''; tranca.innerHTML = `<div class="tr-c">${W.Abertura.marca()}<p id="tr-t">Digite tua senha</p><div class="tr-p" aria-hidden="true">${'<i></i>'.repeat(4)}</div><div class="tr-k">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'x'].map((k) => (k === '' ? '<span></span>' : `<button data-k="${k}" ${k === 'x' ? 'aria-label="Apagar"' : ''}>${k === 'x' ? ic('esq') : k}</button>`)).join('')}</div><div class="tr-b"><button class="tx" id="tr-sos">Emergência</button><button class="tx" id="tr-esq">Esqueci a senha</button></div></div>`; tranca.hidden = false; app.inert = true;
    const pinta2 = () => $$('.tr-p i', tranca).forEach((q, i) => q.classList.toggle('on', i < v.length));
    const poe = async (k) => { if (Date.now() < ateQuando) { $('#tr-t').textContent = `Espere ${Math.ceil((ateQuando - Date.now()) / 1000)} segundos`; return; } if (k === 'x') v = v.slice(0, -1); else if (v.length < 4) v += k; pinta2(); if (v.length === 4) { const t = v; v = ''; if (await W.TR.confere(t)) { erros = 0; tranca.classList.add('abre'); W.Abertura.treme(20); setTimeout(() => { tranca.hidden = true; tranca.classList.remove('abre'); tranca.innerHTML = ''; app.inert = false; }, 260); } else { erros++; W.Abertura.treme([40, 40, 40]); if (erros >= 5) ateQuando = Date.now() + 30000 * (erros - 4); $('#tr-t').textContent = erros >= 5 ? 'Muitas tentativas. Espere um pouco' : 'Senha errada'; const c = $('.tr-p', tranca); c.classList.remove('nao'); void c.offsetWidth; c.classList.add('nao'); setTimeout(pinta2, 200); } } };
    tranca.onclick = (ev) => { const b = ev.target.closest('[data-k]'); if (b) poe(b.dataset.k); }; tranca.onkeydown = (ev) => { if (/^\d$/.test(ev.key)) poe(ev.key); if (ev.key === 'Backspace') poe('x'); }; tranca.tabIndex = -1; tranca.focus({ preventScroll: true });
    $('#tr-sos').onclick = () => { $('.tr-c', tranca).insertAdjacentHTML('afterbegin', '<div class="sos-tel"><a href="tel:192"><b>192</b><span>SAMU</span></a><a href="tel:188"><b>188</b><span>CVV</span></a><a href="tel:08007226001"><b>0800 722 6001</b><span>Intoxicação</span></a></div>'); $('#tr-sos').remove(); };
    $('#tr-esq').onclick = () => { const p = $('#tr-t'); p.innerHTML = 'Sem a senha, o jeito é apagar tudo deste aparelho. Se tem backup, dá pra restaurar depois. <button class="tx" id="tr-ap">Apagar tudo e recomeçar</button>'; $('#tr-ap').onclick = () => { A.zera(); location.hash = ''; location.reload(); }; }; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { saiu = Date.now(); S().visto = Date.now(); A.salva(); if (S().cfg.pin && S().aceite) document.documentElement.classList.add('coberto'); } else { document.documentElement.classList.remove('coberto'); if (S().cfg.pin && saiu && Date.now() - saiu > 60000 && tranca.hidden) trava(); } });

  /* ---------- instalar e atualizar ---------- */
  const dentro = () => W.self !== W.top, instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone; let pedido = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; convida(); });
  function convida() { if (dentro() || instalado() || S().semConvite || !S().aceite || $('#instala')) return; const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1); if (!pedido && !ios) return; const r = $('.t-inicio .rodape'); if (!r) return; r.insertAdjacentHTML('beforebegin', `<section class="faixa instala" id="instala"><h2>Ponha o TAURA na tela de início</h2><p>${pedido ? 'Abre em tela cheia e funciona sem internet.' : 'No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Funciona sem internet e o iPhone não apaga teus dados.'}</p><div class="bts">${pedido ? '<button class="bt" id="in-s">Instalar</button>' : ''}<button class="bt vazado" id="in-n">Agora não</button></div></section>`); const s = $('#in-s'); if (s) s.onclick = async () => { pedido.prompt(); await pedido.userChoice; pedido = null; $('#instala').remove(); }; $('#in-n').onclick = () => { S().semConvite = 1; A.salva(); $('#instala').remove(); }; }
  function servico() { if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || dentro()) return; navigator.serviceWorker.register('sw.js').then((r) => { const nova = (w) => { if (!w || !navigator.serviceWorker.controller) return; const b = $('#nova'); b.hidden = false; b.onclick = () => { b.textContent = 'Atualizando'; w.postMessage('atualiza'); }; }; if (r.waiting) nova(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') nova(w); }); }); setInterval(() => r.update().catch(() => {}), 36e5); return navigator.serviceWorker.ready; }).then((r) => { if (r && r.active) r.active.postMessage('confere'); }).catch(() => {}); let feito = false; const tinha = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (feito || !tinha) return; feito = true; location.reload(); }); }

  W.vai = vai; W.redesenha = (m) => desenha(m !== false);
  /* ---------- comeca ---------- */
  async function liga() {
    A.carrega(); const s = S(); if (navigator.storage && navigator.storage.persist && s.aceite) navigator.storage.persist().catch(() => {});
    if (s.menor && !s.aceite) { app.hidden = false; telaMenor(); servico(); return; }
    if (!s.aceite) { await portao(); servico(); return; }
    const pouco = s.visto && Date.now() - s.visto < 90000, abre = s.cfg.abre; if (s.cfg.pin) trava(); app.hidden = false; W.__filme = !(pouco || abre === 'nada' || calmo.matches); desenha();
    if (W.__filme) await passaFilme(abre !== 'longa'); W.__pronto = true; servico(); setTimeout(convida, 600);
  }
  liga().catch((e) => { console.error(e); caixa.hidden = true; app.hidden = false; app.style.clipPath = ''; W.__filme = false; desenha(); });
})();
