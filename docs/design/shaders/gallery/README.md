# The gallery's shaders, as Pen drew them

These five files are the pen.dev sources that the gallery wall's motion was ported from
(gallery PR 2, item W5). Each is a byte-for-byte copy of the file in the Pen document's
`gallery/` folder, so a reviewer can diff the port against it. The port is
[`src/lib/wallShader.ts`](../../../../src/lib/wallShader.ts) for the smoke, the rift and the rim
fire, and the stylesheet and [`src/lib/posterScene.ts`](../../../../src/lib/posterScene.ts) for
the wall's photograph.

| File | Pen file time (Brooklyn) | What the port keeps | What the port changes |
|---|---|---|---|
| `fog-drift.glsl` | 2026-12-07 13:03:42 | The five-octave fbm, the warp, the band, density 0.55, colour `#9fd8c4`, and the pace: `0.03 × u_speed` in units where the layer's height is 2.2. | The layer is the lower 52% of the wall, measured in CSS px, so one canvas keeps one pace at every width. The per-frame grain (`hash(gl_FragCoord + fract(u_time))`) is left out: it would flicker over the whole wall. `u_speed` is integrated, so The Drift can change it without a jump. |
| `fog-drift-edge.glsl` | 2026-12-08 10:53:03 | `u_referenceHeight`: an edge strip moves at its wall's pace, not at its own height's. | No separate strip is drawn. The wall's one layer runs edge to edge in the wall's own px, which is what `u_referenceHeight` exists to guarantee. |
| `rift.glsl` | 2026-12-07 13:03:42 | The seam's taper, breath (0.35), pulse, wobble, void (`#0a0314`), tint (`#38145c`), light (`#9dffc8`), stars and iridescent rim. | The seam runs from above the wall to the centre book's head, and is narrower (the board's rift, not a cover's). Three octaves, not four. The veil and the spiral are left out. A flicker on the seam's light is added (G7: "rift flicker"), and the light fades to nothing before the port's bounding strip ends. |
| `rim-fire.glsl` | 2026-12-07 13:03:42 | The layout: a bed at `BED_Y` 6 along the foot, tongues rising in the 34 px beside the centre face (`u_centreL`, `u_centreR`), the glow colour `vec3(.43, .92, .63)`, the 30 px bed and its envelope. | Pen feeds this shader a distance field (`u_sdf`), its own content (`u_content`) and a photograph of flames (`u_flames`). The page has none of the three, so the flames are drawn from noise in the same places. Sparks, ash and the charred rim are left out. Nothing is drawn where the centre book hangs. |
| `wall-run.glsl` | 2026-12-07 21:22:43 | The push-in, `1 + 0.05 × 0.5 × (1 − cos(2πt / 48))`, and the dissolve, `mix(photoA, photoB, smoothstep(cross))`, across the whole 1.8 s crossing. | Neither is drawn in a shader. The two photographs are the page's own `<picture>` elements; the dissolve is the second one's opacity and the push is a CSS scale. So the dissolve needs no WebGL, no photograph is uploaded to a canvas, and the Rack's own clock (`src/lib/rackRotation.ts`) drives it. The void and the vignette are the wall's stylesheet. |

`smoke.glsl`, `hold-bar.glsl`, `rack-turn.glsl` and `wall.glsl` were not ported: the first three
belong to the covers and the controls as pull request 449 ships them, and `wall.glsl` is
`wall-run.glsl` without the Rack's clock. The earlier copies of `fog-drift.glsl`, `rift.glsl`
and `rim-fire.glsl` one folder up are the first edition's and are identical to these
(`cmp docs/design/shaders/rift.glsl docs/design/shaders/gallery/rift.glsl`).

Friday's photograph holds lightning. As on the Rack, nothing moves with it or over it: the
layer fades out while that photograph is on the wall, and it takes no push.
