/* Escultura do touro em SDF (original).
   Zebu de chifre em lira, orelha caida, cupim atras e barbela.
   x = lado (simetrico), y = cima, z = frente (pra camera). */
#include <math.h>
#include <stdlib.h>
#include <stdio.h>
#include <string.h>
typedef struct { float x, y, z; } v3;
static inline v3 V(float x, float y, float z) { v3 r = {x, y, z}; return r; }
static inline v3 add(v3 a, v3 b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline v3 sub(v3 a, v3 b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline v3 mul(v3 a, float s) { return V(a.x * s, a.y * s, a.z * s); }
static inline float dot(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float len(v3 a) { return sqrtf(dot(a, a)); }
static inline v3 norm(v3 a) { float l = len(a); return l > 1e-9f ? mul(a, 1.f / l) : V(0, 1, 0); }
static inline v3 cross(v3 a, v3 b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline float sstep(float a, float b, float x) { float t = clampf((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static inline float smin(float a, float b, float k) { float h = fmaxf(k - fabsf(a - b), 0.f) / k; return fminf(a, b) - h * h * k * 0.25f; }
static inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }

static inline float ell(v3 p, v3 c, v3 r) {
  v3 q = sub(p, c);
  v3 a = V(q.x / r.x, q.y / r.y, q.z / r.z), b = V(a.x / r.x, a.y / r.y, a.z / r.z);
  float k0 = len(a), k1 = len(b);
  if (k1 < 1e-6f) return -fminf(r.x, fminf(r.y, r.z));
  return k0 * (k0 - 1.f) / k1;
}
/* elipsoide girado: rz e rx em radianos */
static inline float ellr(v3 p, v3 c, v3 r, float rz, float rx) {
  v3 q = sub(p, c);
  float cz = cosf(rz), sz = sinf(rz);
  q = V(cz * q.x + sz * q.y, -sz * q.x + cz * q.y, q.z);
  float cx = cosf(rx), sx = sinf(rx);
  q = V(q.x, cx * q.y + sx * q.z, -sx * q.y + cx * q.z);
  return ell(q, V(0, 0, 0), r);
}
static inline float cone(v3 p, v3 a, v3 b, float ra, float rb) {
  v3 pa = sub(p, a), ba = sub(b, a);
  float h = clampf(dot(pa, ba) / dot(ba, ba), 0, 1);
  return len(sub(pa, mul(ba, h))) - mixf(ra, rb, h);
}
static v3 catmull(const v3 *P, int n, float t) {
  float f = t * (n - 1); int i = (int)f; if (i > n - 2) i = n - 2; if (i < 0) i = 0; float u = f - i;
  v3 p0 = P[i > 0 ? i - 1 : 0], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2 < n ? i + 2 : n - 1];
  if (i == 0) p0 = sub(mul(p1, 2), p2);
  if (i + 2 >= n) p3 = sub(mul(p2, 2), p1);
  float u2 = u * u, u3 = u2 * u;
  v3 r = mul(p1, 2);
  r = add(r, mul(sub(p2, p0), u));
  r = add(r, mul(add(sub(mul(p0, 2), mul(p1, 5)), sub(mul(p2, 4), p3)), u2));
  r = add(r, mul(add(sub(mul(p1, 3), p0), sub(p3, mul(p2, 3))), u3));
  return mul(r, .5f);
}
#define NH 40
#define NE 22
static v3 HP[NH + 1]; static float HR[NH + 1];
static v3 EP[NE + 1], ET[NE + 1], EW[NE + 1], EN[NE + 1]; static float ER[NE + 1];
static void prepara(void) {
  const v3 H[7] = { {.27f,.86f,-.04f}, {.68f,.98f,-.08f}, {1.14f,1.20f,.02f}, {1.42f,1.62f,.18f}, {1.38f,2.10f,.28f}, {1.20f,2.48f,.24f}, {1.20f,2.80f,.06f} };
  for (int i = 0; i <= NH; i++) {
    float t = (float)i / NH; HP[i] = catmull(H, 7, t);
    float r = .250f * powf(1.f - t, .70f) + .010f;
    r *= 1.f + .045f * sinf(t * 95.f) * sstep(.52f, .04f, t);
    HR[i] = r;
  }
  const v3 E[4] = { {.50f,.60f,-.08f}, {.92f,.58f,-.08f}, {1.28f,.32f,.04f}, {1.50f,-.12f,.20f} };
  for (int i = 0; i <= NE; i++) { float t = (float)i / NE; EP[i] = catmull(E, 4, t); ER[i] = .055f + .185f * powf(sinf(3.14159f * powf(clampf(t, 0, 1), .82f)), .75f) * (1.f - .15f * t); if (t > .985f) ER[i] = .02f; }
  for (int i = 0; i <= NE; i++) {
    v3 a = EP[i > 0 ? i - 1 : 0], b = EP[i < NE ? i + 1 : NE]; ET[i] = norm(sub(b, a));
    v3 face = norm(V(-.10f, -.30f, 1.f));
    EW[i] = norm(cross(face, ET[i])); EN[i] = norm(cross(ET[i], EW[i]));
  }
}
static float chifre(v3 p, float *tt) {
  /* caixa rapida */
  float bx = fmaxf(fmaxf(.0f - p.x, p.x - 1.75f), fmaxf(.5f - p.y, p.y - 2.95f));
  bx = fmaxf(bx, fmaxf(-.4f - p.z, p.z - .6f));
  if (bx > .45f) { if (tt) *tt = 0; return bx; }
  float d = 1e9f, bt = 0;
  for (int i = 0; i < NH; i++) {
    v3 pa = sub(p, HP[i]), ba = sub(HP[i + 1], HP[i]);
    float h = clampf(dot(pa, ba) / dot(ba, ba), 0, 1);
    float q = len(sub(pa, mul(ba, h))) - mixf(HR[i], HR[i + 1], h);
    if (q < d) { d = q; bt = (i + h) / NH; }
  }
  if (tt) *tt = bt;
  return d;
}
static float orelha(v3 p, float *tt) {
  float bx = fmaxf(fmaxf(.2f - p.x, p.x - 1.7f), fmaxf(-.4f - p.y, p.y - 1.0f));
  bx = fmaxf(bx, fmaxf(-.45f - p.z, p.z - .55f));
  if (bx > .4f) { if (tt) *tt = 0; return bx; }
  float d = 1e9f, bt = 0;
  for (int i = 0; i < NE; i++) {
    v3 pa = sub(p, EP[i]), ba = sub(EP[i + 1], EP[i]);
    float h = clampf(dot(pa, ba) / dot(ba, ba), 0, 1);
    v3 q = sub(pa, mul(ba, h));
    v3 W = norm(add(mul(EW[i], 1 - h), mul(EW[i + 1], h))), N = norm(add(mul(EN[i], 1 - h), mul(EN[i + 1], h)));
    float wr = mixf(ER[i], ER[i + 1], h), th = .038f;
    float w = dot(q, W), n = dot(q, N), al = dot(q, norm(ba));
    float wn = w / wr;
    n -= .55f * wr * wn * wn * .55f;          /* bordas curvam pra frente: orelha concava */
    v3 el = V(w, n, al), er = V(wr, th, th);
    float dd = ell(el, V(0, 0, 0), er);
    if (dd < d) { d = dd; bt = (i + h) / NE; }
  }
  if (tt) *tt = bt;
  return d;
}
/* mat: 0 couro, 1 chifre (param = t), 2 olho, 3 focinho */
static float mapa(v3 q, int *mat, float *prm) {
  v3 p = q; float X = q.x; p.x = sqrtf(q.x * q.x + .0022f);
  v3 pm = V(fabsf(q.x), q.y, q.z);

  /* cranio e face: largo em cima, afunila no focinho */
  float d = ell(p, V(0, .56f, .00f), V(.545f, .45f, .50f));
  d = smin(d, ell(p, V(0, .40f, .31f), V(.455f, .45f, .34f)), .16f);
  d = smin(d, cone(p, V(.155f, .26f, .44f), V(.130f, -.68f, .90f), .270f, .188f), .10f);
  d = smin(d, ell(p, V(.0f, -.86f, .955f), V(.440f, .262f, .295f)), .14f);
  /* chanfro: quilha discreta no meio da testa ate o nariz */
  d = smin(d, cone(p, V(0, .62f, .575f), V(0, -.52f, .985f), .050f, .060f), .16f);
  /* mandibula, bochecha, crista facial */
  d = smin(d, cone(p, V(.23f, -.12f, .06f), V(.13f, -1.00f, .68f), .31f, .180f), .10f);
  d = smin(d, ell(p, V(.375f, -.08f, .19f), V(.225f, .42f, .33f)), .09f);
  d = smin(d, cone(p, V(.500f, .06f, .42f), V(.250f, -.46f, .755f), .058f, .032f), .09f);
  /* musculo elevador do labio e dobra do nariz */
  d = smin(d, cone(p, V(.290f, -.22f, .755f), V(.265f, -.74f, .985f), .035f, .055f), .07f);
  d = smax(d, -cone(p, V(.185f, -.46f, 1.045f), V(.330f, -.62f, .965f), .004f, .006f), .075f);
  /* veia da face */
  { float v = cone(p, V(.345f, -.10f, .665f), V(.355f, -.26f, .640f), .013f, .015f);
    v = fminf(v, cone(p, V(.355f, -.26f, .640f), V(.300f, -.50f, .745f), .015f, .010f));
    d = smin(d, v, .05f); }
  /* orbita funda */
  d = smax(d, -ellr(p, V(.425f, .150f, .640f), V(.150f, .085f, .130f), .42f, 0), .07f);
  /* sobrancelha pesada: cai pro centro e cobre o olho */
  d = smin(d, ellr(p, V(.300f, .440f, .520f), V(.270f, .190f, .235f), .45f, 0), .10f);
  d = smin(d, cone(p, V(.150f, .180f, .790f), V(.330f, .275f, .705f), .066f, .080f), .11f);
  d = smin(d, cone(p, V(.330f, .275f, .705f), V(.565f, .405f, .420f), .080f, .092f), .11f);
  d = smin(d, cone(p, V(.565f, .405f, .420f), V(.600f, .150f, .285f), .080f, .052f), .09f);
  /* vincos do cenho */
  d = smax(d, -cone(p, V(.060f, .20f, .885f), V(.105f, .50f, .790f), .014f, .010f), .05f);
  /* palpebras: casca sobre o globo, cortada por dois planos (fenda inclinada, olhar bravo) */
  { v3 u = sub(p, V(.425f, .122f, .528f)); float casca = len(u) - .121f;
    float sup = smax(casca, .010f - dot(u, V(-.415f, .905f, -.09f)), .014f);
    float inf = smax(casca, .048f - dot(u, V(.150f, -.985f, -.08f)), .014f);
    d = smin(d, sup, .035f); d = smin(d, inf, .035f); }
  /* narinas: grandes, abertas pro lado */
  d = smin(d, ellr(p, V(.248f, -.785f, 1.120f), V(.165f, .102f, .095f), -.55f, 0), .06f);
  d = smax(d, -ellr(p, V(.252f, -.805f, 1.230f), V(.104f, .058f, .150f), -.62f, 0), .035f);
  d = smax(d, -cone(p, V(.322f, -.760f, 1.150f), V(.400f, -.670f, 1.020f), .034f, .018f), .05f);
  /* sulco do focinho e boca */
  d = smax(d, -cone(pm, V(0, -.88f, 1.255f), V(0, -1.08f, 1.165f), .010f, .014f), .03f);
  { float b = cone(p, V(0, -1.075f, 1.155f), V(.235f, -1.050f, 1.070f), .016f, .017f);
    b = fminf(b, cone(p, V(.235f, -1.050f, 1.070f), V(.400f, -.930f, .860f), .017f, .015f));
    b = fminf(b, cone(p, V(.400f, -.930f, .860f), V(.440f, -.760f, .640f), .015f, .006f));
    d = smax(d, -b, .035f); }
  d = smin(d, ell(p, V(0, -1.145f, .880f), V(.275f, .105f, .215f)), .05f);
  /* alto da cabeca e base do chifre */
  d = smin(d, ell(p, V(0, .94f, -.04f), V(.33f, .16f, .22f)), .14f);
  d = smin(d, ell(p, V(.34f, .85f, -.02f), V(.20f, .21f, .21f)), .12f);

  float dcab = d;
  /* pescoco grosso com crista, cupim, ombro, peito, barbela */
  float c = cone(p, V(0, .12f, -.42f), V(0, -.40f, -1.70f), .62f, 1.12f);
  c = smin(c, cone(p, V(.34f, .50f, -.40f), V(.98f, -.60f, -1.25f), .22f, .34f), .18f);
  c = smin(c, cone(p, V(.20f, .02f, -.22f), V(.55f, -1.35f, -.70f), .19f, .27f), .13f);
  c = smin(c, ellr(p, V(0, .93f, -1.50f), V(.66f, .70f, .62f), 0, .25f), .52f);
  c = smin(c, ell(p, V(.74f, .42f, -1.80f), V(.66f, .52f, .55f)), .30f);        /* trapezio */
  c = smin(c, ellr(p, V(1.48f, -.38f, -1.72f), V(.70f, .82f, .62f), .28f, 0), .20f);  /* ombro */
  c = smin(c, ellr(p, V(1.80f, -1.55f, -1.55f), V(.50f, .86f, .52f), .10f, 0), .16f);
  c = smin(c, ell(p, V(0, -1.55f, -1.15f), V(.80f, .95f, .62f)), .30f);
  c = smin(c, ellr(p, V(.74f, -1.40f, -1.06f), V(.60f, .78f, .50f), -.20f, 0), .20f); /* peito */
  { v3 w = p; w.x = fabsf(q.x + .034f * sinf(q.y * 7.5f + 1.f) * sstep(-.3f, -1.f, q.y));
    c = smin(c, ell(w, V(0, -1.22f, -.52f), V(.095f, .86f, .50f)), .22f);
    float dob = sinf(q.y * 19.f + q.z * 11.f) * .013f * sstep(.50f, .10f, fabsf(q.x)) * sstep(-.50f, -.95f, q.y) * sstep(.42f, -.1f, q.z);
    c += dob; }
  d = smin(d, c, .16f);

  float th, te; float h = chifre(pm, &th), e = orelha(pm, &te);
  /* anel de couro na base do chifre */
  float dh = h;
  float de = e;
  float corpo = smin(d, de, .075f);
  float olho = len(sub(pm, V(.425f, .122f, .528f))) - .104f;

  int m = 0; float pr = 0; float r = corpo;
  if (dh < r) { m = 1; pr = th; }
  r = smin(corpo, dh, .055f);
  if (olho < r) { r = olho; m = 2; pr = 0; }
  if (m == 0) {
    float f = sstep(-.68f, -.80f, q.y) * sstep(.80f, .98f, q.z); if (f > .5f) { m = 3; pr = f; }
    if (de < dcab + .02f && de < c) { pr = -te; }
  }
  (void)X;
  if (mat) *mat = m; if (prm) *prm = pr;
  return r;
}
static v3 grad(v3 p, float e) {
  v3 g = V(mapa(V(p.x + e, p.y, p.z), 0, 0) - mapa(V(p.x - e, p.y, p.z), 0, 0),
           mapa(V(p.x, p.y + e, p.z), 0, 0) - mapa(V(p.x, p.y - e, p.z), 0, 0),
           mapa(V(p.x, p.y, p.z + e), 0, 0) - mapa(V(p.x, p.y, p.z - e), 0, 0));
  return norm(g);
}
