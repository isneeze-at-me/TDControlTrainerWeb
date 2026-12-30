# TD Control Trainer Web — CPU and RAM efficiency review

**Date:** December 30, 2026  
**Scope:** Test branch at baseline commit `b3956d8360ac71e1a3a81486f5e9da5add9e5683`, Chapters 1 and 2, menu, privacy and accessibility pages. Focus on sustained use with Windows eye gaze, particularly a Surface Pro. This is a review, not a runtime optimization patch.

## Executive assessment

The design is lightweight: static HTML, plain JavaScript, CSS, small vector assets, and optional browser-native local speech. There is no framework, video, WebGL, canvas animation, background polling, account service, runtime AI, Web Worker, or remote speech API. The source has no continuous timer or animation-frame loop. Outside narration, a stationary lesson should do very little application work. That expectation must be measured in a real browser before claiming a CPU percentage.

The biggest opportunity is not startup size. It is the amount of short-lived DOM/layout work repeated when moving to the next page. The app rebuilds the entire lesson, including every chapter's hidden sizing panels, and creates both normal and narrow-layout versions of the simulated controls. This is acceptable for the current 9- and 14-page chapters, but it scales poorly as larger chapters are added. Avoid trading away the stable button positions, adaptive text sizing, keyboard focus, or real-eye-gaze training design in pursuit of smaller allocations.

**No confirmed unbounded memory leak was found in the source or mock-DOM stress test.** That does not establish that Chrome/Edge, layout observers, local voice services, or graphics resources have no real leaks. Actual process RAM, CPU, GPU usage and input latency remain unmeasured: this editing environment has no runnable Chromium binary.

## 1. Startup and downloads — measured source size

Bytes (1 KiB = 1,024 bytes); gzip column is calculated locally, not a measurement of Hostinger's compression or cache configuration.

| Resource | Raw bytes | Estimated gzip bytes |
|---|---:|---:|
| Main page HTML | 2,267 | 959 |
| Runtime JavaScript (app.js) | 24,831 | 7,531 |
| Lesson data (lessons.js) | 7,196 | 2,465 |
| CSS | 28,485 | 7,701 |
| Four first-menu external SVG icons | 4,234 | 1,361 |
| **Expected initial page resources** | **67,013 (~65.4 KiB)** | **20,017 (~19.5 KiB)** |
| All 15 external SVG assets | 17,485 | 6,806 |
| **All client files, including privacy/help pages** | **99,082 (~96.8 KiB)** | **32,589 (~31.8 KiB)** |

The first chapter-menu view has eight cards, four with external SVG resources and four with data-URI icons generated from JavaScript. The first visit should normally request the HTML, stylesheet, two scripts, and four local icon files: eight known resources, excluding any browser-generated favicon request, host redirects or injected infrastructure. SVG data and lesson text are tiny. The privacy/accessibility pages are separate HTML documents and their code is not included in the main-page load.

File size is not browser RAM. Parsed DOM nodes, JS objects, styles, font engine, browser processes, rasterized surfaces and OS speech consume additional memory. Gzip estimates are download estimates, not resident memory numbers. At the current project size, introducing a framework, bundled runtime or compression library would be counterproductive.

## 2. Quantitative source instrumentation

Ran `node tools/profile_structure.cjs 100` against unmodified production source. The script uses a small instrumented fake DOM and fake local voice: counts actual JavaScript calls and element creations, not native browser allocations, paint, rasterization, OS memory, or real CPU. It activates both chapters, then replays both 100 times while counting calls. Storage is an in-memory Map for the structural count. The initial chapter menu and all 23 playable pages were exercised without using the alternative narrow-layout buttons.

| Measured structural quantity | Chapter 1 (9 pages) | Chapter 2 (14 pages) |
|---|---:|---:|
| Elements created during lesson renders | 916 | 1,837 |
| Elements created per screen (range) | 72–110 | 92–140 |
| Hidden instruction elements allocated across the chapter | 232 | 637 |
| Hidden responsive elements allocated across the chapter | 134 | 343 |
| Observed layout targets per screen | 12 | 17 |
| Synchronous geometry calls (per screen) | 4 | 4 |
| Synchronous size-property reads (per screen) | 12 | 12 |
| Storage writes entering/navigating pages | 9 | 14 |
| Voice list calls with a preferred English-US voice available | 9 | 14 |

One full traversal creates **2,753 lesson elements**, of which **1,346 (48.9%)** are hidden measurement or hidden responsive elements in the standard layout. Menu returns add another 114 created elements. On a typical highlighted Chapter 2 dashboard page, 140 elements are created, including 46 hidden instruction elements and 31 hidden responsive elements (55%). These include descendants, exclude text nodes/pseudo-elements, and are per render, not concurrent across every lesson.

