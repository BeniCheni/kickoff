// WebGL 1, one full-screen triangle. Coordinates and time describe the ornament.
// No font atlas, photograph upload, fixture value or per-frame random grain.
export const vertex = `
attribute vec2 corner;
varying vec2 uv;
void main() {
  uv = corner * .5 + .5;
  gl_Position = vec4(corner, 0., 1.);
}`

export const fragment = `
precision mediump float;
varying vec2 uv;
uniform vec2 size, coverMask;
uniform vec3 stageAge;
uniform float time, skyTime, kind, burst, crossing;
const float tau = 6.2831853;
float bead(vec2 p, vec2 radius) {
  return 1. - smoothstep(.6, 1., length(p/radius));
}
void main() {
  vec2 p = uv;
  float t = time;
  if (t == 0.) { gl_FragColor = vec4(0.); return; }
  if (kind < .5) {
    float top = (1.-p.y)*size.y;
    if (top >= coverMask.x) {
      float bleedY = top-coverMask.y;
      float beat = .5-.5*cos(tau*t/1.25);
      float drop = smoothstep(0.,1.,mod(stageAge.z,23.))*(1.-smoothstep(1.,2.,mod(stageAge.z,23.)));
      float wet = bead(vec2(p.x-.23,bleedY-1.-1.8*drop),vec2(.022,1.+beat));
      float ink = stageAge.z > 0. && bleedY >= 0. && bleedY < 4. ? wet*.5 : 0.;
      gl_FragColor = vec4(.34,.16,.19,ink);
      return;
    }
    p.y = 1.-top/max(1.,coverMask.x);
  }
  vec3 tint = vec3(.45,.62,.58);
  float alpha = 0.;
  if (kind < 2.5) {
    float fog = smoothstep(0.,.98,stageAge.x) * .085;
    float cloud = sin(8.*p.x + 3.*p.y + .03*t) + sin(16.*p.y - .06*t);
    alpha = fog * (.5 + .23*cloud) * smoothstep(.12,.86,p.y);
    vec2 tear = (p-vec2(.66,.76))*vec2(1.,1.6);
    float spiral = atan(tear.y,tear.x) + tau*skyTime/52.36;
    float ridge = abs(length(tear) - .07 - .012*sin(3.*spiral + tau*skyTime/17.95));
    float rift = (1.-smoothstep(.001,.013,ridge))*smoothstep(0.,.85,stageAge.y);
    tint += rift*vec3(.18+.06*sin(tau*skyTime/20.),.22,.24);
    alpha += .13*rift*(.85+.15*cos(tau*skyTime/6.98));
    if (kind < .5) {
      float edge = min(min(p.x,1.-p.x)*size.x,(1.-p.y)*size.y);
      float ember = 1.-smoothstep(0.,4.,edge);
      float smoulder = .55+.2*sin(tau*t/1.96+14.*p.y)+.1*sin(47.*p.x+t*4.);
      float vapour = smoothstep(1.6,2.8,t)*(1.-smoothstep(0.,24.,edge));
      alpha += vapour*(.035+.015*sin(tau*t/15.71 + 9.*p.y));
      float flare = crossing < 0. ? 0. : sin(3.14159*crossing);
      alpha += ember*(smoulder*.18+.14*flare);
      tint = mix(tint,vec3(.60,.40,.24),ember);
      alpha += flare*vapour*.08*(.6+.4*sin(15.*p.y+t*.89));
    } else if (kind < 1.5 && burst >= 0.) {
      vec2 d = (p-vec2(.12,.24))*vec2(size.x/size.y,1.);
      float rippleEdge = abs(length(d)-.04-.30*burst);
      float fleck = pow(abs(sin(17.*atan(d.y,d.x))),8.);
      alpha += (1.-smoothstep(.003,.018,rippleEdge))*fleck*.24*sin(3.14159*burst);
    }
  } else {
    float period = 3.46;
    float phase = fract(max(t-1.2,0.)/period);
    vec2 d = (p-vec2(.4+.15*sin(floor(max(t-1.2,0.)/period)),.5));
    float rippleEdge = abs(length(d*vec2(1.,.12))-.36*phase);
    alpha = smoothstep(1.2,2.,t)*.30*(1.-phase)*(1.-smoothstep(.002,.018,rippleEdge));
    tint = vec3(.32,.16,.19);
  }
  if (kind < .5 && crossing >= 0.) {
    float tCross = crossing*1.8;
    float seam = abs(p.y-(tCross-.25)/1.50 + .045*sin(p.x*14.));
    float coal = (1.-smoothstep(.005,.10,seam))*smoothstep(.25,.55,tCross)*(1.-smoothstep(1.35,1.75,tCross));
    tint = mix(tint,vec3(.24,.19,.14),coal);
    alpha += coal*.24;
  }
  gl_FragColor = vec4(tint,clamp(alpha,0.,.45));
}`
