/* TAURA: filme de abertura.
   Portao de idade (dois olhos no escuro) > filme de 6 s com som > mergulho por dentro da argola ate o app.
   Tudo e calculado a partir do tempo t, entao da pra pular pra qualquer quadro (Abertura.quadro). */
(() => {
  'use strict';
  const { clamp, mix, passo } = window.Touro;
  const sai = (t) => 1 - Math.pow(1 - clamp(t), 3), ent = (t) => Math.pow(clamp(t), 3);
  const mola = (t) => { t = clamp(t); return 1 - Math.exp(-6.2 * t) * Math.cos(9.5 * t); };
  const M3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

  /* ---------- som sintetizado: nenhum arquivo de audio ----------
     Alto-falante de celular nao toca grave. Por isso cada batida tem tambem uma camada de medio, que e a que se ouve no bolso. */
  const Som = (() => {
    let ac = null, saida = null, sala = null, ruido = null;
    function liga() {
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return false; }
      if (!saida) {
        saida = ac.createDynamicsCompressor(); saida.threshold.value = -14; saida.ratio.value = 8; saida.attack.value = .002; saida.release.value = .16; const g = ac.createGain(); g.gain.value = .80; saida.connect(g); g.connect(ac.destination);
        const sr = ac.sampleRate; ruido = ac.createBuffer(1, sr * 2, sr); const d = ruido.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .55 + w * .45; d[i] = b; }
        /* eco de galpao: ruido que morre em 1,9 s */
        const eco = ac.createBuffer(1, Math.round(sr * 1.9), sr), q = eco.getChannelData(0); let l = 0; for (let i = 0; i < q.length; i++) { const u = i / q.length, k = .12 + .6 * (1 - u); l += ((Math.random() * 2 - 1) - l) * k; q[i] = l * Math.pow(1 - u, 2.6); }
        sala = ac.createConvolver(); sala.buffer = eco; const h = ac.createGain(); h.gain.value = .5; sala.connect(h); h.connect(saida);
      }
      return true;
    }
    const pronto = () => window.__som !== false && ac && ac.state === 'running';
    const env = (g, t0, a, p, d) => { g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(p, t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + a + d); };
    const sai_ = (g, eco) => { g.connect(saida); if (eco) { const m = ac.createGain(); m.gain.value = eco; g.connect(m); m.connect(sala); } };
    function chia(t0, dur, tipo, f0, f1, q, p, atq = .02, eco = 0) { const s = ac.createBufferSource(); s.buffer = ruido; s.loop = true; const f = ac.createBiquadFilter(); f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur); const g = ac.createGain(); env(g, t0, atq, p, dur); s.connect(f); f.connect(g); sai_(g, eco); s.start(t0); s.stop(t0 + dur + atq + .1); }
    function tom(t0, dur, f0, f1, p, tipo = 'sine', atq = .004, eco = 0) { const o = ac.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); const g = ac.createGain(); env(g, t0, atq, p, dur); o.connect(g); sai_(g, eco); o.start(t0); o.stop(t0 + dur + atq + .1); }
    /* rosnado e metal grave: serras desafinadas passando por um filtro que abre e fecha */
    function serra(t0, dur, notas, p, atq, f0, f1, q = 1, trem = 0, eco = 0) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur + atq); env(g, t0, atq, p, dur); f.connect(g); sai_(g, eco); const fim = t0 + dur + atq + .1;
      notas.forEach((n, i) => [-1, 1].forEach((l) => { const o = ac.createOscillator(), k = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = n; o.detune.value = l * (5 + i * 2); k.gain.value = 1 / (1 + i * .45); o.connect(k); k.connect(f); o.start(t0); o.stop(fim); }));
      if (trem) { const o = ac.createOscillator(), k = ac.createGain(); o.type = 'triangle'; o.frequency.value = trem; k.gain.value = p * .55; o.connect(k); k.connect(g.gain); o.start(t0 + atq * .4); o.stop(t0 + atq + dur * .35); } }
    const estalo = (t0, n, dur, p) => { for (let i = 0; i < n; i++) { const t = t0 + Math.pow(Math.random(), .7) * dur; chia(t, .012 + Math.random() * .03, 'bandpass', 1500 + Math.random() * 3800, 1200, 2.5, p * (.4 + Math.random() * .6), .001, .15); } };
    const com = (f) => (...a) => { if (pronto()) try { f(ac.currentTime + .01, ...a); } catch (e) { /* sem som, segue o filme */ } };
    return { liga, pronto,
      ronco: com((t, d = 3) => { tom(t, d, 41, 34, .30, 'sine', .5); chia(t, d, 'lowpass', 130, 70, .6, .42, .6); serra(t + .06, 1.3, [58, 87], .27, .50, 780, 260, 2.2, 21, .6); chia(t + .10, .9, 'bandpass', 430, 820, 1.0, .36, .55, .5); }),
      brasa: com((t, d = 1) => { chia(t, .18, 'bandpass', 900, 5200, .5, .48, d * .78, .5); chia(t, .15, 'highpass', 2200, 6500, .5, .17, d * .82); tom(t, .15, 92, 340, .07, 'sawtooth', d * .85, .3); estalo(t + .08, 18, d * .9, .85); }),
      bufa: com((t) => { chia(t, .62, 'bandpass', 620, 210, .9, 1.25, .05, .45); chia(t + .03, .5, 'bandpass', 1500, 800, .7, .50, .04, .4); chia(t + .04, .5, 'highpass', 2600, 1500, .4, .16, .04); serra(t, .5, [74, 111], .20, .05, 900, 260, 1.4, 27, .3); }),
      argola: com((t, v = 1) => { [[417, .27, 2.7], [1091, .19, 2.1], [1739, .12, 1.5], [2533, .08, 1.0], [3411, .05, .6]].forEach(([f, p, d]) => tom(t, d, f, f * .996, p * v, 'sine', .004, .6)); chia(t, .06, 'highpass', 3000, 5000, .4, .5 * v, .002, .8); tom(t, .5, 68, 36, .70 * v); chia(t, .16, 'lowpass', 1300, 260, .7, .75 * v, .002, .5); }),
      marca: com((t) => { tom(t, .5, 86, 33, .80); chia(t, .22, 'lowpass', 1700, 240, .8, .85, .002, .7); serra(t, 3.1, [41.2, 82.4, 123.6, 164.8], .27, .03, 2000, 210, 1.1, 0, .7); chia(t + .02, .8, 'highpass', 4200, 2300, .4, .10, .02, .4); }),
      passa: com((t, d = .85) => { chia(t, .16, 'bandpass', 240, 2600, .8, .62, d * .82, .3); tom(t, .2, 60, 150, .12, 'sine', d * .8); }),
      toque: com((t) => { tom(t, .16, 1091, 1080, .05); tom(t, .22, 417, 414, .06); }),
    };
  })();
  const treme = (p) => { try { if (window.__vibra !== false && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sem motor */ } };

  /* ---------- marca: o U e o chifre, embaixo dele a argola ---------- */
  const LETRAS = [
    '<path d="M0 40h80v21H0zM29.5 67h21v73h-21z"/>',
    '<path d="M124.4 40h17.6L176 140h-22.200L133.200 75.500 112.600 140H90.400z"/><path d="M125.700 105h15v15h-15z" class="brasa"/>',
    '<path d="M246 142C213 142 188 118 188 84 188 60 201 44 201 22 201 12 198 3 191-8 206 3 212 14 212 27 212 49 209.500 62 209.500 84 209.500 106 225 121 246 121 267 121 282.500 106 282.500 84 282.500 62 280 49 280 27 280 14 286 3 301-8 294 3 291 12 291 22 291 44 304 60 304 84 304 118 279 142 246 142Z"/>',
    '<path d="M318 40h21v100h-21zM345 40h14.500a31 31 0 0 1 12.800 59.200L394 140h-23.500L345 92.500v-11h14a10.500 10.500 0 0 0 0-21H345z"/>',
    '<path d="M428.400 40H446L480 140h-22.200L437.200 75.500 416.600 140h-22.200z" transform="translate(6 0)"/><path d="M435.700 105h15v15h-15z" class="brasa"/>',
  ];
  const ARGOLA = '<path class="arg" d="M231.500 149a18.500 18.500 0 1 0 29 0" fill="none" stroke-width="8" stroke-linecap="round"/>';
  const marca = (cls = '') => `<svg class="marca ${cls}" viewBox="-6 -12 498 202" role="img" aria-label="TAURA">${LETRAS.map((l) => `<g class="lt">${l}</g>`).join('')}${ARGOLA}</svg>`;

  /* ---------- roteiro ---------- */
  const POSE = { olho: [0, -.30, 9.2], alvo: [0, -.22, 0] };
  const DUR = 6.15, CURTA = 2.05, RECUO = 1.44; /* em tela larga a camera recua pra sobrar lugar pro nome embaixo da argola */
  let T = null, raiz = null, letras = [], argS = null, slog = null, visto = new Set();
  const uma = (k, f) => { if (!visto.has(k)) { visto.add(k); f(); } };

  function letreiro(t0, t) {
    letras.forEach((g, i) => { const u = clamp((t - t0 - i * .055) / .34), q = clamp((t - t0 - i * .055) / 1.25), s = mix(1.55, 1, sai(u));
      g.style.opacity = u > 0 ? clamp(u * 3) : 0; g.style.transform = `scale(${s})`; const c = [[255, 246, 214], [255, 158, 36], [244, 232, 214]], k = q < .35 ? M3(c[0], c[1], q / .35) : M3(c[1], c[2], clamp((q - .35) / .65)); g.style.fill = `rgb(${k.map(Math.round)})`; });
    const a = clamp((t - t0 - .42) / .45); if (argS) { argS.style.strokeDasharray = '110'; argS.style.strokeDashoffset = String(110 * (1 - sai(a))); argS.style.opacity = a > 0 ? 1 : 0; }
    if (slog) { const b = clamp((t - t0 - .72) / .5); slog.style.opacity = b; slog.style.transform = `translateY(${mix(10, 0, sai(b))}px)`; }
  }
  function luzes(k, a, b, r) { T.e.luz = [k, a, b, r]; }
  /* pose viva: respira e balanca sem depender do acaso */
  function base(t) { T.e.folego = Math.sin(t * 1.5) * .5 + .5; T.e.orelha = [0, 0]; T.e.mira = [0, 0]; T.c.treme = 0; T.c.recuo = 1; T.e.quente = 0; T.e.ondaF = 0; T.e.bal = [Math.sin(t * 3.1) * .05, 0]; }

  function longo(t) {
    base(t); const e = T.e, c = T.c; e.revela = 1; e.frac = 1; e.brilhoArgola = 0; e.fecha = 0; c.fov = .5;
    if (t < 1.25) {                                            /* olho abrindo */
      const u = t / 1.25; e.cab = [.06, .10, 0]; c.olho = [mix(-1.35, -1.05, sai(u)), mix(.02, .10, u), mix(3.25, 2.95, u)]; c.alvo = [-.36, .12, .52];
      const abre = passo(.28, .50, t) * (1 - .92 * passo(.66, .72, t) * (1 - passo(.72, .82, t))); e.olho = abre; luzes(.05 + .10 * u, .10 + .50 * passo(.4, 1.2, t), .06 + .12 * u, 0); e.calor = 0; e.corOlho = [1.5, .55, .08];
      uma('ronco', () => Som.ronco(4.6));
    } else if (t < 2.4) {                                      /* chifre esquentando */
      const u = (t - 1.25) / 1.15; e.cab = [.02, -.16, 0]; e.olho = 1; c.olho = [mix(2.7, 2.2, u), mix(.3, .9, u), mix(3.9, 4.3, u)]; c.alvo = [mix(.70, 1.02, sai(u)), mix(1.02, 2.06, sai(u)), 0]; e.calor = mix(.02, 1.05, passo(0, .92, u)); luzes(.12, .75, .55, 0);
      uma('brasa', () => Som.brasa(1.05));
    } else if (t < 3.35) {                                     /* cabeca baixa, bufada */
      const u = (t - 2.4) / .95; const im = passo(.22, .34, u) * (1 - passo(.42, .9, u)); e.cab = [mix(.42, .34, u) + im * .10, Math.sin(t * 2) * .02, 0]; e.olho = 1; e.calor = 1; c.olho = [0, mix(-.70, -.55, u), mix(7.3, 6.5, u)]; c.alvo = [0, .12, 0]; luzes(.30, 1.15, .85, 0);
      e.orelha = [im * .20, -im * .16]; c.treme = im * .035; if (u > .24) uma('bufa', () => { Som.bufa(); treme(45); T.vapor(1.35); });
    } else if (t < 4.05) {                                     /* a argola fecha */
      const u = (t - 3.35) / .70, f = clamp(u / .55); e.cab = [.16, 0, 0]; e.olho = 1; e.calor = .9; e.fecha = ent(f); e.brilhoArgola = f; c.olho = [mix(.55, .25, u), -1.15, mix(4.1, 4.5, u)]; c.alvo = [0, -1.18, 1.0]; luzes(.34, .9, .7, .5 + .9 * f);
      if (u > .55) { const v = (u - .55) / .45; e.quente = 1 - v * .7; c.treme = (1 - v) * .07; e.bal = [Math.sin(v * 14) * .20 * (1 - v), 0]; uma('clang', () => { Som.argola(1); treme([70, 40, 130]); T.faiscas(110, 1.25); if (raiz) raiz.classList.add('clarao'); }); }
    } else {                                                   /* heroi */
      const u = (t - 4.05) / 1.6; c.recuo = RECUO; e.fecha = 1; e.brilhoArgola = 1; e.olho = 1; e.cab = [mix(.30, .0, mola(u)), 0, 0]; e.calor = mix(.95, 0, passo(.25, 1.25, u)); const v = t - 4.05; e.onda = v * 2.5; e.ondaF = Math.max(0, 1 - v * .75); e.quente = Math.max(0, .35 - v); e.bal = [Math.sin(v * 5) * .16 * Math.exp(-v * 1.7), 0];
      c.olho = M3([0, -.45, 6.9], POSE.olho, sai(u)); c.alvo = M3([0, -.35, 0], POSE.alvo, sai(u)); luzes(mix(.40, .60, u), 1.05, .85, 1); c.treme = Math.max(0, .02 - v * .05);
    }
    letreiro(4.42, t); if (t > 4.42) uma('marca', () => { Som.marca(); treme(35); });
  }
  function curto(t) {
    base(t); const e = T.e, c = T.c; c.recuo = RECUO; e.revela = 1; e.frac = 1; e.olho = passo(0, .25, t); const f = clamp((t - .12) / .34); e.fecha = ent(f); e.brilhoArgola = f; const v = Math.max(0, t - .46), u = clamp(t / 1.35);
    e.cab = [mix(.32, 0, mola(clamp((t - .1) / 1.2))), 0, 0]; e.calor = mix(.8, 0, passo(.4, 1.6, t)); e.onda = v * 2.6; e.ondaF = f < 1 ? 0 : Math.max(0, 1 - v * .8); e.quente = f < 1 ? 0 : Math.max(0, 1 - v * 2.2); e.bal = [Math.sin(v * 6) * .16 * Math.exp(-v * 2), 0];
    c.olho = M3([0, -.45, 7.2], POSE.olho, sai(u)); c.alvo = M3([0, -.35, 0], POSE.alvo, sai(u)); luzes(mix(.2, .6, u), mix(.4, 1.05, u), mix(.3, .85, u), f); c.treme = f >= 1 ? Math.max(0, .05 - v * .2) : 0;
    if (f >= 1) uma('clang', () => { Som.argola(.8); treme([50, 30, 80]); T.faiscas(80, 1.1); });
    letreiro(.52, t);
  }
  /* mergulho: a camera atravessa a argola e o app aparece dentro dela */
  function mergulho(u, app) {
    const k = ent(u) * .55 + passo(0, 1, u) * .45, e = T.e, c = T.c; e.cab = [0, 0, 0]; e.bal = [0, 0]; e.quente = 0; c.treme = 0; c.recuo = mix(RECUO, 1, k); e.brilhoArgola = 1; e.fecha = 1;
    c.olho = M3(POSE.olho, [0, -1.30, 1.62], k); c.alvo = M3(POSE.alvo, [0, -1.30, 0], passo(0, .8, k)); luzes(.6, 1.05, .85, 1);
    if (raiz) { const m = raiz.querySelector('.ab-letras'); m.style.opacity = 1 - clamp(u * 3); m.style.transform = `translateY(${u * 60}px)`; }
    T.quadro(0); const a = T.argolaNaTela();
    if (app && a) { const r = u >= 1 ? 4000 : Math.max(0, a.r * .885), q = app.getBoundingClientRect(), cp = `circle(${r.toFixed(1)}px at ${(a.x - q.left).toFixed(1)}px ${(a.y - q.top).toFixed(1)}px)`; app.style.clipPath = cp; app.style.webkitClipPath = cp; }
  }

  /* ---------- quem monta e toca ---------- */
  async function monta(alvo) {
    raiz = alvo; raiz.innerHTML = `<canvas class="ab-palco" aria-hidden="true"></canvas><div class="ab-letras">${marca('grande')}<p class="ab-slogan">Força sob controle.</p></div><button class="ab-pula" type="button" hidden>Pular</button>`;
    letras = [...raiz.querySelectorAll('.lt')]; argS = raiz.querySelector('.arg'); slog = raiz.querySelector('.ab-slogan'); letras.forEach((g) => { g.style.opacity = 0; }); argS.style.opacity = 0; slog.style.opacity = 0;
    const cv = raiz.querySelector('canvas'), t = await window.Touro.cria(cv, { dprMax: 2 }); if (!cv.isConnected) { t.morre(); throw new Error('abertura ja saiu da tela'); }
    T = t; T.aoAndar(() => {}); return T;
  }
  /* encaixa o nome logo abaixo da argola, em qualquer formato de tela */
  function encaixa() { const cx = raiz.querySelector('.ab-letras'); base(0); T.c.recuo = RECUO; T.e.cab = [0, 0, 0]; T.e.fecha = 1; T.c.olho = POSE.olho.slice(); T.c.alvo = POSE.alvo.slice(); T.quadro(0); const a = T.argolaNaTela(), H = raiz.clientHeight, h = cx.offsetHeight || 160; if (a) { cx.style.top = Math.max(H * .5, Math.min(a.y + a.r + Math.max(10, H * .022), H - h - Math.max(20, H * .035))) + 'px'; cx.style.bottom = 'auto'; } }
  function desmonta() { if (T) { T.morre(); T = null; } if (raiz) { raiz.innerHTML = ''; raiz.className = ''; raiz.hidden = true; } letras = []; visto = new Set(); }

  /* olhos no escuro, enquanto a pessoa decide */
  function espreita() {
    let pisca = 2.2; visto = new Set(); T.aoAndar((dt, t) => { base(t); const e = T.e, c = T.c; e.revela = 1; e.fecha = 0; e.brilhoArgola = 0; e.calor = 0; e.cab = [.16 + Math.sin(t * .5) * .02, Math.sin(t * .37) * .05, 0]; const p = t > pisca ? clamp((t - pisca) / .22) : 0; if (t > pisca + .22) pisca = t + 2 + Math.random() * 4; e.olho = passo(.3, 1.6, t) * (1 - Math.sin(Math.PI * p) * .97);
      luzes(.0, .10 + .05 * Math.sin(t * .8), .055, 0); c.fov = .5; c.olho = [0, -.10, 8.4]; c.alvo = [0, -.42, 0]; }); T.zera(); T.liga();
  }
  function toca({ curta = false, app = null } = {}) {
    return new Promise((fim) => {
      visto = new Set(); const dur = curta ? CURTA : DUR, cena = curta ? curto : longo, pula = raiz.querySelector('.ab-pula'); let pulou = false, t0 = 0, mer = -1, r = 0, acabou = false;
      raiz.classList.add('filme'); T.desliga(); T.aoAndar(() => {}); encaixa(); T.zera(); pula.hidden = false; /* solta a pose do portao, senao ela manda na camera do filme */
      const corta = () => { if (mer < 0) pulou = true; }; pula.onclick = corta; raiz.onpointerdown = (ev) => { if (ev.target === raiz.querySelector('canvas') && curta) corta(); };
      const fecha = () => { if (acabou) return; acabou = true; cancelAnimationFrame(r); clearTimeout(guarda); if (app) { app.style.clipPath = ''; app.style.webkitClipPath = ''; } desmonta(); fim(); };
      const guarda = setTimeout(fecha, (dur + 4) * 1000);          /* nunca prende a pessoa na abertura */
      let ant = 0;
      const anda = (ts) => {
        if (acabou) return; r = requestAnimationFrame(anda); if (!t0) { t0 = ts; ant = ts; } const t = (ts - t0) / 1000, dt = Math.min(.05, (ts - ant) / 1000); ant = ts;
        try {
          if (mer < 0) { cena(Math.min(t, dur)); T.quadro(dt); if (t >= dur || pulou) { mer = t; pula.hidden = true; Som.passa(.85); if (app) app.hidden = false; } }
          else { const u = clamp((t - mer) / .85); mergulho(u, app); if (u >= 1) fecha(); }
        } catch (erro) { console.error(erro); fecha(); }
      };
      r = requestAnimationFrame(anda);
    });
  }
  window.Abertura = { monta, desmonta, espreita, toca, encaixa, marca, Som, treme, DUR, get touro() { return T; }, quadro(t, curta) { T.aoAndar(() => {}); (curta ? curto : longo)(t); T.quadro(0); }, mergulho, POSE };
})();
