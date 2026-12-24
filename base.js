/* TAURA: estado, contas e pecas de interface.
   Tudo fica em localStorage, chave taura.v1. Nada sai do aparelho. */
window.TAURA_VERSAO = '2026.12.23.3';
(() => {
  'use strict';
  const W = window, CHAVE = 'taura.v1', DIA = 864e5;
  const EX = W.TAURA_EXAMES, EXI = Object.fromEntries(EX.map((e) => [e.id, e])), CAT = W.TAURA_CATALOGO, CATI = Object.fromEntries(CAT.map((c) => [c.id, c])), MIXI = Object.fromEntries(W.TAURA_MIX.map((m) => [m.id, m]));

  /* ---------- utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const semAcento = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const num = (s) => { if (typeof s === 'number') return s; let t = String(s ?? '').trim().replace(/\s/g, ''); if (!t) return NaN; if (/,/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); return /^[<>]?-?\d+(\.\d+)?$/.test(t) ? parseFloat(t.replace(/[<>]/, '')) : NaN; };
  const br = (v, d) => (v === null || v === undefined || Number.isNaN(v)) ? '' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: d ?? 2 });

  /* ---------- datas (sempre no fuso da pessoa) ---------- */
  const z = (n) => String(n).padStart(2, '0');
  const iso = (d = new Date()) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  const deIso = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const diasDesde = (x) => { const d = typeof x === 'string' ? deIso(x) : new Date(x); const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), h = new Date(); return Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - a) / DIA); };
  const curta = (x) => { const d = typeof x === 'string' ? deIso(x) : new Date(x); return `${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const dm = (x) => curta(x).slice(0, 5);
  const hora = (ts) => { const d = new Date(ts); return `${z(d.getHours())}:${z(d.getMinutes())}`; };
  const relativo = (x) => { const n = diasDesde(x); if (n < 0) return `em ${curta(x)}`; if (n === 0) return 'hoje'; if (n === 1) return 'ontem'; if (n < 45) return `há ${n} dias`; if (n < 330) { const m = Math.round(n / 30); return `há ${m} ${m === 1 ? 'mês' : 'meses'}`; } const a = Math.round(n / 365 * 10) / 10; return a < 1.5 ? 'há 1 ano' : `há ${br(a, 0)} anos`; };

  /* ---------- estado ---------- */
  const vazio = () => ({ v: 1, criado: Date.now(), aceite: 0, menor: false, perfil: { nome: '', nasc: null, sexo: 'h', sit: '' }, usos: {}, exames: [], pa: [], diario: {}, locais: [], marcos: {}, emerg: { alergia: '', remedios: '', doencas: '', contato: '', fone: '' }, mitos: {}, cfg: { abre: 'curta', som: true, vibra: true, vivo: true, pin: null, forgex: null, prazo: null } });
  let S = vazio(), modo = 'local', morto = false;
  const junta = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) junta(a[k], b[k]); else if (b[k] !== undefined) a[k] = b[k]; return a; };
  function carrega() { try { const t = localStorage.getItem(CHAVE); if (t) S = junta(vazio(), JSON.parse(t)); localStorage.setItem(CHAVE + '.teste', '1'); localStorage.removeItem(CHAVE + '.teste'); } catch (e) { modo = 'memoria'; } W.__vibra = S.cfg.vibra; W.__som = S.cfg.som; return S; }
  function salva() { if (morto) return; try { localStorage.setItem(CHAVE, JSON.stringify(S)); modo = 'local'; } catch (e) { modo = 'memoria'; } W.__vibra = S.cfg.vibra; W.__som = S.cfg.som; }
  function troca(novo) { S = junta(vazio(), novo); salva(); return S; }
  /* apaga tudo e trava a gravacao: sem isso, o evento de sair da pagina gravaria os dados de volta */
  function zera() { morto = true; S = vazio(); try { for (const k of Object.keys(localStorage)) if (k.startsWith('taura.')) localStorage.removeItem(k); for (const k of Object.keys(sessionStorage)) if (k.startsWith('taura.')) sessionStorage.removeItem(k); } catch (e) { /* nada guardado */ } }

  /* ---------- quem e a pessoa ---------- */
  const idade = () => (S.perfil.nasc ? new Date().getFullYear() - S.perfil.nasc : null);
  const emUso = () => Object.keys(S.usos).filter((k) => S.usos[k].st === 'uso' && (CATI[k] || MIXI[k]));
  const jaUsou = () => Object.keys(S.usos).filter((k) => S.usos[k].st === 'ja' && CATI[k]);
  const usaAas = () => emUso().some((k) => CATI[k] && CATI[k].t.includes('aas'));
  const prazo = () => S.cfg.prazo || ({ receita: 180, conta: 90, parei: 90, curioso: 365 }[S.perfil.sit] || 180);

  /* ---------- leitura de um exame ---------- */
  const lado = (x) => (x && typeof x === 'object' ? x[S.perfil.sexo] : x);
  function faixa(e) { const lo = lado(e.lo), hi = lado(e.hi); return { lo: lo ?? null, hi: hi ?? null }; }
  function faixaTxt(e) { const { lo, hi } = faixa(e); if (lo !== null && hi !== null) return `${br(lo, e.d)} a ${br(hi, e.d)}`; if (hi !== null) return `até ${br(hi, e.d)}`; if (lo !== null) return `a partir de ${br(lo, e.d)}`; return ''; }
  /* st: ok | aten | alto | crit | sem */
  function avalia(e, v) {
    const { lo, hi } = faixa(e), f = e.f || {}, c = e.c || {}, clo = lado(c.lo), chi = lado(c.hi), flo = lado(f.lo), fhi = lado(f.hi);
    if (lo === null && hi === null) return { st: 'sem', d: 0, t: 'Compare com o laudo' };
    if (chi !== undefined && chi !== null && (e.id === 'ht' ? v > chi : v >= chi)) return { st: 'crit', d: 1, t: 'Urgente' };
    if (clo !== undefined && clo !== null && v <= clo) return { st: 'crit', d: -1, t: 'Urgente' };
    if (fhi !== undefined && fhi !== null && v >= fhi) return { st: 'alto', d: 1, t: 'Bem acima' };
    if (flo !== undefined && flo !== null && v <= flo) return { st: 'alto', d: -1, t: 'Bem abaixo' };
    if (hi !== null && v > hi) return { st: 'aten', d: 1, t: 'Acima' };
    if (lo !== null && v < lo) return { st: 'aten', d: -1, t: 'Abaixo' };
    return { st: 'ok', d: 0, t: 'Na faixa' };
  }
  const exOrd = () => [...S.exames].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  const serie = (id) => { const e = EXI[id]; return exOrd().filter((x) => x.v[id] !== undefined).map((x) => ({ x: x.data, y: x.v[id], ex: x.id, a: avalia(e, x.v[id]) })).reverse(); };
  const ultimo = (id) => { const s = serie(id); return s.length ? s[s.length - 1] : null; };

  /* ---------- pressao ----------
     Diretriz Brasileira de Hipertensao 2025: normal <120 e <80; pre 120-139 e/ou 80-89; estagio 1 140-159/90-99; 2 160-179/100-109; 3 >=180/>=110. Media em casa: alta a partir de 130/80. */
  function classePA(s, d) {
    if (s >= 180 || d >= 110) return { k: 3, st: 'crit', t: 'Muito alta (estágio 3)' };
    if (s >= 160 || d >= 100) return { k: 2, st: 'alto', t: 'Alta (estágio 2)' };
    if (s >= 140 || d >= 90) return { k: 1, st: 'alto', t: 'Alta (estágio 1)' };
    if (s < 90 || d < 50) return { k: -1, st: 'aten', t: 'Baixa' };
    if (s >= 120 || d >= 80) return { k: 0.5, st: 'aten', t: 'Pré-hipertensão' };
    return { k: 0, st: 'ok', t: 'Normal' };
  }
  const paOrd = () => S.pa.map((p, i) => [p, i]).sort((a, b) => b[0].ts - a[0].ts || b[1] - a[1]).map((q) => q[0]); /* no mesmo minuto, vale a digitada por ultimo */
  function mediaPA(dias = 14) { const l = S.pa.filter((p) => diasDesde(p.ts) <= dias); if (!l.length) return null; const m = (k) => Math.round(l.reduce((a, p) => a + p[k], 0) / l.length); return { s: m('s'), d: m('d'), n: l.length, dias: new Set(l.map((p) => iso(new Date(p.ts)))).size }; }
  /* media feita em casa tem corte mais baixo, 130 por 80, e so vale com tres dias de medida */
  const classeCasa = (m) => { const c = classePA(m.s, m.d); if (m.dias < 3 || c.k >= 2 || c.k === -1) return { ...c, casa: false }; return m.s >= 130 || m.d >= 80 ? { k: 1, st: 'alto', t: 'Alta', casa: true } : { k: 0, st: 'ok', t: 'Normal', casa: true }; };
  const treinaPA = () => { const p = paOrd()[0]; if (!p || diasDesde(p.ts) > 1) return null; return p.s > 160 || p.d > 105 ? 'nao' : p.s >= 140 || p.d >= 90 ? 'leve' : 'ok'; };

  /* ---------- rim: CKD-EPI 2021 (creatinina) e 2012 (cistatina C) ---------- */
  const tfgCrea = (cr, id, sx) => { const f = sx === 'm', k = f ? .7 : .9, a = f ? -.241 : -.302; return 142 * Math.pow(Math.min(cr / k, 1), a) * Math.pow(Math.max(cr / k, 1), -1.2) * Math.pow(.9938, id) * (f ? 1.012 : 1); };
  const tfgCis = (c, id, sx) => 133 * Math.pow(Math.min(c / .8, 1), -.499) * Math.pow(Math.max(c / .8, 1), -1.328) * Math.pow(.996, id) * (sx === 'm' ? .932 : 1);
  const fxTFG = (v) => (v >= 90 ? ['ok', 'Filtração normal'] : v >= 60 ? ['aten', 'Levemente reduzida'] : v >= 30 ? ['alto', 'Reduzida'] : ['crit', 'Muito reduzida']);

  /* ---------- o que fazer com um resultado: o texto muda se o valor esta alto ou baixo ---------- */
  function conselho(e, a) {
    const c = W.TAURA_CONSELHOS[e.id]; if (!c || !a || !a.d) return ''; const m = S.perfil.sexo === 'm', alto = a.d > 0;
    const t = (a.st === 'crit' && (alto ? c.urgAlto : c.urgBaixo)) || (alto ? (m && c.altoM) || c.alto : (m && c.baixoM) || c.baixo) || '';
    return t.replace(/\{lim\}/g, String(lado(EXI.ht.c.hi)));
  }

  /* ---------- figado ou treino ---------- */
  function figadoOuTreino(v) {
    const g = (k) => (v[k] === undefined || v[k] === null || Number.isNaN(v[k]) ? null : avalia(EXI[k], v[k])), alt = (k) => { const a = g(k); return !!a && a.d > 0; }, tem = (k) => g(k) !== null, muito = v.tgo >= 120 || v.tgp >= 120;
    if (tem('ck') && v.ck >= 5000) return { st: 'crit', t: 'Músculo pode estar se desmanchando', x: 'CK acima de 5.000 pode ser rabdomiólise, e isso entope o rim. Pronto-socorro hoje, mesmo com urina clara. Não treine e não tome anti-inflamatório.' };
    if (!tem('tgo') && !tem('tgp')) return null;
    if (v.bt >= 3 || (v.bt >= 2 && muito) || (g('tgp') && g('tgp').st === 'crit') || (g('tgo') && g('tgo').st === 'crit' && !alt('ck'))) return { st: 'crit', t: 'Aponta pro fígado, e não espera', x: 'Bilirrubina alta ou transaminase dez vezes acima do limite pede atendimento hoje. Pare agora todo anabolizante em comprimido e leve os frascos.' };
    const enz = alt('tgo') || alt('tgp'), figado = alt('ggt') || alt('fa'), musculo = alt('ck'), bi = alt('bt');
    if (!enz && !figado && !bi) return { st: 'ok', t: 'TGO e TGP na faixa', x: 'Nada aponta pra fígado ou músculo neste exame.' };
    if (bi && !enz && !figado) return { st: 'aten', t: 'Só a bilirrubina subiu', x: 'Costuma ser síndrome de Gilbert ou jejum longo. Repita com as frações e mostre ao médico. Se usa anabolizante em comprimido, não demore. Olho amarelo: pronto-socorro.' };
    if (bi) return { st: 'alto', t: 'Aponta pro fígado', x: 'Bilirrubina subindo junto com enzima do fígado pede médico em até dois dias. Pare todo anabolizante em comprimido e não beba. Olho amarelo ou urina escura: pronto-socorro.' };
    if (figado && musculo) return { st: 'alto', t: 'Pode ser os dois', x: 'CK alta mostra músculo. GGT ou fosfatase alta mostra fígado. Pare todo anabolizante em comprimido e leve ao médico sem repetir por conta.' };
    if (figado) return { st: 'alto', t: 'Aponta pro fígado', x: 'GGT e fosfatase não vêm do músculo. Pare todo anabolizante em comprimido, evite álcool e marque médico nesta semana.' };
    if (musculo && tem('ggt')) return { st: 'aten', t: 'Parece músculo', x: `CK alta com GGT normal é o padrão de treino pesado. Repita depois de uma semana sem treinar forte e sem álcool.${tem('bt') ? '' : ' Peça bilirrubina junto, pra fechar a conta.'} Se usa anabolizante em comprimido, mostre ao médico do mesmo jeito.` };
    const falta = [!tem('ggt') && 'GGT', !tem('ck') && 'CK'].filter(Boolean);
    if (falta.length) return muito ? { st: 'alto', t: 'Alto demais pra esperar o próximo exame', x: `Três vezes o limite ou mais. Pare todo anabolizante em comprimido e marque médico nesta semana. Falta ${falta.join(' e ')} e bilirrubina pra saber de onde vem.` } : { st: 'aten', t: 'Ainda não dá pra separar', x: `Falta ${falta.join(' e ')} pra saber de onde vem. Peça no próximo exame, junto com bilirrubina.` };
    return { st: 'alto', t: 'Não parece músculo', x: 'CK normal tira o músculo da conta, e GGT normal não livra o fígado. Pare todo anabolizante em comprimido, peça bilirrubina e marque médico nesta semana.' };
  }

  /* ---------- cruzamento ---------- */
  function cruza(ids) {
    const it = ids.map((i) => CATI[i] || MIXI[i]).filter(Boolean), out = [];
    for (const r of W.TAURA_REGRAS) { const par = []; for (let i = 0; i < it.length; i++) for (let j = 0; j < it.length; j++) { if (i === j || (r.a === r.b && j <= i)) continue; if (it[i].t.includes(r.a) && it[j].t.includes(r.b)) { if (r.a !== r.b && it[i].t.includes(r.b) && it[j].t.includes(r.a) && j < i) continue; par.push([it[i], it[j]]); } }
      if (par.length) { const a = [...new Set(par.map((p) => p[0].n))], b = [...new Set(par.map((p) => p[1].n))]; out.push({ ...r, quem: r.a === r.b ? [[...new Set(par.flat().map((q) => q.n))]] : [a, b] }); } }
    const solo = it.filter((x) => W.TAURA_SOLO[x.id]).map((x) => ({ n: 3, solo: true, t: x.n + ' já é perigo sozinha', x: W.TAURA_SOLO[x.id], quem: [[x.n]] })).map((o) => ({ ...o, t: o.t.replace(/^(DNP|EPO|Synthol, óleo mineral e ADE|PMMA e silicone industrial) já é perigo sozinha/, (m, n) => (n === 'DNP' ? 'DNP já é perigo sozinho' : n === 'EPO' ? m : n + ' já são perigo sozinhos')) }));
    return [...solo, ...out].sort((a, b) => b.n - a.n);
  }

  /* ---------- check-up: o que fecha a argola ---------- */
  function checkup() {
    const p = prazo(), it = [];
    const poe = (id, n, x, lim, ir, nunca) => { const d = x ? diasDesde(x) : null; it.push({ id, n, ir, st: d === null ? 'falta' : d > lim ? 'venceu' : 'ok', q: d === null ? nunca : d > lim ? `Venceu. Último ${relativo(x)}` : `${relativo(x)[0].toUpperCase() + relativo(x).slice(1)}` }); };
    const u = (ids) => { const l = ids.map(ultimo); return l.every(Boolean) ? l.map((a) => a.x).sort()[0] : null; };
    poe('pa', 'Pressão da semana', paOrd()[0] && paOrd()[0].ts, 7, 'pa-nova', 'Nenhuma medida ainda');
    poe('ht', 'Hemograma', u(['ht']), p, 'exame-novo', 'Falta o hematócrito');
    poe('lip', 'Colesterol', u(['hdl', 'ldl']), p, 'exame-novo', 'Falta HDL e LDL');
    poe('fr', 'Fígado e rim', u([ultimo('tgp') ? 'tgp' : 'tgo', 'crea']), p, 'exame-novo', 'Falta TGP e creatinina');
    const cor = [S.marcos.eco, S.marcos.eletro].filter(Boolean).sort().pop(); poe('cor', 'Coração', cor, 365, 'marcos', 'Eletro ou ecocardiograma no ano');
    const dias = Object.keys(S.diario).sort(); poe('dia', 'Como você está', dias[dias.length - 1], 3, 'diario-novo', 'Nenhum registro ainda');
    return it;
  }

  /* ---------- alertas ---------- */
  function alertas() {
    const out = [], ord = { crit: 0, alto: 1, aten: 2 };
    for (const e of EX) { if (e.so && e.so !== S.perfil.sexo) continue; const u = ultimo(e.id); if (!u || diasDesde(u.x) > 200) continue; if (u.a.st === 'crit' || u.a.st === 'alto') { if (e.id === 'tt' && u.a.d > 0 && usaAas() && S.perfil.sexo !== 'm') continue; /* em homem usando, alta e o esperado; em mulher, nunca */ if ((e.id === 'lh' || e.id === 'fsh') && usaAas()) continue; out.push({ st: u.a.st, t: `${e.n} ${u.a.d > 0 ? 'alto' : 'baixo'}: ${br(u.y, e.d)} ${e.un}`.replace(/^(Hemoglobina glicada|Hemoglobina|Glicose em jejum|Ferritina|Fosfatase alcalina|Bilirrubina total|Creatinina|Cistatina C|Ureia|Prolactina|Testosterona total|Apo B|CK \(CPK\)|TGO \(AST\)|TGP \(ALT\)|GGT|PCR|SHBG) (alto|baixo)/, (m, a, b) => `${a} ${b === 'alto' ? 'alta' : 'baixa'}`).replace(/^(Plaquetas|Triglicérides|Espermatozoides) (alto|baixo)/, (m, a, b) => `${a} ${a === 'Plaquetas' ? b.replace(/o$/, 'as') : b + 's'}`), x: conselho(e, u.a) || 'Leve ao médico.', ir: 'm-' + e.id }); } }
    const p = paOrd()[0]; if (p && diasDesde(p.ts) <= 7) { const c = classePA(p.s, p.d); if (c.k >= 1) out.push({ st: c.st, t: `Pressão ${p.s} por ${p.d}`, x: c.k === 3 ? 'Descanse sentado cinco minutos e meça de novo. Se continuar assim, procure atendimento hoje. Com dor no peito, falta de ar, visão turva ou fala enrolada, ligue 192.' : c.k === 2 ? 'Procure atendimento nesta semana e não treine pesado até baixar.' : 'Meça de novo em outros dias. Se a média ficar em 13 por 8 ou mais, marque médico.', ir: 'pressao' }); }
    const hj = Object.keys(S.diario).sort().pop(); if (hj && diasDesde(hj) <= 2) { const d = S.diario[hj], s = d.sint || []; if (s.includes('peito') || s.includes('ar')) out.push({ st: 'crit', t: 'Você marcou dor no peito ou falta de ar', x: 'Se está sentindo agora, ligue 192. Se passou, procure atendimento hoje.', ir: 'sos-peito' }); if (s.includes('amarelo') || s.includes('urina')) out.push({ st: 'crit', t: 'Olho amarelo ou urina escura', x: 'Pare agora todo anabolizante em comprimido e procure pronto-socorro hoje.', ir: 'sos-figado' }); if (s.includes('voz')) out.push({ st: 'alto', t: 'Voz mudando', x: 'Pode não voltar. Pare e procure médico.', ir: 'g-mulheres' }); }
    const x = cruza(emUso()).filter((r) => r.n === 3); if (x.length) out.push({ st: 'alto', t: x.length === 1 ? x[0].t : `${x.length} misturas perigosas no que você usa`, x: x.length === 1 ? x[0].f || x[0].x : x.slice(0, 3).map((r) => r.t).join('. ') + '.', ir: 'cruzar' });
    return out.sort((a, b) => ord[a.st] - ord[b.st]);
  }
  /* tristeza que dura */
  function humorBaixo() { const l = Object.keys(S.diario).filter((k) => diasDesde(k) <= 14).sort().slice(-7).map((k) => S.diario[k].humor).filter(Boolean); return l.length >= 4 && l.filter((h) => h <= 2).length >= 4; }

  /* ---------- leitor de laudo colado ---------- */
  function leLaudo(txt) {
    const linhas = String(txt).split(/\r?\n/).map((l) => l.replace(/\u00a0/g, ' ').trim()).filter(Boolean), v = {}, onde = {};
    const N = /(?:^|[^\w.,/])([<>]?\s?\d{1,3}(?:\.\d{3})+(?:,\d+)?|[<>]?\s?\d+(?:[.,]\d+)?)(?![\w]*[/]\d)/g;
    for (let i = 0; i < linhas.length; i++) { const l = linhas[i];
      for (const e of EX) { if (v[e.id] !== undefined || (e.so && e.so !== S.perfil.sexo)) continue; for (const r of e.rx || []) { const m = new RegExp(r, 'i').exec(l); if (!m || (e.id === 'tt' && /livre|biodispon/i.test(l)) || (e.id === 'crea' && /urin|depura|clearance/i.test(l)) || (e.id === 'psa' && /livre|rela/i.test(l)) || (e.id === 'ct' && /hdl|ldl|n[aã]o/i.test(l)) || ((e.id === 'hdl' || e.id === 'ldl') && /n[aã]o[ -]?hdl|vldl/i.test(l)) || (e.id === 'hb' && /corpuscular|glic/i.test(l)) || (e.id === 'plaq' && /volume/i.test(l))) continue;
        for (const alvo of [l.slice(m.index + m[0].length), linhas[i + 1] || '', linhas[i + 2] || '']) { if (alvo !== l.slice(m.index + m[0].length) && EX.some((o) => o !== e && (o.rx || []).some((q) => new RegExp(q, 'i').test(alvo)))) break; const limpo = alvo.replace(/refer[eê]ncia.*$/i, '').replace(/\d+[.,]?\d*\s*(?:a|-|–|até)\s*\d+[.,]?\d*/gi, ' '); N.lastIndex = 0; let q, ok = false; while ((q = N.exec(limpo))) { let n = num(q[1].replace(/\s/g, '')); if (Number.isNaN(n)) continue; if (e.id === 'plaq' && n > 5000) n /= 1000; if (n < e.lim[0] || n > e.lim[1]) continue; v[e.id] = n; onde[e.id] = l; ok = true; break; } if (ok) break; }
        if (v[e.id] !== undefined) break; } } }
    const dt = /(?:coleta|coletado|data)[^\d]{0,24}(\d{2})[/.](\d{2})[/.](\d{4})/i.exec(txt); let data = null; if (dt) { const d = `${dt[3]}-${dt[2]}-${dt[1]}`; if (diasDesde(d) >= 0 && +dt[2] <= 12 && +dt[1] <= 31) data = d; }
    return { v, onde, data };
  }

  /* ---------- icones: traco grosso, como ferro de marcar ---------- */
  const IC = {
    inicio: '<path d="M4 4c0 5 2.500 6.500 5 7.500M20 4c0 5-2.500 6.500-5 7.500"/><path d="M8 11h8l-1 7c-.3 1.800-1.400 3-3 3s-2.700-1.200-3-3z"/>',
    catalogo: '<path d="M8.500 3h7v4.200l4 1.600V21h-15V8.800l4-1.600z"/><path d="M12 5.200h.01M8.500 14.500h7M8.500 17.500h4"/>',
    saude: '<path d="M3 12.500h4l2.300-6 4 12 2.400-6H21"/>', guia: '<path d="M4 5.500c3-1.300 5.500-1.300 8 .5 2.500-1.800 5-1.800 8-.5V19c-3-1.200-5.500-1.200-8 .5-2.500-1.700-5-1.700-8-.5zM12 6v13.500"/>',
    mais: '<path d="M12 7.500v9M7.500 12h9"/>', volta: '<path d="M10 5 4 11l6 6M4 11h9.500A6.500 6.500 0 0 1 20 17.500V19"/>', esq: '<path d="M15 5 8 12l7 7"/>', dir: '<path d="m9 5 7 7-7 7"/>', baixo: '<path d="m5 9 7 7 7-7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    gota: '<path d="M12 3.500c3.800 4.500 5.800 7.600 5.800 10.700a5.800 5.800 0 0 1-11.600 0C6.200 11.100 8.200 8 12 3.500z"/>', gota2: '<path d="M12 3.500c3.800 4.500 5.800 7.600 5.800 10.700a5.800 5.800 0 0 1-11.600 0C6.200 11.100 8.200 8 12 3.500z"/><path d="M9.500 14.500c.2 1.500 1.200 2.500 2.500 2.700"/>',
    coracao: '<path d="M12 20C6 15.500 3.500 12.600 3.500 9.200A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2.200c0 3.400-2.500 6.300-8.500 10.800z"/>', cabeca: '<path d="M8.500 20.500v-3H6.800c-1 0-1.600-.7-1.500-1.700l.2-1.800-1.700-.8 2-3.400C6 6.200 8.700 3.500 12.500 3.500c4 0 7 3 7 6.800 0 2.900-1.500 4.700-3 6v4.200"/>',
    perna: '<path d="M9 3.500c-.5 5 .8 7 .3 10.500L8 20.500h8.500c0-1.800-1.200-2.700-3.500-3.200.6-4.500 2.500-7.500 2.300-13.800"/>', acucar: '<path d="M12 3.500 19.500 8v8L12 20.500 4.500 16V8zM4.500 8 12 12.500 19.500 8M12 12.500v8"/>', figado: '<path d="M4 8.500C8 5 16 5 20.500 7.500c.3 4-2 7-6 7.500-2.500.4-3.500 3.500-6.500 3.500-3.200 0-4.600-4.500-4-10zM13.500 7v7.500"/>',
    fogo: '<path d="M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2.300 1-3.600 2.200-5 .3 1.500 1 2.200 1.800 2.500C10 8.500 10.500 5.500 12 3z"/>', sono: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4 7 7 0 0 0 20 14.500z"/>', relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2.500"/>',
    mente: '<path d="M4 12a8 7.500 0 1 1 4 6.500L4 20l1.200-3.800A7 7 0 0 1 4 12z"/><path d="M9 10.500h6M9 14h3.500"/>', lupa: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>', mulher: '<circle cx="12" cy="8.500" r="5"/><path d="M12 13.500V21M8.500 17.500h7"/>', filho: '<circle cx="8" cy="7" r="3"/><circle cx="16.500" cy="11" r="2.200"/><path d="M3.500 20c0-4.500 1.700-7 4.500-7s4.500 2.500 4.500 7M13.800 20c.2-2.800 1-4.300 2.700-4.300s2.700 1.500 3 4.300"/>',
    lei: '<path d="M12 4v16M7.500 20h9M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z"/>', medico: '<path d="M6 3.500v5a4 4 0 0 0 8 0v-5M10 12.500V15a4.500 4.500 0 0 0 9 0v-2"/><circle cx="19" cy="10.800" r="2"/>', regua: '<path d="M8 3h8v18H8zM8 7h3M8 11h4M8 15h3"/>', pele: '<path d="M4 9c3-2 5 2 8 0s5-2 8 0M4 14c3-2 5 2 8 0s5-2 8 0"/><path d="M8 19h.01M13 18.500h.01M17.500 19.500h.01M7 4.500h.01M14 4h.01"/>',
    frasco: '<path d="M8.500 3h7M10 3v5.500L5.500 18c-.7 1.600.3 3 2 3h9c1.700 0 2.700-1.400 2-3L14 8.500V3M8 14.500h8"/>', alerta: '<path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.300v.01"/>', cadeado: '<path d="M5.500 10.500h13V20h-13zM8 10.500V8a4 4 0 0 1 8 0v2.500"/>', perfil: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.7-4.300 3.500-6.500 7.500-6.500s6.800 2.200 7.500 6.500"/>', papel: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>', fone: '<path d="M6.500 3.500 9.500 4l1 4-2 1.700a12 12 0 0 0 5.800 5.800l1.700-2 4 1 .5 3c.1 1.500-1 3-2.500 3C10.500 20.500 3.500 13.500 3.500 6c0-1.500 1.500-2.600 3-2.500z"/>', troca: '<path d="M4 8.500h14l-3.500-4M20 15.500H6l3.500 4"/>', filtro: '<path d="M8.500 4C5 4 4 7.500 4 11c0 5 2 9 5 9 2 0 2.500-2 2.500-4.500M15.500 4C19 4 20 7.500 20 11c0 5-2 9-5 9-2 0-2.500-2-2.500-4.500V9"/>', barra: '<path d="M2.500 12h19M5.500 7.500v9M8.500 5.500v13M15.500 5.500v13M18.500 7.500v9"/>', lixo: '<path d="M4 7h16M9.500 7V4h5v3M6.500 7l1 13.500h9l1-13.500M10.500 11v5.500M13.500 11v5.500"/>', copia: '<path d="M8 8h12v12H8zM16 8V4H4v12h4"/>', seta: '<path d="M5 12h13M13 6.500 18.500 12 13 17.500"/>', pasta: '<path d="M3.500 6h6l2 2.500h9V19h-17z"/>', som: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>', calendario: '<path d="M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7"/>', peso: '<path d="M4 8h16l1 12H3zM8.500 8a3.500 3.500 0 1 1 7 0"/>',
  };
  const ic = (k, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[k] || ''}</svg>`;
  const SI = { ok: 'ok', aten: 'alerta', alto: 'alerta', crit: 'alerta', sem: 'papel', falta: 'mais', venceu: 'relogio' };
  const selo = (st, t) => `<span class="selo s-${st}">${ic(SI[st] || 'papel')}${esc(t)}</span>`;
  const brinco = (c, cls = '') => `<svg class="brinco ${cls}" viewBox="0 0 100 100" aria-hidden="true" style="--b:${W.TAURA_CLASSES[c.cl].cor}"><path class="chapa" d="M37 3h26c3 0 5 2 5 5v11c0 4 2 6 6 7l16 4c6 1.500 8 5 8 11v45c0 7-4 11-11 11H13C6 97 2 93 2 86V41c0-6 2-9.500 8-11l16-4c4-1 6-3 6-7V8c0-3 2-5 5-5z"/><circle class="furo" cx="50" cy="13.500" r="5.500"/><text x="50" y="76">${esc(c.c)}</text></svg>`;

  /* ---------- grafico de linha: uma ou duas series, faixa de referencia, dedo mostra o valor ---------- */
  let gid = 0;
  function grafico({ series, faixa: fx, limite, un = '', d = 0, h = 190, rot = curta }) {
    const id = 'g' + (++gid), todos = series.flatMap((s) => s.p); if (!todos.length) return '';
    const T0 = (p) => (typeof p.x === 'string' ? deIso(p.x).getTime() : p.x); const xs = todos.map(T0); let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= 15 * DIA; x1 += 15 * DIA; }
    let ys = todos.map((p) => p.y); if (fx) ys = ys.concat([fx.lo, fx.hi].filter((v) => v !== null && v !== undefined)); if (limite) ys.push(limite.v); let y0 = Math.min(...ys), y1 = Math.max(...ys); const folga = (y1 - y0 || Math.abs(y1) || 1) * .14; y0 = Math.max(0, y0 - folga); y1 += folga;
    const pas = (() => { const r = (y1 - y0) / 3.2, p = Math.pow(10, Math.floor(Math.log10(r))), k = r / p; return (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * p; })(); const tk = []; for (let v = Math.ceil(y0 / pas) * pas; v <= y1 + 1e-9; v += pas) tk.push(+v.toFixed(6));
    pend.push(() => desenha()); const L = 40, R = 16, TT = 12, B = 26;
    function desenha() {
      const box = document.getElementById(id); if (!box) return; const w = Math.max(240, box.clientWidth), X = (t) => L + (t - x0) / (x1 - x0) * (w - L - R), Y = (v) => TT + (1 - (v - y0) / (y1 - y0)) * (h - TT - B); let g = '';
      if (fx && (fx.lo !== null || fx.hi !== null)) { const a = fx.hi !== null && fx.hi !== undefined ? Y(Math.min(fx.hi, y1)) : TT, b = fx.lo !== null && fx.lo !== undefined ? Y(Math.max(fx.lo, y0)) : h - B; g += `<rect class="g-fx" x="${L}" y="${a}" width="${w - L - R}" height="${Math.max(0, b - a)}"/>`; }
      g += tk.map((v) => `<line class="g-gr" x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="g-tx" x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${br(v, pas < 1 ? 1 : 0)}</text>`).join('');
      if (limite) g += `<line class="g-lim" x1="${L}" x2="${w - R}" y1="${Y(limite.v)}" y2="${Y(limite.v)}"/><text class="g-tx forte" x="${w - R}" y="${Y(limite.v) - 6}" text-anchor="end">${esc(limite.t)}</text>`;
      series.forEach((s, i) => { const P = s.p.map((p) => [X(T0(p)), Y(p.y)]); if (P.length > 1) g += `<path class="g-li c${i}" d="M${P.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}"/>`; g += P.map((q, k) => (P.length < 14 || k === P.length - 1 ? `<circle class="g-pt c${i}" cx="${q[0]}" cy="${q[1]}" r="4.500"/>` : '')).join(''); });
      const dts = [...new Set(xs)].sort((a, b) => a - b), pri = dts[0], ult = dts[dts.length - 1]; g += `<text class="g-tx" x="${dts.length > 1 ? L : X(pri)}" y="${h - 6}" text-anchor="${dts.length > 1 ? 'start' : 'middle'}">${rot(pri)}</text>` + (dts.length > 1 ? `<text class="g-tx" x="${w - R}" y="${h - 6}" text-anchor="end">${rot(ult)}</text>` : '');
      box.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico com ${dts.length} ${dts.length === 1 ? 'data' : 'datas'}">${g}<g class="g-mira" hidden><line y1="${TT}" y2="${h - B}"/></g></svg><div class="g-dica" hidden></div>`;
      const mira = $('.g-mira', box), dica = $('.g-dica', box);
      const anda = (ev) => { const r = box.getBoundingClientRect(), px = (ev.clientX - r.left); let m = dts[0]; dts.forEach((t) => { if (Math.abs(X(t) - px) < Math.abs(X(m) - px)) m = t; }); mira.removeAttribute('hidden'); mira.firstChild.setAttribute('x1', X(m)); mira.firstChild.setAttribute('x2', X(m)); dica.hidden = false; dica.textContent = ''; const dd = document.createElement('small'); dd.textContent = rot(m); dica.append(dd); series.forEach((s, i) => { const p = s.p.find((q) => T0(q) === m); if (!p) return; const l = document.createElement('div'), b = document.createElement('b'), k = document.createElement('i'); k.className = 'c' + i; b.textContent = br(p.y, d) + (un ? ' ' + un : ''); l.append(k, b); if (series.length > 1) l.append(' ' + s.n); dica.append(l); }); const dw = dica.offsetWidth; dica.style.left = Math.min(w - dw - 4, Math.max(4, X(m) - dw / 2)) + 'px'; };
      box.onpointerdown = anda; box.onpointermove = anda; box.onpointerleave = () => { mira.setAttribute('hidden', ''); dica.hidden = true; };
    }
    return (series.length > 1 ? `<div class="g-leg">${series.map((s, i) => `<span><i class="c${i}"></i>${esc(s.n)}</span>`).join('')}</div>` : '') + `<div class="graf" id="${id}" style="height:${h}px"></div>`;
  }
  const pend = []; const depois = () => { while (pend.length) { const f = pend.shift(); try { f(); } catch (e) { console.error(e); } } };
  const mini = (pts, st) => { if (pts.length < 2) return ''; const y = pts.slice(-8).map((p) => p.y), a = Math.min(...y), b = Math.max(...y), k = b - a || 1; return `<svg class="mini s-${st}" viewBox="0 0 60 22" preserveAspectRatio="none" aria-hidden="true"><path d="M${y.map((v, i) => `${(i / (y.length - 1) * 56 + 2).toFixed(1)} ${(19 - (v - a) / k * 16).toFixed(1)}`).join('L')}"/></svg>`; };

  /* ---------- folha, aviso, confirmacao ---------- */
  let focoAntes = null, vigia = null;
  function folha(html, { aoFechar } = {}) { const f = $('#folha'); focoAntes = document.activeElement; f.innerHTML = `<div class="veu" data-a="fecha-folha"></div><section class="folha" role="dialog" aria-modal="true" tabindex="-1"><button class="puxa" data-a="fecha-folha" aria-label="Fechar"></button>${html}</section>`; f.hidden = false; f._f = aoFechar; if (!vigia && W.CloseWatcher) { try { vigia = new W.CloseWatcher(); vigia.onclose = () => { vigia = null; fechaFolha(); }; } catch (e) { vigia = null; } } document.documentElement.classList.add('sem-rolar'); const s = $('.folha', f), h2 = $('h2', s); if (h2) s.setAttribute('aria-label', h2.textContent); f._ab = true; requestAnimationFrame(() => { if (!f._ab) return; f.classList.add('aberta'); s.focus({ preventScroll: true }); depois(); }); return s; }
  function fechaFolha() { if (vigia) { const v = vigia; vigia = null; v.destroy(); } const f = $('#folha'); if (f.hidden) return; f._ab = false; f.classList.remove('aberta'); document.documentElement.classList.remove('sem-rolar'); const g = f._f; f._f = null; setTimeout(() => { if (!f._ab) { f.hidden = true; f.innerHTML = ''; } }, 240); if (focoAntes && focoAntes.isConnected) focoAntes.focus({ preventScroll: true }); if (g) g(); }
  let tAviso = 0; function aviso(t, st = '') { const a = $('#aviso'); a.textContent = t; a.className = 'on ' + st; clearTimeout(tAviso); tAviso = setTimeout(() => { a.className = ''; }, 3200); }
  function confirma(t, x, sim, f, perigo = true) { const s = folha(`<h2>${esc(t)}</h2><p>${esc(x)}</p><div class="bts"><button class="bt ${perigo ? 'perigo' : ''}" id="cf-sim">${esc(sim)}</button><button class="bt vazado" data-a="fecha-folha">Cancelar</button></div>`); $('#cf-sim', s).onclick = () => { fechaFolha(); f(); }; }

  W.TA = { get S() { return S; }, get modo() { return modo; }, carrega, salva, troca, zera, vazio, CHAVE, EX, EXI, CAT, CATI, MIXI, $, $$, esc, semAcento, nid, num, br, iso, deIso, diasDesde, curta, dm, hora, relativo, idade, emUso, jaUsou, usaAas, prazo, lado, faixa, faixaTxt, avalia, exOrd, serie, ultimo, classePA, classeCasa, conselho, paOrd, mediaPA, treinaPA, tfgCrea, tfgCis, fxTFG, figadoOuTreino, cruza, checkup, alertas, humorBaixo, leLaudo, ic, selo, brinco, grafico, mini, depois, folha, fechaFolha, aviso, confirma, DIA };
})();
