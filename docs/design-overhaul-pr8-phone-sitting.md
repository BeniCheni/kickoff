# PR 8 · iPhone sitting

Use the private bench URL in the builder’s handoff. Join the same Wi-Fi as the builder’s Mac and open the link in current Safari. The path ends in `/tests/harness/bench.html`. The bench uses the same Poster components and fixed snapshot week for three paths. Layer off runs the Rack with the decorative layer absent. Shipping uses the effects enabled in the online apps. Candidates also enables the richer crossings, part skies, opener burst and shelf effects. Record the iPhone model, iOS and Safari versions, and the Low Power Mode setting. Safari does not expose that setting to this page.

For the original sitting, with Low Power Mode off and motion enabled, leave Shipping selected and run all five buttons. Then select Candidates and repeat all five scenarios. Keep Safari in front. A new button press starts a fresh Poster. Leave the phone untouched except for the five swipes.

| Button | What to do | Timing pass |
|---|---|---|
| Hold | Let the centre cover sit for 30 seconds. | p95 ≤17.5 ms |
| Automatic | Wait for five automatic crossings. The results appear after the fifth. | Each crossing has zero frames over 33.4 ms and at most three over 17.5 ms |
| Swipes | Swipe the centre cover horizontally five times. Let each settle before the next swipe. | Same per-crossing limits |
| Scroll | Let the page scroll through the first two part openers. | p95 ≤17.5 ms |
| Shelf | Leave the spines in view for 15 seconds. | p95 ≤17.5 ms |

If Safari went into the background, repeat the run. For a cold-connection reading, enable the phone’s network conditioner if available, record its profile, and open the bench in a fresh private tab. Read back font and image transfer bytes and the first frame at which the centre cover was decoded. A cached response can report zero transfer bytes.

After each run, save the result. Keep the path, median, p95, worst, counts over 16.7, 17.5 and 33.4 ms, canvas-frame count and all five crossing or swipe results. Each `longFrames` entry gives the one-based frame index, duration and time at the end of the frame in milliseconds from the observed start of the crossing. For Swipes, the time starts at lift. Since PR 8b a swipe is judged from lift until the Rack settles, and its drag is reported apart in `beforeLift`, unjudged; there a negative time places the frame during the drag. `frameFromLift` is 1 for the first sample after lift.

Read `pass` for timing and `decoration` for what drew. The governor can still a region only from its first second. When it does, `decoration` reads “stilled by the governor” and `governorStills` gives the region and milliseconds from the run’s first sample. “Live” means the bench sampled decoration during the run. “Absent” means no decoration was sampled, as on Layer off or the shipping shelf. A later timing Miss keeps the decoration until Beni rules a Still. A candidate Miss changes nothing that ships.

## Re-sit

Keep motion enabled and Safari in front. Start with Low Power Mode off. Take a screenshot of **each of the nine results**, including the crossing details. Record the iPhone model and iOS version from Settings → General → About.

1. Run **Automatic** four times, in order — Layer off, Shipping, Layer off, Shipping. Let all five crossings finish each time.
2. Run **Swipes** four times in the same order — Layer off, Shipping, Layer off, Shipping. Make five horizontal swipes per run, letting the Rack settle after each lift.
3. Turn **Low Power Mode on**. Run **Hold** once on Shipping for 30 seconds. Record the power setting with the result.

## PR 8b sitting

PR 8b builds each automatic crossing's still stocks during the hold before it and decodes their images there, so the crossing's first frame only inserts them. The bench at the address in the builder's handoff serves PR 8b's head. Keep motion enabled, Low Power Mode off and Safari in front. Take a screenshot of **each of the seven results**, scrolled so that it shows the crossing or swipe details and the new fields below.

1. Run **Automatic** four times, in order — Layer off, Shipping, Layer off, Shipping. Let all five crossings finish each time.
2. Run **Swipes** twice on Shipping. After each run starts, wait two seconds before the first swipe. Make five horizontal swipes, letting the Rack settle after each lift.
3. Run **Hold** once on Shipping, and make one horizontal swipe within its first second.

**The new fields.** Each automatic crossing has `firstFrame`. It gives the frame that committed the crossing (`frameIndex`, `frameMs`, and `committedAtMs` into it) and the work inside that frame's bounds:
- the time React took to render it (`renderMs`);
- the stocks' layout reads (`widthReadMs`, `mountLayoutMs`) and insertion (`mountInsertMs`);
- the strong-effect ticket (`ticketMs`);
- the scene's rack draw and observer (`rackDrawMs`, `sceneObserverMs`).
- the first-layout check of the hold's stock places, after layout (`placeCheckMs`, from the PR 8b follow-up).

When the commit landed in a later frame, the frames before it are its `leadIn`.

`firstFrame` also says where the stocks came from (`stocks`: prepared during the hold, measured at the start, or none), along with `preparedStocks`. It gives the hold's own work for this pair (`holdPrepareMs`, `holdPrepares`). For the batch the crossing mounted, it says whether that batch had decoded before the start, was still pending, or failed (`holdDecode`, `holdDecodeFailures`, `decodedBeforeStart`). `remeasured` is true when the crossing's first layout found a mismatch with the hold's measurement (in the Rack's width, a frame's size, or a frame's place relative to the Rack) and measured the stocks again. After the first paint, each mounted plate's decode is counted as completed, failed or pending (`stockImages`, `decodeCompleted`, `decodeFailed`, `decodePending`), across every mount of the crossing; `decodeMounts` gives the same counts for each mount. `decodeWaitMs` is the longest completed wait; 0 means the plate had decoded by then. `stocks` reads none when a mount inserted no image. `placeCheckTotalMs` is the whole duration of the crossing's place checks, wherever they fell against the committing frame's bounds, and `placeChecks` counts them (0 when no prepared stocks were checked); `placeCheckMs` above keeps only the part inside that frame, so a check after its end reads 0 there.

Each swipe is split at the lift's own timestamp, and its drag up to that moment is in `beforeLift`, reported and not judged. Each entry in `governorStills` has `firstSecond`: the governor's samples, p95 and worst, and every frame over 17.5 ms with its time and whether a pointer was down.

**The pass for the fix.** Zero frames over 33.4 ms in every Shipping crossing of both Automatic runs. Layer off is the control. The Swipes and Hold runs record what lifts a swipe and a governor still; they do not decide the fix.
