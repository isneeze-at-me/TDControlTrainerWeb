# TD Control Trainer Web

Independent, guided-only training for people learning TD Control. Proposed URL: https://tdtrainer.alsresources.org. No affiliation with Tobii Dynavox.

## First milestone
- Responsive chapter menu with the existing 11 chapter titles.
- Nine-page Off-Screen Menu, fourteen-page Dashboard, eighteen-page Quick Calibrate, nine-page Pause Gaze, twelve-page Device Sleep, twenty-six-page Keyboard, twenty-two-page Switcher, eleven-page Interaction Modes, fifty-one-page Interaction Menu Details, and twenty-seven-page Continuous Mode chapters, adapted from the Windows trainer.
- Guided progression, Previous, Menu and resume; completed chapters can be replayed.
- Optional spoken instructions using local browser voices only, and visible text if speech is unavailable.
- On-device progress and speech-preference storage (on by default, with an off switch); no analytics, account, external assets or backend.
- Independent, labeled visual training diagrams using the existing desktop trainer icon artwork; no real TD Control control APIs.

Chapter 11 is listed as Coming soon, not playable. Calibration demonstrations play automatically using the Windows trainer’s example order and timing, with a Pause/Play control and reduced-motion support. They use simulated examples, not live gaze or calibration measurements. Chapter 4 uses the desktop trainer’s exported Pause and StartGaze icons, one brief simulated pause indicator and a persistent orange line until gaze is resumed, followed by a battery-saving Helpful Tip. All nine Pause Gaze pages share one original silent local cat-video window, with no YouTube embed or external requests. Playback and its user-selected state persist across lesson transitions and stop when leaving the chapter or hiding the tab. Chapter 5 teaches the Sleep confirmation, simulated sleeping display and physical wake control, with safety guidance to cancel real-world practice. The trainer never changes actual gaze control or device power state. Chapter 6 includes guided typing, editing, shift/caps lock, scripted word predictions, alternate key layouts and contextual controls using the Windows trainer’s own four-row, twelve-column keyboard layout, separate practice document, and off-screen contextual controls. The source is `MainWindow.KeyboardLesson.cs` at desktop trainer commit `be898ba2e8426eb4f464521dc2dbf406e0efd906`. The web port reuses original icons, follows the 26-page desktop sequence and migrates older web keyboard checkpoints. Lesson selections and practice text stay in memory; the checkpoint stores the chapter/page and keyboard lesson revision. Chapter 7 ports the Windows trainer’s `MainWindow.SwitcherLesson.cs` 22-page sequence, 1280×720 design, foreground/background windows, Favorites/Open tabs, edit grid, picker and confirmation. The original Edit, CheckMark, Minus, Plus and Close vector artwork is reused. Like the desktop trainer, TD application tiles use text labels; the web uses local folder/browser symbols instead of Windows runtime shell icons. All app and favorite interactions are simulated and deterministic. No installed apps, processes, files or favorites are accessed. Chapter 8 ports `MainWindow.ModesLesson.cs`: six mode overview rows, the example Off-Screen Menu, and automatic Interaction Menu, Continuous, Repeat Click, Drawing and Gamepad demonstrations. Original BAML vector artwork is retained. Continuous Mode uses a twelve-second introductory loop with two single Left Click selections. Changing actions and Adjust Target are deferred to the later detailed Continuous Mode chapter. The other examples retain their twelve-second source loops. The browser uses stable diagram nodes at a bounded 12.5 Hz update rate, pausing on hidden tabs, navigation, explicit Pause or reduced-motion preference; first-loop captions use local speech only. Overlays remains informational as in the Windows trainer. No actual gaze, drawing, controller or overlay inputs are sent. Chapter 9 follows MainWindow.InteractionDetails.cs (desktop source blob 2f75c1e8fc6aca2fa5c29e8bbfb1208dfe63de1e): 51 pages including four animated introductions, twelve button reviews, guided clicks, fixed-anchor scrolling, a reading demonstration, drag and drop, precise target adjustment, canceling and real-device practice. Magnification uses only cloned simulated DOM, never the user’s screen. Scroll arrows and gaze markers are explanatory trainer graphics. The original Drop vector is extracted from the same verified resource dictionary. Chapter 10 adapts the desktop trainer’s 21-page MainWindow.ContinuousLesson.cs lesson and adds six guided Adjust Target pages based on the documented Continuous Mode feature. The local simulated file window demonstrates selecting and changing actions, magnifying a target against a blurred background, Click on Fixation, and exiting the mode. Native Tobii gaze tracking and Windows voice parity are not implemented. Real TD Control can be used to click the browser controls; physical-device validation remains required. Browser speech availability depends on the platform and browser.

## Run locally
Serve only `public/`:
```sh
python -m http.server 8000 --bind 127.0.0.1 --directory public
```
Open http://127.0.0.1:8000. Do not open by double-clicking HTML if you need reliable localStorage.

## Hostinger deployment
Create `tdtrainer.alsresources.org` as an independent PHP/HTML website on Hostinger, configure HTTPS, and connect the GitHub repository in Advanced → Git. Select branch `main`, source directory `public/`, and the subdomain's own root directory `public_html`. Enable automatic deployments. Authorize only this repository if GitHub prompts for access. Do not use the parent WordPress site's document root. No WordPress, server application or database is needed. For manual deployment, upload only the contents of `public/`, including `.htaccess` if supported. Review the standalone privacy notice at `public/privacy.html` and the maintainer audit in `docs/PRIVACY_ACCESSIBILITY_AUDIT.md`. Confirm the actual hosting/CDN settings, log retention and transfer arrangements, and verify security headers against the live host.

## Development
Keep this project separate from the desktop repository. Use a Test branch for future development and merge to main after review. Migrate each chapter in sequence, keeping source lesson instructions and original illustrative visuals, and verify each exercise with real TD Control.



## Accessibility validation
The public Accessibility page explains operation, supported devices, feedback and known testing limitations. Review the maintainer audit before making a conformance claim.

Run unit tests and browser tests from the repository root (the browser is a development-only dependency):
```sh
node --test tests/*.test.cjs
python -m pip install playwright
python -m playwright install chromium
python tests/browser_test.py
```
The browser test uses Playwright's installed Chromium by default. Set the optional `CHROMIUM` environment variable to an existing Chromium executable if preferred. On Windows, also test manually in Edge and Chrome using the checklist in the audit.

## Performance profiling
See [CPU and RAM efficiency audit](docs/CPU_MEMORY_EFFICIENCY_AUDIT.md) for measured source sizes, structural counts, prioritized improvements and measurement limits.

```sh
node tools/profile_structure.cjs 100
```

For actual Chromium or Edge RAM/CPU samples, run the development-only browser profiler. It uses a fresh browser profile and local loopback server, not production tracking.

```sh
python -m pip install playwright psutil
python tools/profile_browser.py --channel msedge --headed --cycles 20 --idle 30 --speech
```