### Stress results: 100 complete replays (2,300 lesson screens)

| Operation | Count |
|---|---:|
| Created elements (including menu returns) | 286,700 |
| Per-element event listener registrations | 12,900 |
| Geometry reads | 9,200 |
| Size-property reads | 27,600 |
| ResizeObserver instances created / disconnected | 2,300 / 2,300 |
| Total observer target registrations | 34,600 |
| Local-storage reads / writes | 2,500 / 2,500 |
| Voice list calls / fake speech starts | 2,300 / 2,300 |
| Fake speech cancellations | 2,500 |
| Active window listeners registered | 5 |

The menu had 57 dynamically created elements before and after the stress run. There were zero active layout observers or observed targets when the menu was restored; the maximum concurrent observation count was 17. The final serialized progress value was just 50 UTF-8 bytes. This supports correct lifecycle cleanup in the source, not a guarantee about garbage collection, detached browser nodes or native resource lifetime. Mock execution time is deliberately not used as a Surface Pro CPU benchmark.

## 3. Findings and prioritized recommendations

### High implementation priority: reduce repeated DOM work before adding long chapters

**Current:** `renderLesson()` replaces main's children every time. It creates a fresh layout, five-button navigation, progress indicator, visible lesson text, all hidden measurement panels, and a fresh simulator. Every Chapter 2 dashboard review page recreates ten icons, their labels, list and the responsive tool list despite only one highlight changing.

**Why it matters:** rebuilding releases the earlier tree for GC rather than growing it indefinitely, but causes allocations, event handler creation, style resolution, layout and repaint. Rapid Previous/Next/restart operation or longer chapters will amplify short CPU spikes. Retaining all complete lesson DOM trees as a cache would be the wrong fix: it would raise long-term RAM.

**Recommendation:**
- Keep one mounted lesson shell while inside a chapter. Update current heading/text, warning icon, action gating, progress bar and accessible names in place. Keep focus on the correct heading when navigation occurs; do not let old action handlers advance the new page.
- Keep one mounted measurement set for the chapter; hidden panels intentionally stabilize the instruction and simulator geometry, including after changes to text spacing. Avoid rebuilding it on each page. Do not simply measure the longest string by character count: wrapping, warning icons and instruction lines invalidate that shortcut.
- Reuse the review simulator for runs with the same layout. For Chapter 2, update only the highlighted class, label and accessibility text. Keep the wallpaper/taskbar and icons mounted for adjacent Chapter 1 scenes when practical.
- Dispose of the chapter-specific view, listeners and observers on Menu or chapter change. Keep only the currently active chapter's DOM. Re-test stable target positions at all normal and zoomed viewports, progress/resume, narration, and accessibility state.

**Scaling:** the sizing panels currently grow approximately linearly with chapter page count *per render*, so rendering a complete chapter incurs roughly quadratic measurement-panel construction. For illustration, a 50-page chapter with three elements per hidden panel would create about 7,350 hidden panel elements over a full replay (50 × 49 × 3), before warnings or extra instruction lines. C2 currently creates 637 hidden instruction elements over 14 screens. This is an avoidable scaling cost, though the present small chapters are not proven to be slow.

### High implementation priority: build the responsive alternatives only when needed

**Current:** `renderScene()` adds a second labeled icon list to regular menu/dashboard review screens and adds a separate large button on action screens, even in fixed layout. CSS hides those elements until the scrolling layout is active. Display-none nodes do not participate in ordinary layout or paint, but still use DOM objects, carry attributes and may trigger image resource preparation. Rebuilding the hidden alternatives accounts for 477 element creations per traversal, including 31 on each dashboard review page.

**Recommendation:** initialize responsive alternatives lazily on first entry into scroll layout. Reuse/update the list and actions for subsequent steps when scrolling is required. If the user zooms or increases text size during the lesson, create the alternate controls on demand without interrupting navigation or losing focus. Do not remove their functionality; they are important accessible alternatives. Up to 477 hidden element creations could be avoided during a normal-layout traversal, before considering other changes.

### Medium: minimize resize work and layout reads

**Current:** each page creates a ResizeObserver for the coach, copy, controls and every measured text panel. It reads four geometry rectangles and up to twelve size properties in the initial synchronous layout check; actual browser observer callbacks can add reads, particularly after attachment or user style changes. The window resize listener checks synchronously for each delivered resize. It exits once scroll layout is active, and observers disconnect on render or menu return, which is good.

