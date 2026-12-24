/* TAURA: o touro em 3D.
   Malha propria (malha.js) desenhada em WebGL puro, sem biblioteca.
   Uso:  const t = await Touro.cria(canvas);  t.liga();
   Tudo que se mexe passa por t.e (estado) e a camera por t.c. */
(() => {
  'use strict';

  /* ---------- matematica minima ---------- */
  const M = {
    persp(f, a, n, r) { const t = 1 / Math.tan(f / 2), k = 1 / (n - r); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) * k, -1, 0, 0, 2 * r * n * k, 0]; },
    mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3]; return o; },
    olha(e, c) { const n = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const z = n([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = n(x3([0, 1, 0], z)), y = x3(z, x), d = (v) => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]);
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]; },
  };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const passo = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* cabeca gira em torno do pescoco; o mesmo calculo vale no shader e aqui (pra argola e DOM) */
  const PIVO = [0, .10, -.62], NARIZ = [0, -.93, 1.13], RAIO = .355, TUBO = .046;

  const GL_COMUM = `
    precision highp float;
    vec3 giraCab(vec3 p, vec3 h, float w){
      p -= vec3(0.,.10,-.62);
      float a=h.x*w,b=h.y*w,c=h.z*w, s,k;
      s=sin(c);k=cos(c); p.xy=vec2(k*p.x-s*p.y, s*p.x+k*p.y);
      s=sin(a);k=cos(a); p.yz=vec2(k*p.y-s*p.z, s*p.y+k*p.z);
      s=sin(b);k=cos(b); p.xz=vec2(k*p.x+s*p.z, -s*p.x+k*p.z);
      return p+vec3(0.,.10,-.62);
    }
    vec3 giraVec(vec3 p, vec3 h, float w){
      float a=h.x*w,b=h.y*w,c=h.z*w, s,k;
      s=sin(c);k=cos(c); p.xy=vec2(k*p.x-s*p.y, s*p.x+k*p.y);
      s=sin(a);k=cos(a); p.yz=vec2(k*p.y-s*p.z, s*p.y+k*p.z);
      s=sin(b);k=cos(b); p.xz=vec2(k*p.x+s*p.z, -s*p.x+k*p.z);
      return p;
    }
    vec3 brasa(float t){                         /* 0 apagado .. 1 branco de quente */
      t=clamp(t,0.,1.25);
      vec3 c=mix(vec3(.035,.004,.0),vec3(.62,.045,.0),smoothstep(0.,.34,t));
      c=mix(c,vec3(1.35,.33,.012),smoothstep(.26,.62,t));
      c=mix(c,vec3(1.9,1.0,.22),smoothstep(.58,.92,t));
      return mix(c,vec3(2.6,2.2,1.5),smoothstep(.92,1.2,t));
    }
    vec3 tom(vec3 c){ c=max(vec3(0.),c); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(.4545)); }
  `;

  const VS_TOURO = GL_COMUM + `
    attribute vec3 aP; attribute vec2 aN; attribute vec4 aA; attribute vec2 aW;
    uniform mat4 uVP; uniform vec3 uLo,uHi,uCab; uniform vec2 uOrelha; uniform float uFolego;
    varying vec3 vP,vN,vO; varying vec4 vA; varying float vW;
    vec3 octa(vec2 e){ vec3 v=vec3(e,1.-abs(e.x)-abs(e.y)); if(v.z<0.) v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.); return normalize(v); }
    void main(){
      vec3 p=mix(uLo,uHi,aP), n=octa(aN); vO=p;
      float lado=p.x>0.?1.:-1., an=(p.x>0.?uOrelha.x:uOrelha.y)*aW.y;
      if(aW.y>.001){ vec3 b=vec3(.5*lado,.6,-.08); p-=b; float s=sin(an*lado),k=cos(an*lado); p.xy=vec2(k*p.x-s*p.y,s*p.x+k*p.y); n.xy=vec2(k*n.x-s*n.y,s*n.x+k*n.y); p.z+=an*.25*aW.y; p+=b; }
      p+=n*(1.-aW.x)*uFolego*.030; p.y+=(1.-aW.x)*uFolego*.018;
      p=giraCab(p,uCab,aW.x); n=giraVec(n,uCab,aW.x);
      p.y+=aW.x*uFolego*.010;
      vP=p; vN=n; vA=aA; vW=aW.x; gl_Position=uVP*vec4(p,1.);
    }`;

  const FS_TOURO = GL_COMUM + `
    varying vec3 vP,vN,vO; varying vec4 vA; varying float vW;
    uniform vec3 uOlho,uArgola; uniform vec4 uLuz;   /* chave, contra esq, contra dir, argola */
    uniform float uCalor,uOnda,uOndaF,uRevela,uTempo; uniform vec3 uFundo;
    vec3 h3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
    vec3 martelo(vec3 p){                        /* pancada de martelo: cada celula e uma covinha */
      vec3 i=floor(p-.5), b=vec3(0.); float w=1e-4;
      for(int k=0;k<8;k++){ float f=float(k); vec3 c=i+vec3(mod(f,2.),mod(floor(f*.5),2.),floor(f*.25)); vec3 d=c+.5+.7*(h3(c)-.5)-p; float g=exp(-9.*dot(d,d)); b+=g*d; w+=g; }
      return b/w;
    }
    float ggx(vec3 n,vec3 l,vec3 v,float r){ vec3 h=normalize(l+v); float a=r*r,nh=max(dot(n,h),0.),d=nh*nh*(a*a-1.)+1.; return a*a/(3.1416*d*d+1e-4)*max(dot(n,l),0.); }
    void main(){
      vec3 N=normalize(vN), V=normalize(uOlho-vP);
      float ao=vA.x, cav=(vA.y-.5)*2., ch=vA.z, eCh=smoothstep(.35,.75,vA.w), foc=smoothstep(-.64,-.80,vO.y)*smoothstep(.80,1.0,vO.z);
      vec3 m=martelo(vO*12.5+3.); m-=N*dot(m,N); N=normalize(N-m*mix(.135,.03,max(eCh,foc*.7)));
      float borda=smoothstep(.10,.42,cav), sulco=smoothstep(-.03,-.30,cav);
      vec3 cor=mix(vec3(.016,.010,.009),vec3(.046,.027,.022),ao*.6+borda*.6);
      float rug=.40;
      { float ax=abs(vO.x), base=1.-smoothstep(.50,1.12,ax+max(0.,vO.y-1.22)*1.4), ponta=smoothstep(1.72,2.52,vO.y), veio=.5+.5*sin(vO.y*46.+vO.x*30.+sin(vO.x*9.)*2.);
        vec3 q=mix(vec3(.36,.255,.155),vec3(.050,.028,.019),base); q=mix(q,vec3(.018,.011,.009),ponta); q*=1.-.07*veio; cor=mix(cor,q,eCh); rug=mix(rug,.30,eCh); }
      cor=mix(cor,vec3(.020,.011,.010),foc); rug=mix(rug,.24,foc);
      /* luzes */
      vec3 Lk=normalize(vec3(-.30,.62,.82)), L1=normalize(vec3(-.92,.42,-.36)), L2=normalize(vec3(.95,.30,-.30));
      vec3 c1=vec3(1.0,.36,.085), c2=vec3(1.0,.70,.42), ck=vec3(1.0,.84,.68);
      vec3 luz=vec3(0.);
      luz+=ck*uLuz.x*(cor*max(dot(N,Lk),0.)*2.2+.060*ggx(N,Lk,V,rug));
      float f1=max(dot(N,L1),0.), f2=max(dot(N,L2),0.);
      luz+=c1*uLuz.y*(cor*f1*9.+.34*ggx(N,L1,V,rug+.06)+f1*f1*.22);
      luz+=c2*uLuz.z*(cor*f2*4.5+.19*ggx(N,L2,V,rug+.05)+f2*f2*.13);
      vec3 pa=uArgola-vP; float da=length(pa); pa/=da;
      luz+=vec3(1.,.40,.09)*uLuz.w*mix(.18,1.,smoothstep(.3,.9,vW))*(cor*max(dot(N,pa),0.)*5.+.10*ggx(N,pa,V,rug))/(.10+da*da*1.9);
      luz*=mix(.30,1.,ao);
      luz+=cor*.10*ao;
      float fr=pow(1.-max(dot(N,V),0.),4.); luz+=fr*ao*(c1*uLuz.y*step(vN.x,0.)*.20+c2*uLuz.z*step(0.,vN.x)*.10);
      /* chifre em brasa: sobe da base pra ponta */
      { float q=uCalor*1.55-ch*.95, nz=.5+.5*sin(vO.y*23.+sin(vO.x*13.)*2.); float nv=max(dot(N,V),0.), gr=.5+.5*sin(vO.y*61.+vO.x*37.+sin(vO.y*17.+vO.z*21.)*3.); float k=clamp(q*(.43+.05*nz),0.,.665); float kk=k*(.58+.42*nv)-.055*gr*nz*smoothstep(.2,.6,k); cor*=1.-eCh*min(1.,k*2.); luz=mix(luz,luz*.42,eCh*min(1.,k*2.)); luz+=eCh*brasa(max(kk,0.))*smoothstep(.0,.20,q)*(.50+.50*nv); }
      /* onda de calor correndo pelos vincos */
      float dq=length(vO-vec3(0.,-1.,1.1)), fre=exp(-pow((dq-uOnda)/.26,2.))*uOndaF;
      luz+=brasa(clamp(fre*(.30+.95*sulco),0.,1.1))*(sulco*1.25+.10)*fre*(1.-eCh*.6);
      /* some no chao e revela no comeco */
      float som=mix(smoothstep(-1.95,-.62,vP.y+.22*vP.z)*smoothstep(-2.35,-.9,vP.z),1.,smoothstep(.55,.95,vW));
      gl_FragColor=vec4(tom(luz*uRevela*som*som),som);
    }`;

  const VS_ANEL = GL_COMUM + `
    attribute vec3 aP; attribute vec3 aN; attribute float aT;
    uniform mat4 uVP; uniform vec3 uCab,uNariz; uniform vec2 uBal; uniform float uEsc,uFolego;
    varying vec3 vN,vP; varying float vT;
    void main(){
      vec3 p=aP*uEsc, n=aN; float s=sin(uBal.x),k=cos(uBal.x); p.yz=vec2(k*p.y-s*p.z,s*p.y+k*p.z); n.yz=vec2(k*n.y-s*n.z,s*n.y+k*n.z);
      s=sin(uBal.y);k=cos(uBal.y); p.xy=vec2(k*p.x-s*p.y,s*p.x+k*p.y); n.xy=vec2(k*n.x-s*n.y,s*n.x+k*n.y);
      p+=giraCab(uNariz,uCab,1.); p.y+=uFolego*.010; vP=p; vN=n; vT=aT; gl_Position=uVP*vec4(p,1.);
    }`;
  const FS_ANEL = GL_COMUM + `
    varying vec3 vN,vP; varying float vT; uniform vec3 uOlho; uniform float uFrac,uFecha,uQuente,uTempo,uRevela; uniform vec3 uCorA,uCorB;
    void main(){
      float meio=abs(vT-.5)*2.;                    /* 0 embaixo, 1 em cima */
      if(meio<1.-uFecha) discard;
      vec3 N=normalize(vN),V=normalize(uOlho-vP);
      float k=max(dot(N,normalize(vec3(-.4,.7,.7))),0.), h=pow(max(dot(N,normalize(normalize(vec3(-.4,.7,.7))+V)),0.),26.);
      float r=max(dot(N,normalize(vec3(-.9,.2,-.3))),0.);
      vec3 ferro=vec3(.115,.060,.036)*(.35+k*1.5)+h*.55*vec3(1.,.8,.55)+r*vec3(.9,.32,.08)*.55;
      float on=1.-smoothstep(uFrac-.004,uFrac+.004,vT); if(uFrac>=.999) on=1.;
      float puls=.93+.07*sin(uTempo*2.1+vT*9.);
      vec3 q=mix(uCorA,uCorB,clamp(.06+.80*k+.20*pow(max(dot(N,V),0.),3.),0.,1.))*puls+h*.45;
      vec3 c=mix(ferro,q,on);
      float junta=exp(-pow(max(0.,meio-(1.-uFecha))*7.,2.))*step(uFecha,.9999); c+=brasa(1.15)*junta;
      c=mix(c,brasa(1.1),uQuente);
      gl_FragColor=vec4(tom(c*uRevela),1.);
    }`;

  const VS_OLHO = GL_COMUM + `
    attribute vec3 aP; uniform mat4 uVP; uniform vec3 uCab,uC; uniform float uFolego; varying vec3 vN,vL;
    void main(){ vL=aP; vN=giraVec(aP,uCab,1.); vec3 p=giraCab(uC+aP*.104,uCab,1.); p.y+=uFolego*.010; gl_Position=uVP*vec4(p,1.); }`;
  const FS_OLHO = GL_COMUM + `
    varying vec3 vN,vL; uniform float uBrilho,uRevela; uniform vec3 uCorO; uniform vec2 uMira;
    void main(){ vec2 q=vL.xy-uMira; float d=length(q*vec2(.8,1.)); float pup=smoothstep(.17,.11,length(q*vec2(.50,1.75)));
      vec3 c=mix(vec3(.02,.008,.006),uCorO*(1.35-d*1.1),uBrilho)*(1.-pup*.85); c+=uCorO*.5*uBrilho*smoothstep(.55,.0,d);
      float ref=smoothstep(.10,.04,length(vL.xy-vec2(-.22,.34))); c+=ref*.7*uRevela; gl_FragColor=vec4(tom(c),1.); }`;

  /* particulas: brasa, faisca e vapor num buffer so */
  const VS_PT = `precision highp float; attribute vec4 aP; attribute vec4 aC; uniform mat4 uVP; uniform float uPx; varying vec4 vC; varying float vK;
    void main(){ vec4 q=uVP*vec4(aP.xyz,1.); gl_Position=q; vK=step(1000.,aP.w); float s=mod(aP.w,1000.); gl_PointSize=max(1.,s*uPx/q.w); vC=aC; }`;
  const FS_PT = `precision highp float; varying vec4 vC; varying float vK;
    void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard; float a=vK>.5? pow(1.-d,1.6) : pow(1.-d,2.6)+.55*smoothstep(.10,.0,d);
      if(vK>.5) gl_FragColor=vec4(vC.rgb*vC.a*a,vC.a*a); else gl_FragColor=vec4(vC.rgb*vC.a*a,0.); }`;

  function programa(gl, vs, fs) {
    const s = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, s(gl.VERTEX_SHADER, vs)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('programa: ' + gl.getProgramInfoLog(p));
    const u = {}, a = {}; let n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
    n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); for (let i = 0; i < n; i++) { const k = gl.getActiveAttrib(p, i).name; a[k] = gl.getAttribLocation(p, k); }
    return { p, u, a };
  }

  let malhaP = null;
  const malha = () => (malhaP = malhaP || (async () => {
    let buf;
    if (!window.TOURO_B64) await new Promise((ok, nao) => { const s = document.createElement('script'); s.src = 'malha.js'; s.onload = ok; s.onerror = () => nao(new Error('malha.js nao carregou')); document.head.append(s); });
    buf = Uint8Array.from(atob(window.TOURO_B64), (c) => c.charCodeAt(0)).buffer; window.TOURO_B64 = '';
    const d = new DataView(buf); if (d.getUint32(0, false) !== 0x54415552) throw new Error('malha invalida');
    const nv = d.getUint32(4, true), nt = d.getUint32(8, true), cx = []; for (let i = 0; i < 6; i++) cx.push(d.getFloat32(12 + 4 * i, true));
    let o = 36; const al = () => { o += (4 - (o % 4)) % 4; };
    const P = new Uint16Array(buf, o, nv * 3); o += nv * 6; al(); const N = new Int8Array(buf, o, nv * 2); o += nv * 2; al();
    const A = new Uint8Array(buf, o, nv * 4); o += nv * 4; const W = new Uint8Array(buf, o, nv * 2); o += nv * 2; al(); const I = new Uint16Array(buf, o, nt * 3);
    return { P, N, A, W, I, n: nt * 3, lo: cx.slice(0, 3), hi: cx.slice(3) };
  })());

  const NP = 320;
  async function cria(canvas, op = {}) {
    const m = await malha();
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: !!op.foto });
    if (!gl) throw new Error('sem webgl');
    const PT = programa(gl, VS_TOURO, FS_TOURO), PA = programa(gl, VS_ANEL, FS_ANEL), PO = programa(gl, VS_OLHO, FS_OLHO), PP = programa(gl, VS_PT, FS_PT);
    const bf = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
    const B = { P: bf(m.P), N: bf(m.N), A: bf(m.A), W: bf(m.W), I: bf(m.I, gl.ELEMENT_ARRAY_BUFFER) };

    /* argola: pendurada pelo topo, aT = 0..1 no sentido do relogio a partir de cima */
    { const S = 128, T = 18, p = [], n = [], t = [], ix = [];
      for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, cx = Math.sin(a), cy = Math.cos(a);
        for (let j = 0; j <= T; j++) { const b = j / T * Math.PI * 2, r = RAIO + TUBO * Math.cos(b); p.push(cx * r, cy * r - RAIO, TUBO * Math.sin(b)); n.push(cx * Math.cos(b), cy * Math.cos(b), Math.sin(b)); t.push(i / S); } }
      for (let i = 0; i < S; i++) for (let j = 0; j < T; j++) { const a = i * (T + 1) + j, b = a + T + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
      B.aP = bf(new Float32Array(p)); B.aN = bf(new Float32Array(n)); B.aT = bf(new Float32Array(t)); B.aI = bf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); B.an = ix.length; }
    /* olho */
    { const p = [], ix = [], S = 20, T = 14; for (let i = 0; i <= T; i++) for (let j = 0; j <= S; j++) { const a = i / T * Math.PI, b = j / S * Math.PI * 2; p.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); }
      for (let i = 0; i < T; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
      B.oP = bf(new Float32Array(p)); B.oI = bf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); B.on = ix.length; }
    const pA = new Float32Array(NP * 4), pC = new Float32Array(NP * 4); B.pP = bf(pA, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); B.pC = bf(pC, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);

    const attr = (l, b, n, ty = gl.FLOAT, norm = false) => { if (l === undefined || l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, ty, norm, 0, 0); };

    /* estado visual */
    const e = { cab: [0, 0, 0], orelha: [0, 0], folego: 0, luz: [.55, 1, .8, .8], calor: 0, onda: -1, ondaF: 0, revela: 1, olho: 1, corOlho: [1.5, .62, .10],
      frac: 1, fecha: 1, quente: 0, esc: 1, bal: [0, 0], brilhoArgola: 1, corA: [1.0, .16, .01], corB: [1.7, .78, .16], brasas: 1, mira: [0, 0] };
    const c = { olho: [0, .10, 8.4], alvo: [0, .42, 0], fov: .50, treme: 0, dx: 0, dy: 0 };
    let W = 0, H = 0, dpr = 1, VP = null, t = 0, vivo = true;

    function tamanho() {
      const r = canvas.getBoundingClientRect(), d = Math.min(op.dprMax || 2, window.devicePixelRatio || 1) * escala, w = Math.max(2, Math.round((r.width || canvas.clientWidth || 300) * d)), h = Math.max(2, Math.round((r.height || canvas.clientHeight || 300) * d));
      if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; dpr = d; } }

    /* giro da cabeca em JS, igual ao do shader */
    const gira = (p) => { let [x, y, z] = [p[0] - PIVO[0], p[1] - PIVO[1], p[2] - PIVO[2]]; const [a, b, g] = e.cab; let s = Math.sin(g), k = Math.cos(g); [x, y] = [k * x - s * y, s * x + k * y]; s = Math.sin(a); k = Math.cos(a); [y, z] = [k * y - s * z, s * y + k * z]; s = Math.sin(b); k = Math.cos(b); [x, z] = [k * x + s * z, -s * x + k * z]; return [x + PIVO[0], y + PIVO[1], z + PIVO[2]]; };
    const projeta = (p) => { const q = [0, 1, 2, 3].map((i) => VP[i] * p[0] + VP[4 + i] * p[1] + VP[8 + i] * p[2] + VP[12 + i]); return { x: (q[0] / q[3] * .5 + .5) * W / dpr, y: (.5 - q[1] / q[3] * .5) * H / dpr, w: q[3] }; };
    function argolaNaTela() { if (!VP) return null; const n = gira(NARIZ), R = RAIO * e.esc, c0 = [n[0] + Math.sin(e.bal[1]) * R, n[1] - R * Math.cos(e.bal[0]) * Math.cos(e.bal[1]), n[2] - R * Math.sin(e.bal[0])]; const a = projeta(c0), b = projeta([c0[0] + R, c0[1], c0[2]]); return { x: a.x, y: a.y, r: Math.abs(b.x - a.x) }; }

    /* particulas */
    const ps = []; const rnd = (a, b) => a + Math.random() * (b - a);
    const solta = (o) => { if (ps.length < NP) ps.push(o); };
    function faiscas(n = 60, forca = 1) { const q = gira(NARIZ), y = q[1] - 2 * RAIO * e.esc; for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(.8, 4.2) * forca; solta({ k: 0, p: [q[0], y, q[2]], v: [Math.cos(a) * v, Math.sin(a) * v * .8 + .9, rnd(-.6, 1.6)], g: -4.6, d: rnd(.35, 1.15), i: 0, s: rnd(.020, .055), c: [1.0, rnd(.45, .85), rnd(.10, .35)], a: 1 }); } }
    function vapor(f = 1) { for (const l of [-1, 1]) for (let i = 0; i < 26; i++) { const q = gira([.25 * l, -.84, 1.22]), v = rnd(.5, 2.1) * f; solta({ k: 1, p: q, v: [l * v * rnd(.55, .95), -v * rnd(.55, 1.0), v * .55], g: .35, ar: 2.0, d: rnd(.7, 1.5), i: -i * .012, s: rnd(.07, .16), cresce: rnd(.35, .80), c: [.95, .80, .68], a: rnd(.035, .075) * f }); } }
    let sopro = 0;
    function anda(dt) {
      sopro += dt * 9 * e.brasas; while (sopro > 1) { sopro--; solta({ k: 0, p: [rnd(-2.3, 2.3), rnd(-2.0, -.6), rnd(-1.8, 1.9)], v: [rnd(-.10, .10), rnd(.22, .62), 0], g: 0, d: rnd(2.6, 5.2), i: 0, s: rnd(.012, .034), c: [1.0, rnd(.30, .62), .10], a: rnd(.4, .95), vento: rnd(0, 6.3) }); }
      for (let i = ps.length - 1; i >= 0; i--) { const q = ps[i]; q.i += dt; if (q.i < 0) continue; if (q.i > q.d) { ps.splice(i, 1); continue; } q.v[1] += q.g * dt; if (q.ar) { const f = Math.exp(-q.ar * dt); q.v = q.v.map((x) => x * f); } if (q.vento !== undefined) q.p[0] += Math.sin(q.i * 1.7 + q.vento) * .14 * dt; for (let j = 0; j < 3; j++) q.p[j] += q.v[j] * dt; }
    }

    function desenha() {
      tamanho(); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const tr = c.treme, ox = tr ? (Math.random() - .5) * tr : 0, oy = tr ? (Math.random() - .5) * tr : 0;
      const olho = [c.olho[0] + ox, c.olho[1] + oy, c.olho[2]], as = W / H, k = Math.max(c.recuo || 1, as < .82 && c.ajusta !== false ? Math.min(1.9, .82 / as) : 1), f = k === 1 ? c.fov : 2 * Math.atan(Math.tan(c.fov / 2) * k);
      const P = M.persp(f, as, .3, 40); P[8] = c.dx; P[9] = c.dy; VP = M.mul(P, M.olha(olho, [c.alvo[0] + ox, c.alvo[1] + oy, c.alvo[2]]));
      const na = gira(NARIZ), ca = [na[0], na[1] - RAIO * e.esc, na[2] + .05];
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      let g = PT; gl.useProgram(g.p); attr(g.a.aP, B.P, 3, gl.UNSIGNED_SHORT, true); attr(g.a.aN, B.N, 2, gl.BYTE, true); attr(g.a.aA, B.A, 4, gl.UNSIGNED_BYTE, true); attr(g.a.aW, B.W, 2, gl.UNSIGNED_BYTE, true);
      gl.uniformMatrix4fv(g.u.uVP, false, VP); gl.uniform3fv(g.u.uLo, m.lo); gl.uniform3fv(g.u.uHi, m.hi); gl.uniform3fv(g.u.uCab, e.cab); gl.uniform2fv(g.u.uOrelha, e.orelha); gl.uniform1f(g.u.uFolego, e.folego);
      gl.uniform3fv(g.u.uOlho, olho); gl.uniform3fv(g.u.uArgola, ca); gl.uniform4f(g.u.uLuz, e.luz[0], e.luz[1], e.luz[2], e.luz[3] * e.brilhoArgola); gl.uniform1f(g.u.uCalor, e.calor); gl.uniform1f(g.u.uOnda, e.onda); gl.uniform1f(g.u.uOndaF, e.ondaF); gl.uniform1f(g.u.uRevela, e.revela); gl.uniform1f(g.u.uTempo, t); gl.uniform3f(g.u.uFundo, 0, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.I); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); limpa(g);

      if (e.olho > .001) { g = PO; gl.useProgram(g.p); attr(g.a.aP, B.oP, 3); gl.uniformMatrix4fv(g.u.uVP, false, VP); gl.uniform3fv(g.u.uCab, e.cab); gl.uniform1f(g.u.uFolego, e.folego); gl.uniform1f(g.u.uBrilho, e.olho); gl.uniform1f(g.u.uRevela, e.revela * e.luz[0]); gl.uniform3fv(g.u.uCorO, e.corOlho); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.oI);
        for (const l of [-1, 1]) { gl.uniform3f(g.u.uC, .425 * l, .122, .528); gl.uniform2f(g.u.uMira, e.mira[0] - .10 * l, e.mira[1]); gl.drawElements(gl.TRIANGLES, B.on, gl.UNSIGNED_SHORT, 0); } limpa(g); }

      if (e.fecha > .001) { g = PA; gl.useProgram(g.p); attr(g.a.aP, B.aP, 3); attr(g.a.aN, B.aN, 3); attr(g.a.aT, B.aT, 1); gl.uniformMatrix4fv(g.u.uVP, false, VP); gl.uniform3fv(g.u.uCab, e.cab); gl.uniform3fv(g.u.uNariz, NARIZ); gl.uniform2fv(g.u.uBal, e.bal); gl.uniform1f(g.u.uEsc, e.esc); gl.uniform1f(g.u.uFolego, e.folego); gl.uniform3fv(g.u.uOlho, olho); gl.uniform1f(g.u.uFrac, e.frac); gl.uniform1f(g.u.uFecha, e.fecha); gl.uniform1f(g.u.uQuente, e.quente); gl.uniform1f(g.u.uTempo, t); gl.uniform1f(g.u.uRevela, Math.max(e.revela, e.brilhoArgola > 0 ? .9 : 0)); gl.uniform3fv(g.u.uCorA, e.corA); gl.uniform3fv(g.u.uCorB, e.corB);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.aI); gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, B.an, gl.UNSIGNED_SHORT, 0); limpa(g); }

      /* particulas + halos */
      let n = 0; const poe = (x, y, z, s, k, r, gg, b, a) => { if (n >= NP) return; pA.set([x, y, z, s * 100 + (k ? 1000 : 0)], n * 4); pC.set([r, gg, b, a], n * 4); n++; };
      if (e.fecha > .98 && e.brilhoArgola > 0) poe(ca[0], ca[1], ca[2] + .02, 2.1 * e.esc, 0, 1, .34, .07, .16 * e.brilhoArgola + e.quente * .5);
      if (e.olho > .2) for (const l of [-1, 1]) { const q = gira([.425 * l, .122, .66]); poe(q[0], q[1], q[2], .62, 0, 1, .36, .06, .22 * e.olho); }
      for (const q of ps) { if (q.i < 0 || n >= NP) continue; const u = q.i / q.d, a = q.k ? Math.sin(Math.PI * Math.pow(u, .45)) * q.a : (u < .12 ? u / .12 : Math.pow(1 - (u - .12) / .88, 1.3)) * q.a; poe(q.p[0], q.p[1], q.p[2], q.s + (q.cresce || 0) * u, q.k, q.c[0], q.c[1], q.c[2], a); }
      if (n) { g = PP; gl.useProgram(g.p); gl.depthMask(false); gl.bindBuffer(gl.ARRAY_BUFFER, B.pP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pA.subarray(0, n * 4)); gl.bindBuffer(gl.ARRAY_BUFFER, B.pC); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pC.subarray(0, n * 4)); attr(g.a.aP, B.pP, 4); attr(g.a.aC, B.pC, 4); gl.uniformMatrix4fv(g.u.uVP, false, VP); gl.uniform1f(g.u.uPx, H / (2 * Math.tan(f / 2)) / 100); gl.drawArrays(gl.POINTS, 0, n); limpa(g); gl.depthMask(true); }
    }
    const limpa = (g) => { for (const k in g.a) gl.disableVertexAttribArray(g.a[k]); };

    /* ---------- vida propria (respira, pisca, mexe a orelha, olha pro dedo) ---------- */
    const vida = { alvo: [0, 0], cab: [0, 0], vb: [0, 0], or: [0, 0], pr: 1.6, pis: 2.2, pc: 0, base: [.02, 0, 0], bufa: 0, humor: 0 };
    function respira(dt) {
      e.folego = Math.sin(t * 1.25) * .5 + .5;
      const v = vida, k = 1 - Math.exp(-dt * 3.4); const ant = [v.cab[0], v.cab[1]];
      v.cab[0] += (v.alvo[1] * .16 - v.cab[0]) * k; v.cab[1] += (v.alvo[0] * .34 - v.cab[1]) * k;
      if (v.bufa > 0) v.bufa = Math.max(0, v.bufa - dt * 1.5); const bf0 = Math.sin(Math.PI * v.bufa) * .16;
      e.cab = [v.base[0] + v.cab[0] + Math.sin(t * .62) * .014 + bf0, v.cab[1] + Math.sin(t * .41) * .024, Math.sin(t * .33) * .012 - v.cab[1] * .12];
      e.mira = [v.alvo[0] * .16, -v.alvo[1] * .10];
      /* pendulo da argola */
      const imp = [(v.cab[0] - ant[0]) / Math.max(dt, .004), (v.cab[1] - ant[1]) / Math.max(dt, .004)];
      v.vb[0] += (-e.bal[0] * 26 - v.vb[0] * 2.1 + imp[0] * 5) * dt; v.vb[1] += (-e.bal[1] * 26 - v.vb[1] * 2.1 - imp[1] * 5) * dt; e.bal = [clamp(e.bal[0] + v.vb[0] * dt, -.7, .7), clamp(e.bal[1] + v.vb[1] * dt, -.7, .7)];
      if (t > v.pr) { const l = Math.random() < .5 ? 0 : 1; v.or[l] = 1; if (Math.random() < .3) v.or[1 - l] = .7; v.pr = t + rnd(1.8, 5.5); }
      for (const l of [0, 1]) { v.or[l] = Math.max(0, v.or[l] - dt * 2.3); e.orelha[l] = Math.sin(v.or[l] * Math.PI * 3) * .20 * v.or[l]; }
      if (t > v.pis) { v.pc = 1; v.pis = t + rnd(2.4, 6.5); } if (v.pc > 0) { v.pc = Math.max(0, v.pc - dt * 6.5); } e.olho = v.brilho * (1 - Math.sin(Math.PI * v.pc) * .96);
      if (e.ondaF > 0) { e.onda += dt * 2.6; e.ondaF = Math.max(0, e.ondaF - dt * .85); }
      e.quente = Math.max(0, e.quente - dt * 1.7);
    }
    vida.brilho = 1;

    /* ---------- laco, com queda de resolucao se o aparelho nao aguentar ---------- */
    let escala = 1, raf = 0, ant = 0, media = 16, atualiza = respira, quadros = 0;
    function laco(ts) {
      raf = requestAnimationFrame(laco); const dt = Math.min(.05, (ts - ant) / 1000 || .016); const bruto = ts - ant; ant = ts; t += dt; quadros++;
      if (quadros > 12 && bruto < 400) { media = mix(media, bruto, .06); if (media > 27 && escala > .5) { escala = Math.max(.5, escala - .15); media = 17; quadros = 0; } }
      if (atualiza) atualiza(dt, t); anda(dt); desenha();
    }
    const api = {
      e, c, vida, canvas,
      liga() { if (!raf && vivo) { ant = performance.now(); quadros = 0; raf = requestAnimationFrame(laco); } }, desliga() { cancelAnimationFrame(raf); raf = 0; }, get ligado() { return !!raf; },
      quadro(dt = 0) { t += dt; if (dt && atualiza) atualiza(dt, t); if (dt) anda(dt); desenha(); }, zera() { t = 0; ps.length = 0; },
      aoAndar(f) { atualiza = f || respira; }, respira, faiscas, vapor, argolaNaTela, gira, projeta: (p) => projeta(p), get t() { return t; },
      bufa() { vida.bufa = 1; vapor(1); vida.vb[0] += 2.2; }, pulsa() { e.onda = 0; e.ondaF = 1; e.quente = .8; },
      olhaPara(x, y) { vida.alvo = [clamp(x, -1, 1), clamp(y, -1, 1)]; },
      cor(a, b, o) { if (a) e.corA = a; if (b) e.corB = b; if (o) e.corOlho = o; },
      morre() { vivo = false; api.desliga(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
    canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); api.desliga(); vivo = false; if (op.caiu) op.caiu(); });
    return api;
  }
  window.Touro = { cria, malha, clamp, mix, passo };
})();
