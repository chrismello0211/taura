/* biblioteca pra gerar a malha: grade de distancia e atributos por vertice */
#include "touro.h"
#include <pthread.h>
typedef struct { float *g; int nx, ny, nz, id; float x0, y0, z0, h; } Tg;
static void *tg(void *a) { Tg *t = a; int m;
  for (int k = t->id; k < t->nz; k += 2) for (int j = 0; j < t->ny; j++) for (int i = 0; i < t->nx; i++) {
    v3 p = V(t->x0 + i * t->h, t->y0 + j * t->h, t->z0 + k * t->h);
    float d = mapa(p, &m, 0);
    if (m == 2) { d = .02f; }                         /* globo ocular entra separado */
    t->g[(size_t)(k) * t->ny * t->nx + j * t->nx + i] = d; }
  return 0; }
void grade(float *g, int nx, int ny, int nz, float x0, float y0, float z0, float h) {
  prepara(); pthread_t th[2]; Tg t[2];
  for (int i = 0; i < 2; i++) { t[i] = (Tg){g, nx, ny, nz, i, x0, y0, z0, h}; pthread_create(th + i, 0, tg, t + i); }
  for (int i = 0; i < 2; i++) pthread_join(th[i], 0);
}
static float corpo(v3 p) { int m; float d = mapa(p, &m, 0); return d; }
/* out: por vertice pos3 n3 ao cav mat prm wcab worelha = 12 floats */
void atributos(const float *vin, int n, float *out) {
  prepara();
  v3 dirs[48]; int nd = 0; float ga = 2.399963f;
  for (int i = 0; i < 48; i++) { float z = 1 - (i + .5f) / 48.f; float r = sqrtf(1 - z * z); dirs[nd++] = V(r * cosf(i * ga), r * sinf(i * ga), z); }
  for (int i = 0; i < n; i++) {
    v3 p = V(vin[3 * i], vin[3 * i + 1], vin[3 * i + 2]); int m = 0; float pr = 0;
    v3 nn = grad(p, .006f);
    for (int k = 0; k < 3; k++) { float d = mapa(p, &m, 0); if (m == 2) break; if (fabsf(d) > .03f) break; p = sub(p, mul(nn, d * .8f)); }
    nn = grad(p, .007f);
    mapa(p, &m, &pr);
    v3 t = fabsf(nn.y) < .9f ? norm(cross(nn, V(0, 1, 0))) : norm(cross(nn, V(1, 0, 0))), b = cross(nn, t);
    float oc = 0, wt = 0;
    for (int k = 0; k < nd; k++) { v3 d = add(add(mul(t, dirs[k].x), mul(b, dirs[k].y)), mul(nn, dirs[k].z)); float vis = 1;
      static const float st[6] = {.05f, .11f, .20f, .34f, .55f, .85f};
      for (int q = 0; q < 6; q++) { float dd = corpo(add(add(p, mul(nn, .02f)), mul(d, st[q]))); vis = fminf(vis, clampf(.15f + 5.f * dd / st[q], 0, 1)); if (vis <= 0) break; }
      oc += vis * dirs[k].z; wt += dirs[k].z; }
    float cv = 0; for (int k = 0; k < 8; k++) { float a = k * .785398f; cv += mapa(add(p, add(mul(t, .045f * cosf(a)), mul(b, .045f * sinf(a)))), 0, 0) / .045f; } cv /= 8.f;
    float te; float e = orelha(V(fabsf(p.x), p.y, p.z), &te); float wo = (e < .03f && m == 0) ? sstep(.10f, .55f, te) : 0;
    float w = sstep(-1.10f, -.30f, p.z + .22f * fminf(0, p.y + .5f));
    if (p.z < .55f) w *= mixf(1.f, sstep(-1.95f, -1.0f, p.y), sstep(.60f, .30f, p.z));
    if (m == 1 || wo > 0) w = 1; int ehc = m == 1; if (ehc) wo = 0;
    float *o = out + 12 * i; { float tc; float dch = chifre(V(fabsf(p.x), p.y, p.z), &tc); int mm; float pp; float dt = mapa(p, &mm, &pp); (void)dt; float hw = sstep(.050f, .004f, dch); m = 0; pr = tc; wo = m == 0 ? wo : 0; o[8] = hw; o[9] = tc; } o[0] = p.x; o[1] = p.y; o[2] = p.z; o[3] = nn.x; o[4] = nn.y; o[5] = nn.z; o[6] = oc / wt; o[7] = cv; o[10] = w; o[11] = wo;
  }
}