**Recommendation:** reuse one chapter-level observer tied to the retained shell and measurement panels. Keep content-driven overflow detection for text spacing and font settings. Coalesce a burst of real resize events into one frame-based check (one requested frame per burst, not an always-running frame loop). Group layout measurements before making class changes. Cancel any pending frame on menu/exit. This reduces churn without losing readable reflow or stable navigation geometry.

### Medium, device-dependent: graphics and hover repainting

**Current:** there is no continuous animation, Canvas/WebGL, video or animated background, and there are no mousemove/pointermove handlers. The simulated wallpaper uses several gradients and a broad inset glow; shortcuts have drop shadows; highlights have layered blur/glow. The CSS has a 150 ms background/border transition on buttons and respects reduced motion. These are bounded, static effects. High-DPI rendering can cost more GPU memory, especially where large layers are redrawn on each step. For scale only, a single 2880 × 1920 RGBA surface would contain approximately 21.1 MiB of pixel data before any tiling, compression or additional buffers; this is not a measurement of the trainer or actual GPU allocation.

**Recommendation:** reuse the existing visual tree where possible before changing design. Measure raster/compositor performance at the Surface Pro's actual resolution and Windows display scale. If frequent eye-gaze-driven hover transitions cause sustained repainting, consider disabling hover transitions for training controls or following reduced-motion preferences more fully. Only simplify wallpaper shadows or glows if real profiling shows a material benefit. Preserve the blue/yellow circles and high-contrast cues.

### Medium, especially for battery: local speech

**Current:** the trainer sends only public lesson text to a browser-reported local English voice; no remote speech synthesis or audio buffers are retained in application code. It cancels old speech before starting a new utterance and cancels on Menu/pagehide. Every narration calls `getVoices()`, potentially twice when there is no preferred English-US local voice. Speak Off suppresses utterance creation. Local voices may still consume CPU/RAM in Edge, Windows speech services or another native process.

**Recommendation:** obtain the voice list once per narration, then select the preferred voice from that list. Later consider caching the selected local voice with invalidation on the `voiceschanged` event. Retain the local-only constraint and Escape-to-stop function. Avoid polling for voices or retaining generated audio. Profile separately with Speak On/Off; browser CPU does not include every Windows voice engine or TD Control process. Do not assume speech is free or change the user's default setting just for a benchmark.

### Low: storage, menu, CSS and data size

- **Storage:** `localStorage` accesses are synchronous. Approximately 25 reads/writes per complete replay (23 pages and two completion saves) occur with saving enabled. Values are normally tiny (50 bytes after both chapters complete). Immediate writes protect resume data; eliminating duplicate serialized state writes is reasonable if cross-tab withdrawal/reset still works and changes are saved immediately. Do not introduce asynchronous periodic flushes solely for this amount of data. Defensively cap/validate abnormal legacy storage on read if future data structures grow.
- **Menu:** cards and encoded inline icon URLs are rebuilt when returning or paginating. The menu only has up to eight cards; this is negligible. Caching tiny icon URL strings is optional, not a priority.
- **CSS:** accumulated overrides and container queries contribute some style-resolution work. At 28.5 KB raw / 7.7 KB estimated gzip, CSS size is not a meaningful startup bottleneck. Consolidate redundant declarations only with visual regression tests. The `:has()` selectors and container sizes should be measured, not removed blindly; they support responsive lesson geometry.
- **Assets/data:** all external SVGs together are only 17.5 KB raw. Lesson data is just 7.2 KB. Browser asset reuse is generally expected, but actual cache/revalidation behavior on Hostinger is unverified. Avoid rasterizing these small vectors into large images, base64-encoding every external icon, or adding heavy dependencies. When later chapters become much larger, consider lazy loading chapter-specific data/large assets, not premature code splitting.

## 4. Memory lifecycle assessment

| Area | Source observation |
|---|---|
| Existing page DOM | Replaced rather than appended. No history of every lesson DOM or detached node is intentionally retained. |
| Layout observers | Disconnected on each render and menu return. Mock run confirmed balanced creation/disconnect; real browser detached-tree retention is unverified. |
| Event handlers | Element-level handlers live on the current DOM. Five global window handlers are registered at boot, not on every render. No periodic timers. |
| Speech | One utterance per narrated step; old speech canceled and stale error callbacks guarded by a version counter. Browser/OS speech retention unknown. |
| Progress | One current checkpoint and completed chapter IDs, small bounded normal state. No recorded gaze history, recordings or large user buffers. |
| Graphics | Static CSS and 15 small vectors. Actual decoded-image cache, compositor surfaces and GPU process RAM not measured. |
| Other tabs | The trainer does not poll when idle. It cancels narration on navigation/pagehide; a merely backgrounded tab may finish its current narration. Do not change that behavior without an explicit preference. |

