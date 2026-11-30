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

After each run, save the result. Keep the path, median, p95, worst, counts over 16.7, 17.5 and 33.4 ms, canvas-frame count and all five crossing or swipe results. Each `longFrames` entry gives the one-based frame index, duration and time at the end of the frame in milliseconds from the observed start of the crossing. For Swipes, the time starts at lift. A negative time places the frame during the drag. `frameFromLift` is 1 for the first sample after lift.

Read `pass` for timing and `decoration` for what drew. The governor can still a region only from its first second. When it does, `decoration` reads “stilled by the governor” and `governorStills` gives the region and milliseconds from the run’s first sample. “Live” means the bench sampled decoration during the run. “Absent” means no decoration was sampled, as on Layer off or the shipping shelf. A later timing Miss keeps the decoration until Beni rules a Still. A candidate Miss changes nothing that ships.

## Re-sit

Keep motion enabled and Safari in front. Start with Low Power Mode off. Take a screenshot of **each of the nine results**, including the crossing details. Record the iPhone model and iOS version from Settings → General → About.

1. Run **Automatic** four times, in order — Layer off, Shipping, Layer off, Shipping. Let all five crossings finish each time.
2. Run **Swipes** four times in the same order — Layer off, Shipping, Layer off, Shipping. Make five horizontal swipes per run, letting the Rack settle after each lift.
3. Turn **Low Power Mode on**. Run **Hold** once on Shipping for 30 seconds. Record the power setting with the result.
