# Performance thresholds (fixed before code — bible §8)

- 60 fps target desktop; 30 fps floor low-end mobile at DPR cap 1.5.
- Draw calls per frame ≤ 60 in the worst scene (background, ground strip ×10, ≤16 particles,
  hero, NPC, UI); no per-frame allocations in update/render paths.
- Asset budget: ≤ 24 MB total zip (living plates ≤ 4 MB each); largest single image ≤ 2 MB.
- Input: interact radius 90 px; touch zones thirds; all bindings physical key codes.
- Fixed timestep 60 Hz; accumulator clamped at 250 ms to survive tab stalls.
