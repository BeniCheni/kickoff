# PR 8 · iPhone sitting

Use the private bench URL in the builder’s handoff. Join the same Wi-Fi as the builder’s Mac and open the link in current Safari. The path ends in `/tests/harness/bench.html`. The bench uses the same Poster components and fixed snapshot week for two paths. Shipping uses the effects enabled in the online apps. Candidates also enables the richer crossings, part skies, opener burst and shelf effects. Record the iPhone model, iOS and Safari versions, and the Low Power Mode setting. Safari does not expose that setting to this page.

With Low Power Mode off and motion enabled, leave Shipping selected and run all five buttons. Then select Candidates and repeat all five scenarios. Keep Safari in front. A new button press starts a fresh Poster. Leave the phone untouched except for the five swipes.

| Button | What to do | Timing pass |
|---|---|---|
| Hold | Let the centre cover sit for 30 seconds. | p95 ≤17.5 ms |
| Automatic | Wait for five automatic crossings. The results appear after the fifth. | Each crossing has zero frames over 33.4 ms and at most three over 17.5 ms |
| Swipes | Swipe the centre cover horizontally five times. Let each settle before the next swipe. | Same per-crossing limits |
| Scroll | Let the page scroll through the first two part openers. | p95 ≤17.5 ms |
| Shelf | Leave the spines in view for 15 seconds. | p95 ≤17.5 ms |

If Safari went into the background, repeat the run. For a cold-connection reading, enable the phone’s network conditioner if available, record its profile, and open the bench in a fresh private tab. Read back font and image transfer bytes and the first frame at which the centre cover was decoded. A cached response can report zero transfer bytes.

After each run, copy or screenshot the result. Record the path, median, p95, worst, counts over 16.7, 17.5 and 33.4 ms, and frames with a canvas out of frames sampled. The shipping shelf is intentionally still. Keep all five individual results for each crossing run. If the governor chose the still, record that too. Repeat Hold with Low Power Mode on and record whether the still appeared. Report **Pass** or **Still** for each scenario. Record a governor fallback separately from a timing pass. A shipping Miss keeps that scenario at its designed still. A candidate Miss changes nothing that ships.
