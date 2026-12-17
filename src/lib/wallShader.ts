// The gallery wall's layer: smoke, the rift and the rim fire round the centre book. WebGL 1,
// one full-screen triangle, drawn under the books, so no letter or digit is ever behind it.
// Ported from the Pen gallery shaders, whose sources are kept unchanged in
// docs/design/shaders/gallery/ beside a note of what each port changed:
//   fog-drift.glsl  the smoke: its fbm, its warp and its pace, 0.03 x u_speed x H / 2.2 px a second
//   rift.glsl       the seam above the centre book: its breath, its void, its stars
//   rim-fire.glsl   the bed along the wall's foot and the tongues beside the centre book
// Pen feeds rim-fire a distance field and a photograph of flames. The page has neither, so
// the fire here is the same layout drawn from noise. No photograph, type or fixture value is
// uploaded, and there is no per-frame grain. A phone wall has no rim fire (G7-3): `fire` is 0
// there, and the fire is not drawn at all.
export const wallFragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 size;
uniform vec4 centre;
uniform float time, drift, lit, flare, scale, fire;
const vec3 GLOW = vec3(.616, 1., .784);
const vec3 FIRE = vec3(.43, .92, .63);
const float BED_Y = 6.;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1.,0.)), u.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), u.x), u.y);
}
float fbm5(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a*noise(p); p = p*2.02+vec2(17.,9.); a *= .5; }
  return v;
}
float fbm3(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 3; i++) { v += a*noise(p); p = p*2.03+vec2(13.,7.); a *= .5; }
  return v;
}
float stars(vec2 p, float density, float t) {
  vec2 cell = floor(p), f = fract(p);
  float h = hash(cell);
  float d = length(f-vec2(hash(cell+1.3), hash(cell+5.7)));
  float r = .08+hash(cell+9.1)*.14;
  return step(1.-density, h)*smoothstep(r, 0., d)*(.75+.25*sin(t*(1.5+hash(cell+3.3)*2.)+h*6.28));
}
// fog-drift.glsl, laid over the lower 52% of the wall. Returns premultiplied colour.
vec4 smoke(vec2 px) {
  float H = .52*size.y;
  if (px.y > H) return vec4(0.);
  vec2 p = px/H*2.2;
  float t = drift*.03;
  float warp = fbm5(p*1.7-vec2(t*.6, 0.));
  float f = fbm5(p+vec2(t, t*.3)+warp);
  float band = clamp(1.-abs(px.y/H-.5)*1.5, 0., 1.);
  float a = clamp((f-.45)*1.9, 0., 1.)*band*.55;
  return vec4(vec3(.624, .847, .769)*a, a);
}
// rift.glsl, as a seam from above the wall down to the centre book's head.
vec4 rift(vec2 px) {
  float cx = centre.x+centre.z*.5;
  float bottom = (centre.y+centre.w)/size.y-.04, top = 1.08;
  float dxp = abs(px.x-cx);
  if (dxp > 170. || px.y/size.y < bottom-.02) return vec4(0.);
  vec2 uv = px/size;
  float aspect = size.x/size.y, t = time;
  float breath = .5+.5*sin(t*.35);
  float pulse = .35+.65*pow(.5+.5*sin(t*.9), 3.);
  vec2 q = vec2(uv.x*aspect, uv.y);
  float v = clamp((uv.y-bottom)/max(top-bottom, .01), 0., 1.);
  float s = sin(v*3.14159), taper = pow(s, 1.3), ends = smoothstep(0., .22, s);
  float wob = fbm3(vec2(uv.y*5.+t*.05, 3.1))-.5;
  float halfW = .034*(.012+taper)*(.85+.3*breath);
  float n1 = fbm3(q*vec2(7., 4.5)+vec2(2., t*.02))-.5;
  float n2 = fbm3(q*vec2(26., 17.)-vec2(t*.015, 0.))-.5;
  float d = abs(uv.x-cx/size.x-wob*.025*ends)*aspect+(n1*1.5+n2*.8)*halfW;
  float nd = d/max(halfW, 1e-4);
  float open = (1.-smoothstep(.2, 1.3, nd))*ends;
  float st = stars(q*30.+vec2(t*.12, -t*.075), .22, t)*1.2*pulse+stars(q*30.6, .16, t)*1.5;
  vec3 voidCol = vec3(.039, .012, .078)+vec3(.22, .078, .361)*(.2*fbm3(uv*5.+t*.01)+.25);
  voidCol += vec3(.85, .9, 1.)*st*smoothstep(.25, .7, open);
  float rim = smoothstep(0., .45, open)*(1.-smoothstep(.45, .95, open));
  vec3 iri = .5+.5*cos(6.28318*(nd*.6+uv.y*3.+t*.05+vec3(0., .33, .67)));
  vec3 inside = voidCol+mix(GLOW, iri, .25)*rim*.3*(.7+.3*breath)+GLOW*.04*open;
  float reach = .09*(.8+.5*breath)*(.15+.85*sqrt(taper));
  float glowD = max(d-halfW*.5, 0.);
  float glow = exp(-glowD/max(reach, 1e-3)*3.)*(.5+.5*fbm3(vec2(q.y*9.+t*.04, q.x*5.)));
  float haze = exp(-glowD/max(reach*2.5, 1e-3)*3.)*.18;
  // The flicker: the seam's light never sits still, and it is gone before the port's edge.
  float flicker = .82+.18*noise(vec2(t*5.3, 1.7));
  float glowA = clamp((glow*.7+haze)*ends*sqrt(taper+.02), 0., 1.)*.6*flicker*(1.-smoothstep(90., 170., dxp));
  float alpha = clamp(open+glowA*(1.-open), 0., 1.);
  return vec4(min(inside*open+GLOW*glowA*(1.-open), vec3(alpha)), alpha);
}
// One sheet of cold flame: 0 outside, 1 in a tongue's core. up is px above the bed.
float tongues(float across, float up, float tall, float seed) {
  if (up < 0. || tall <= 0.) return 0.;
  float lick = fbm3(vec2(across*.025-seed*3.1, time*.4));
  float h = up/(tall*(.55+.9*lick));
  float sway = (fbm3(vec2(across*.02+seed*3., up*.02-time*.6))-.5)*18.*min(h, 1.);
  float n = fbm3(vec2((across+sway)*.045+seed*7.3, up*.022-time));
  return smoothstep(.08, .38, n-h*.55)*(1.-smoothstep(.85, 1.1, h));
}
// rim-fire.glsl's layout: a bed along the wall's foot under the centre book, and tongues
// rising in the 34 px beside each of its edges. Nothing is drawn where the book is.
vec4 rimFire(vec2 px) {
  float left = centre.x, right = centre.x+centre.z;
  float dC = max(left-px.x, px.x-right);
  float yb = px.y-BED_Y;
  if (dC > 120. || yb > centre.w*.62) return vec4(0.);
  float I = .55+.45*flare;
  float f = 0., glow = 0.;
  // The bed.
  float bedE = (1.-smoothstep(-40., 110., dC))*(.6+.4*fbm3(vec2(px.x*.012, time*.2)));
  f = tongues(px.x, yb, 30.*bedE*(.5+.5*I), 1.);
  glow = bedE*exp(-max(yb, 0.)/14.)*.16;
  // The sides.
  if (dC > 0. && dC < 34.) {
    float seed = px.x < left ? -1. : 1.;
    float tall = centre.w*(.30+.22*fbm3(vec2(seed*4.+2., time*.12)))*(.6+.4*I);
    float yRel = clamp(yb/max(tall, 1.), 0., 1.);
    float wd = mix(34., 22., yRel);
    float across = 1.-smoothstep(wd*.2, wd, dC);
    f = max(f, tongues(px.x*1.4+seed*40., yb, tall, seed)*across);
    glow += (1.-yRel)*exp(-dC/9.)*.2;
  }
  if (px.x > left && px.x < right && px.y > centre.y) f = 0.;
  float flick = .8+.2*sin(time*2.1+px.x*.03);
  vec3 ramp = mix(vec3(.22, .10, .42), FIRE, smoothstep(0., .55, f));
  ramp = mix(ramp, vec3(.72, 1., .85), smoothstep(.75, 1., f));
  vec3 col = ramp*f*.9*smoothstep(0., .15, I)+FIRE*I*flick*glow;
  col *= smoothstep(BED_Y-2., BED_Y+2., px.y);
  float a = clamp(max(col.r, max(col.g, col.b)), 0., 1.);
  return vec4(min(col, vec3(a)), a);
}
void main() {
  vec2 px = gl_FragCoord.xy*scale;
  vec4 s = smoke(px), r = rift(px), f = fire > .5 ? rimFire(px) : vec4(0.);
  // Premultiplied "over": the fire in front of the rift, the rift in front of the smoke.
  vec4 c = s;
  c = r+c*(1.-r.a);
  c = f+c*(1.-f.a);
  gl_FragColor = c*lit;
}`