A browser's committed memory can remain high after allocations are freed because allocators keep arenas, caches and GPU resources for reuse. Compare post-GC heap, DOM counts and longer-term trends across repeated loops instead of treating one working-set reading as a leak.

## 5. Real Surface Pro profiling plan (included tool)

Use the non-production `tools/profile_browser.py` utility. It starts a loopback-only development server, launches a fresh browser profile, exercises the two chapters, and writes a local JSON report if requested. It does not use the user's existing profile, upload data, introduce production dependencies or change actual TD Control settings.

From the repository root on Windows:

```powershell
python -m pip install playwright psutil
python tools/profile_browser.py --channel msedge --headed --cycles 20 --idle 30 --speech --output performance.json
```

Replace `msedge` with `chrome` for Chrome. For a Playwright-installed Chromium, run `python -m playwright install chromium` and omit `--channel`. Adjust `--width`, `--height` and `--dpr` to approximate the actual CSS viewport and display density. `--speech` samples narration only if a reported local English voice is available. The default test isolates browser application costs; do a separate manual run with TD Control and any other accessibility software running normally.

The profiler measures cold navigation, idle main menu, idle dashboard with narration off, replay workload, optional speech, JS heap and DOM counters before/after explicitly requested garbage collection, renderer task/script/layout durations, and browser process CPU time. Optional psutil reports summed RSS and private memory where available; RSS can double count shared pages. CPU percentages are one-core-equivalent and may exceed 100% under multicore work; short-lived processes can undercount CPU. The timing of a synthetic click and two animation frames is not actual eye-gaze dwell or input-to-display latency. Browser GPU dedicated/shared memory and Windows speech/TD Control CPU need separate observation in Task Manager. The tool has passed Python syntax and argument parsing; the browser run could not launch here due to the missing browser binary.

### Suggested comparison criteria, not measured claims

1. Use the same device, browser version, browser window size, zoom, display scale, power mode, and speech setting before/after each optimization. Run both AC and battery tests if relevant.
2. After warmup, compare 30–60 seconds of main-menu and review-page idle with speech off. Goal: renderer task duration well below 1% of elapsed time; no recurring application timers. Browser baseline/GPU service activity may be higher.
3. Record median/p95 synchronous handler time and animation-frame proxy over at least 20 full replays. Aim for p95 handler work below one refresh interval (16.7 ms at 60 Hz); measure rather than assume the actual display rate.
4. Compare post-GC heap, DOM nodes, event listeners and process private memory from the same completed-menu state before/after replays. Look for consistent upward trends over multiple cycles, not transient peaks or allocator caching. Include both average and peak process memory.
5. Compare Speak On/Off separately, especially with the actual Windows local voice and TD Control running. In Windows Task Manager use per-process CPU and memory plus GPU columns; isolate the browser's process group from the TD Control/voice service processes before interpreting the numbers.
6. Re-run all accessibility and geometry tests after each refactor. Stable simulation size, large targets, accurate icons, progression, current chapter/page descriptions and hidden-panel suppression are acceptance requirements.

## Recommendation

Prioritize lazy responsive DOM and chapter-level reuse of the lesson shell, measurement panels and simulator. Next, consolidate observed layout work. Treat voice caching and duplicate save suppression as smaller improvements. Leave gradients, compression, file splitting and other micro-optimizations until a real Windows profile shows a measurable need. The best near-term goal is fewer allocations per action and a stable retained-memory plateau; there is no evidence that this trainer needs a heavyweight architecture or a visual downgrade.

**Verification:** 27 existing unit/static tests passed. Structural profiling exercised 2,300 lesson views and balanced observer cleanup. Browser executable was unavailable, so actual RAM/CPU/GPU percentages, heap trends and Windows hardware efficiency remain open.

## 6. Optimization stage 1: reusable chapter layout (Test)

Implemented chapter-lifetime reuse of the lesson shell, five navigation buttons, progress indicator, instruction sizing panels, and layout observer. Consecutive review pages reuse the mounted Off-Screen Menu or Dashboard diagram and update just the highlighted tool, visual cue and accessible names. Scenes are replaced when the required interaction/structure changes. The active page gets a fresh heading for screen-reader focus, and its sizing panel is temporarily detached while the other sizing panels remain mounted. The current chapter's small additional cached panel is disposed with the rest of the view on returning to the menu; full lesson DOM trees are not retained across chapters. The scroll fallback stays stable throughout the current chapter and can return to fixed layout on a viewport resize. Stale action callbacks from discarded scenes cannot advance the new page.

