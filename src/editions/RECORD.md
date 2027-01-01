# Edition picture record

Written by `node scripts/crop-editions.mjs <Pencil document folder>`. Source paths are relative to
that folder, `kickoff-revamp-b3`, and the sources stay there.

## Encoder

Sharp 0.35.5 with libvips 8.18.7, libheif 1.23.5, libaom 3.15.1 and libwebp 1.6.0. The settings are those of
`scripts/crop-photographs.mjs`: Lanczos3, and no enlargement.

AVIF options: `{"quality":51,"effort":6,"chromaSubsampling":"4:4:4"}`.
WebP options: `{"quality":79,"effort":6,"preset":"photo","smartSubsample":true}`.

## Shipped files

| File | Dimensions | Bytes | SHA-256 | Source |
| --- | --- | ---: | --- | --- |
| `first-bell.avif` | 848 × 830 | 24487 | `045c0923a27bb8ef2164b6ea8015224b8891cd670022306a1562b65942aeddd4` | `images/generated-19.png` |
| `first-bell.webp` | 848 × 830 | 37804 | `6ffecf16cf5fcfef0402c1432f862007a9947acb5cbe1e571f2eee6a2ca0dd03` | `images/generated-19.png` |
| `mistfall.avif` | 980 × 827 | 24185 | `1740cdfd153b050011ea32c538a97c2b1f8e514c89126d416a6674baa0d05c9f` | `weather-s0/mist-plate.png` |
| `mistfall.webp` | 980 × 827 | 46714 | `981840bb53e8c3cfd4337fcf0691342e62a7dcb01f2ede4a5df578baa73b0d14` | `weather-s0/mist-plate.png` |
| `mistfall-thumb.avif` | 320 × 219 | 3971 | `a136f42d1ba93bd5d4d90db6b54811ac6e5ba5fff6efef82ae848ddde269779c` | `weather-s0/mist-plate.png` |
| `mistfall-thumb.webp` | 320 × 219 | 5976 | `b64b55c0e1ee5468520e6984425db580c55e3384e75926f41b46196fce45dc99` | `weather-s0/mist-plate.png` |
| `blood-moon.avif` | 980 × 827 | 31428 | `e4882220449d5a098b3a9a1f4eecf7cacfc257d065ca786cff05f467833d47ff` | `tower-02/bold-blood-flat.png` |
| `blood-moon.webp` | 980 × 827 | 54186 | `5ef2c7419fff5f962044a39d16c657a39d52b3a2393778751e2968dcc9e63a2f` | `tower-02/bold-blood-flat.png` |
| `blood-moon-thumb.avif` | 320 × 219 | 4725 | `6eef4025ed10b4175481d6ed89b165043d99ccf2a4a40250df3b2f875d152630` | `tower-02/bold-blood-flat.png` |
| `blood-moon-thumb.webp` | 320 × 219 | 7408 | `93f185546c867c8c8176b596768380a16b64621e0a5fb9a20e46cee84abd81e3` | `tower-02/bold-blood-flat.png` |
| `matchbill.avif` | 980 × 827 | 31276 | `823afb166a9741710c385f4edfbeb1cb782f368fd7e36e55df617492a28d79c0` | `tower-02/bold-silver-flat.png` |
| `matchbill.webp` | 980 × 827 | 53990 | `d43ebc28a54da95306bc1d726d2164eacdaae3ad6a0f4843001f842f345e5b65` | `tower-02/bold-silver-flat.png` |
| `matchbill-thumb.avif` | 320 × 219 | 4517 | `42a568d3b43f27c5b028189a1d1093c4865b60aa36ba4e0b63c28adbd6c0e73a` | `tower-02/bold-silver-flat.png` |
| `matchbill-thumb.webp` | 320 × 219 | 7120 | `fcc104a710293d751aa1a639797d6855a06df30a988990d6059c9a0dd2b6beb9` | `tower-02/bold-silver-flat.png` |

## Sources

### `images/generated-19.png`

- Source SHA-256: `55c0e3246b052d4bf987aec68cd56db5d60dfea3f994a48b227f889478c67416`
- Dimensions: 848 × 1264
- A JPEG under a .png name. It carries a Google content credential.
- first-bell crop: 848 × 830 from (0, 0)
- Kept whole at every size: 790 × 581.3 from (29, 111.2)
- Model: not recorded
- Prompt: not recorded

### `weather-s0/mist-plate.png`

- Source SHA-256: `1b45d74ec13515a30443af4e9c59a7210bc8d674f783f2c24f83d72812bdcff1`
- Dimensions: 1728 × 1440
- Composited locally from tower-02/tower-counts-sunburst.png, SHA-256 19fe680785c0aa8f461b266f20819cc95520abf4a04a8f803a43b92380a2449a.
- mistfall crop: 980 × 827 from (375, 40)
- mistfall-thumb crop: 980 × 672 from (375, 133)
- Kept whole at every size: 790 × 672 from (470, 132.8)
- Model: not recorded
- Prompt: not recorded

### `tower-02/bold-blood-flat.png`

- Source SHA-256: `37c45dfe1ac40e532e27f1a65efc2aa7caf14e35fc7e1b92917c3f01470cad37`
- Dimensions: 1728 × 1440
- Composited locally from tower-02/tower-counts-sunburst.png, SHA-256 19fe680785c0aa8f461b266f20819cc95520abf4a04a8f803a43b92380a2449a.
- blood-moon crop: 980 × 827 from (375, 40)
- blood-moon-thumb crop: 980 × 672 from (375, 133)
- Kept whole at every size: 790 × 672 from (470, 132.8)
- Model: not recorded
- Prompt: not recorded

### `tower-02/bold-silver-flat.png`

- Source SHA-256: `5eb52f198cc3a150374c77fb958e4975e711c97622c3a33d7d0ed6e73ab17a30`
- Dimensions: 1728 × 1440
- Composited locally from tower-02/tower-counts-sunburst.png, SHA-256 19fe680785c0aa8f461b266f20819cc95520abf4a04a8f803a43b92380a2449a.
- matchbill crop: 980 × 827 from (375, 40)
- matchbill-thumb crop: 980 × 672 from (375, 133)
- Kept whole at every size: 790 × 672 from (470, 132.8)
- Model: not recorded
- Prompt: not recorded
