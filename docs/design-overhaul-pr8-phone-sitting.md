# PR 8 · iPhone sitting

Use the private bench URL in the builder’s handoff. Join the same Wi-Fi as the builder’s Mac and open the link in current Safari. The path ends in `/tests/harness/bench.html`. The bench runs the production Poster against a fixed snapshot week. Record the iPhone model, iOS and Safari versions, and the Low Power Mode setting. Safari does not expose that setting to this page.

With Low Power Mode off and motion enabled, run each button once. Keep Safari in front. A new button press starts a fresh Poster. Leave the phone untouched except for the five swipes.

| Button | What to do | Proposed pass |
|---|---|---|
| Hold | Let the centre cover sit for 30 seconds. | p95 ≤16.7 ms |
| Automatic | Wait for five automatic crossings. The results appear after the fifth. | Each crossing has zero frames over 33.4 ms and at most three over 16.7 ms |
| Swipes | Swipe the centre cover horizontally five times. Let each settle before the next swipe. | Same per-crossing limits |
| Scroll | Let the page scroll through the first two part openers. | p95 ≤16.7 ms |
| Shelf | Leave the spines in view for 15 seconds. | Report p95 against 16.7 ms |

If Safari went into the background, repeat the run. For a cold-connection reading, enable the phone’s network conditioner if available, record its profile, and open the bench in a fresh private tab. Read back font and image transfer bytes and the first frame at which the centre cover was decoded. A cached response can report zero transfer bytes.

After each run, copy or screenshot the result. Read back the median, p95, worst, number over 16.7 ms, number over 33.4 ms, and whether decoration was sampled. Keep all five individual results for each crossing run. If the governor chose the still, record that too. Repeat Hold with Low Power Mode on and record whether the still appeared. Report **Pass** or **Still** for each scenario. A failed phone scenario keeps its designed still for shipping.