### Measured before/after structural comparison

Same `node tools/profile_structure.cjs 100` workload: 100 complete replays / 2,300 lesson screens, including menu returns where indicated. Mock DOM measurements only, not actual RAM or CPU percentages.

| Metric | Original | Reuse | Reduction |
|---|---:|---:|---:|
| All element creations (100 replays) | 286,700 | 58,600 | 79.6% |
| Lesson element creations per full traversal | 2,753 | 472 | 82.9% |
| Chapter 1 lesson element creations | 916 | 190 | 79.3% |
| Chapter 2 lesson element creations | 1,837 | 282 | 84.6% |
| Element listener registrations | 12,900 | 2,400 | 81.4% |
| ResizeObserver creations/disconnects | 2,300 / 2,300 | 200 / 200 | 91.3% fewer |
| Observation registrations | 34,600 | 3,100 | 91.0% fewer |
| Geometry reads | 9,200 | 9,200 | Unchanged |
| Size-property reads | 27,600 | 27,600 | Unchanged |
| Progress storage writes | 2,500 | 2,500 | Unchanged |

The steady menu returned to 57 elements with zero active observers after the stress run. Peak observer targets per chapter increase by one (17 to 18 for Chapter 2) because the reusable current panel and detached measurement panel are both tracked. This is a small bounded retention tradeoff, not an unbounded cache. The same-scene review transitions now create just a few new elements (typically the active heading and paragraph). The 29 automated tests pass, including shell and icon identity, backward navigation, stale action rejection, focus and warning semantics.

This change targets **allocation and observer churn**, not a measured reduction in actual RAM or CPU. Geometry reads, storage and speech calls are intentionally unchanged at this stage. The existing hidden responsive alternatives are still rendered, and visual layout, real hardware and actual browser memory measurements remain to be verified; the local browser test could not launch because Chromium is unavailable. Next stage: lazily create responsive alternatives only when reflow is required, followed by coalescing resize work after verification.

## Speech compatibility and efficiency update (Test)

The narration engine now queries the local voice list once when needed, prioritizes local American English and falls back only to other local English voices. The selected voice is cached in page memory when the browser supports voice-list change events. A single `voiceschanged` listener invalidates the cache, and retries only a still-pending narration for the current lesson. No remote voice, polling, added service, persistent voice data, or duplicated speech on a voice-list-change event is used. Older engines without confirmed event support recheck the list per lesson. Escape, Speak Off, moving to a different lesson, Menu and pagehide cancel pending speech. Errors cause written instructions to remain available and invalidate the cache for the next attempt.

In the modern-browser mock, two warmup chapters needed one initial voice list call, and the 100-replay / 2,300-lesson stress workload made zero further list calls while starting 2,300 fake utterances. The previous equivalent workload made 2,300 list calls. Real browser availability and CPU savings are platform-dependent and are not verified by this structural benchmark. All 34 unit/static tests passed, including late list population, voice selection, cache invalidation, missing and unsupported voice APIs, errors and cancellation. Windows, macOS and Linux speech behavior still requires testing with actual local voices.


## Chapter 3 autoplay (Test)

The calibration demonstrations intentionally introduce animation, superseding the earlier no-timer description for these lesson pages only. The source Windows trainer cycles simulated eye positions every three seconds with an 800 ms eased transition and test gaze indicators every two seconds. The web trainer uses the same example order and timing, native CSS transitions, and one scheduled next-pose callback (plus a short settling-caption callback for moving poses). It does not run a frame-by-frame JavaScript loop, capture gaze input, decode video, or download media. The original dashboard/calibration icon exports remain in use; the desktop trainer's calibration diagrams are drawn with simple circles, distance gradients and arrows rather than image files.

Motion pauses on request or when the tab is hidden and all pending callbacks are canceled when leaving the scene or page. The reduced-motion setting starts playback paused. The structural stress profile still returns to its initial menu node and observer counts after 100 replays of all three chapters. Tests cover exact cycle order, pause/resume, visibility, cleanup and reduced motion; actual browser RAM/CPU and rendered fidelity still require device testing.


## Chapter 4 local video example (Test)

The passive-viewing lesson now contains a 480 × 270, 12 FPS, muted 1.92-second local H.264 loop and a small WebP poster. The single media element remains mounted throughout the eight Pause Gaze pages, keeps its playback state across page changes, pauses when the tab is hidden, and is unloaded on leaving the chapter. Reduced-motion starts paused; a large Pause/Play alternative is available in reflow. No third-party video player, network SDK, audio channel or JS playback polling is used. Actual decode CPU and RAM still require browser measurement.
