#ifdef GL_ES
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#endif

// FERGIE TIME BOOKS · gallery/wall-run.glsl (G7, 7 Dec 2026)
// wall.glsl with the Rack's clock: the wall's photograph dissolves from the
// book at rest to the next one across the whole 1.8 s crossing.
// Shader FILL for the gallery wall. The current book's photograph is laid out
// as CSS object-fit: cover, pushed in slowly, and dissolves into the void at
// the wall's edges and at the top, so the street's sky becomes the cosmos.
// Time zero is the rest frame: push-in 0, no drift. Still = 1 holds it there.
// No text or digit is ever drawn through this shader.

/** @resolution */
uniform vec2 u_resolution;

/** @time */
uniform float u_time;

/** @label Photograph (the current book) */
uniform sampler2D u_photo;

/** @label Photograph (the next book) */
uniform sampler2D u_photoB;

/** @label The void (Art · The void) */
uniform sampler2D u_void;

/**
 * @label Push-in (share of scale at the far end)
 * @default 0.05
 * @range 0.0, 0.15
 */
uniform float u_push;

/**
 * @label Push period (s, out and back)
 * @default 48.0
 * @range 8.0, 120.0
 */
uniform float u_period;

/**
 * @label Photograph strength
 * @default 0.8
 * @range 0.0, 1.0
 */
uniform float u_strength;

/**
 * @label Photograph focus, vertical (0 bottom, 1 top)
 * @default 0.5
 * @range 0.0, 1.0
 */
uniform float u_focusY;

/**
 * @label Sky line (0..1 from the bottom; above it the void takes over)
 * @default 0.8
 * @range 0.3, 1.2
 */
uniform float u_sky;

/**
 * @label Still (motion off)
 * @default 0.0
 * @range 0.0, 1.0
 */
uniform float u_still;

/**
 * @label Seek (s)
 * @default 0.0
 * @range 0.0, 120.0
 */
uniform float u_seek;


// The Rack's clock, as the app keeps it: the first book holds 4 s, every later
// book 5 s, a crossing takes 1.8 s with the swap at 1.45 s, and the last book
// goes on to the first. Two books loop here. book = the book at rest before the
// crossing (0 or 1); cross = 0 in a hold, 0..1 through a crossing; hold = 0..1
// through the hold. Time zero is the start of the first hold: a rest frame.
void rackClock(float t, out float book, out float cross, out float hold) {
  float c = mod(t + 1.0, 13.6);
  if (c < 5.0) { book = 0.0; cross = 0.0; hold = t < 4.0 ? t / 4.0 : c / 5.0; }
  else if (c < 6.8) { book = 0.0; cross = (c - 5.0) / 1.8; hold = 1.0; }
  else if (c < 11.8) { book = 1.0; cross = 0.0; hold = (c - 6.8) / 5.0; }
  else { book = 1.0; cross = (c - 11.8) / 1.8; hold = 1.0; }
}

vec2 coverUV(vec2 uv, vec2 tex, vec2 res, float scale, vec2 focus) {
  float ra = res.x / res.y;
  float ta = tex.x / tex.y;
  vec2 s = ra > ta ? vec2(1.0, ta / ra) : vec2(ra / ta, 1.0);
  vec2 room = (vec2(1.0) - s / scale) * 0.5;
  vec2 c = vec2(0.5) + (focus - vec2(0.5)) * 2.0 * room;
  return (uv - 0.5) * s / scale + c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_still > 0.5 ? 0.0 : u_time + u_seek;
  float push = 1.0 + u_push * 0.5 * (1.0 - cos(6.2831853 * t / max(u_period, 1.0)));
  vec2 ps = vec2(textureSize(u_photo, 0));
  vec2 vs = vec2(textureSize(u_void, 0));
  vec3 photoA = texture2D(u_photo, coverUV(uv, ps, u_resolution, push, vec2(0.5, u_focusY))).rgb;
  vec2 pb = vec2(textureSize(u_photoB, 0));
  vec3 photoB = texture2D(u_photoB, coverUV(uv, pb, u_resolution, push, vec2(0.5, u_focusY))).rgb;
  float book; float cross; float hold;
  rackClock(t, book, cross, hold);
  float k = smoothstep(0.0, 1.0, cross);
  vec3 photo = mix(photoA, photoB, book < 0.5 ? k : 1.0 - k);
  vec2 drift = vec2(sin(t * 0.021), sin(t * 0.017)) * 0.006;
  vec3 cosmos = texture2D(u_void, coverUV(uv, vs, u_resolution, 1.06, vec2(0.5, 0.55)) + drift).rgb;
  float m = 1.0 - smoothstep(0.86, 1.0, abs(uv.x - 0.5) * 2.0);
  m *= 1.0 - smoothstep(u_sky - 0.26, u_sky, uv.y);
  vec3 col = mix(cosmos * 0.95, photo * u_strength, m);
  float vig = smoothstep(0.55, 1.15, length((uv - 0.5) * vec2(1.5, 1.35)));
  col *= 1.0 - 0.30 * vig;
  gl_FragColor = vec4(col, 1.0);
}
