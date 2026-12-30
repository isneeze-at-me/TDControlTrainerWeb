# TD Control Trainer: Privacy, GDPR and Accessibility Audit

**Date:** December 30, 2026  
**Scope:** TD Control Trainer Web, https://tdtrainer.alsresources.org/; deployed Chapters 1 and 2, chapter menu, navigation, privacy interface, source, local storage and hosting configuration.  
**Audited baseline:** `main` and `Test` at `6958cf07965b2fea71226f169a7cb3a85fdef175`. The revised notice and privacy reset control are development changes on Test.

This is a technical audit and implementation review, not certification or legal advice. WCAG conformance requires testing all pages, states, supported devices and complete processes; GDPR compliance requires knowing the controller's actual processing and practices.

## 1. Verified observations

- The live website rendered on a Chromium browser at 1363 × 936 CSS pixels. The deployed stylesheet and script URLs matched the baseline. Only the expected local script and stylesheet references were visible; no embedded frames or forms were present.
- The current site source is a static application: HTML, CSS, locally hosted JavaScript and SVG artwork. There is no application server API, database, account, analytics library, tracker, ad network, request submission, embedded font or cloud speech API.
- Persistent storage is on by default with an off switch in the trainer header. `td-control-trainer-storage-choice-v1` records the choice and `td-control-trainer-web-v1` stores speech preference, one chapter/page checkpoint and completed chapter identifiers. The app does not read stored progress while saving is off, and it does not transmit these values. Without saving, progress remains in memory for the current visit. No automatic expiration is implemented. Blocking storage does not stop training.
- The app checks the reported user agent, platform and touch-point count only to show a mobile-device notice. It does not generate device identifiers, record gaze or interact with real TD Control APIs. No microphone, camera or geolocation calls are used.
- Speech is enabled by default. Only English voices with `localService === true` are selected; no remote-voice fallback or text-to-speech vendor request exists in the code. Actual browser/OS service activity is outside the app's control.
- Repository Apache configuration requests `nosniff`, `no-referrer`, frame blocking, camera/microphone/geolocation denial and a restrictive CSP with no application network connections. It permits same-origin resources and data-URI images, and inline styles (needed for dynamic progress). The fallback root rewrite rules deny hidden files and map application files to `public/`. These are **source configuration findings**, not proof that all headers are set in production.
- Live accessibility tree: named chapter cards, real buttons, a page heading, labeled simulation controls and progress indicator were present. In Chapter 2, the first and second simulation actions were exposed as actionable buttons; Next was disabled until the action. After advancing, focus moved to the new heading. Tab then moved to Previous and Next; keyboard Enter advanced the page. Hidden measurement panels were not exposed in the observed tree.
- The original Privacy dialog opened with focus on Close and returned focus to Privacy when closed. The revised policy is a directly linked, standalone page usable without JavaScript for reading.

## 2. Data processing inventory and gaps

| Data / feature | Destination | Retention / risk |
|---|---|---|
| Speech setting, checkpoint, completed chapters | Current browser origin only | No application expiration; may be read by other people sharing that browser profile. Clear through privacy page or browser site-data settings. |
| IP, request time, requested path, browser identifier, response status, approximate country | Hostinger and applicable hosting/security infrastructure | Hostinger publishes up to 7 days for standard access logs. Account-level configuration, extra security logs, CDN, copies/export and transfer location are not verified. |
| Browser/device capability check | Browser memory; ordinary UA also accompanies HTTP requests | No separate collection or transmission by the app. |
| Public trainer instruction text | Browser's reported local speech voice | Not entered by user; no remote voice fallback in code. No guarantee about unrelated OS/background service traffic. |
| Voluntary privacy email | Project operator and mail provider | Email retention and provider settings must be established; only request handling and applicable obligations should justify keeping it. No form on trainer. |
| Cookies | No cookies set by trainer source | Live response Set-Cookie headers and cookies scoped to alsresources.org not inspected. Parent-domain cookies may be sent with subdomain requests. CDN or security services may operate independently. |
| GitHub source and assets | GitHub (development) | No end-user lesson data uploaded by the site. |

Visiting an ALS-related training site can reveal an interest in assistive technology and potentially permit sensitive inferences. Do not infer or record a diagnosis, link traffic to profiles, or use logs for marketing. Minimize technical log access and retention. Hosting technical records may be personal data even when no accounts or analytics exist.

### GDPR / ePrivacy

GDPR territorial applicability depends on establishment, targeting and monitoring under Article 3, not mere technical accessibility from Europe. If applicable, the operator must document lawful bases, Article 13 disclosures, processor arrangements, security, retention, data-subject requests and international transfers. For essential technical hosting/security processing, legitimate interests is a plausible basis subject to documenting necessity and balancing; rights-request handling may be a legal obligation. Confirm with the controller.

Article 5(3) of the ePrivacy Directive and national implementations apply to terminal storage/access, not just cookies. Automatic persistent local-storage progress and speech preference should not be assumed exempt solely because it is local or non-advertising. A stronger approach is a clearly explained opt-in **Remember my progress and speech preference on this device**, with a session-only alternative and ability to withdraw. Do not require tracking consent as a condition of training. No broad advertising-consent banner is necessary for the app's verified features if all storage is appropriately exempt or voluntarily enabled, but confirm the hosting infrastructure. The current design uses default-on saving at the project owner’s request, not the recommended opt-in. The storage-access legal basis or applicable exemption should be verified before claiming compliance.

### Revisions in Test

- A directly accessible static privacy page with scope, operator/contact, storage key and contents, retention, hosting information, local voice behavior, device checks, recipients and international transfer uncertainty, rights and security.
- Built-in clear-local-data action with an explicit confirmation, cancellation, status announcement and blocked-storage fallback, plus back/forward-cache recovery to avoid restoring deleted progress; removes saved progress and stores the off preference, does not read data until the user confirms, and does not remove unrelated storage or hosting records.
- The notice does not promise “100% offline,” “zero personal data,” “no cookies anywhere,” or “GDPR compliant.” It explicitly identifies facts that need confirmation.
- Existing lesson layout, speech default and learning content are unchanged. The menu header offers a saving control, on by default.

### Controller/hosting checklist before claiming full compliance

1. In Hostinger hPanel, verify the hosting data center, applicable entity/contract, DPA and sub-processors; confirm whether a CDN, WAF, access/error logs or analytics are active and where processing occurs.
2. Confirm access-log categories, actual retention, any downloads/exports/backups and retention for security records. Restrict access, avoid exports where unnecessary, define deletion rules.
3. In a clean browser, use developer tools Network and Application to check every request, response headers and cookies; inspect parent-domain cookies and whether any are delivered to the subdomain. Verify HTTPS redirect, CSP, Permissions-Policy, Referrer-Policy, HSTS strategy and denial of non-public files. Avoid asserting production protections based solely on .htaccess.
4. Confirm the project controller identity and public contact, EU/UK scope, transfer safeguards, legal basis/balancing test, any required representative, email retention and rights response process (generally within a month under GDPR, subject to exceptions). Record a privacy inventory and procedure.
5. Verify whether default-on functional progress storage qualifies for an applicable storage-access exception; otherwise use a genuine opt-in before saving.
6. Keep the privacy notice aligned with features and documented actual practices. Do not add analytics, cloud voices or trackers without reviewing notice and applicable consent requirements.

## 3. Accessibility: WCAG 2.2 A/AA and ADA

DOJ's ADA website guidance covers state/local government and businesses open to the public; the legal applicability of Title III to this specific independent website is fact-dependent. The Title II rule's WCAG 2.1 AA standard is not automatically a private-site legal obligation. WCAG 2.2 AA is the appropriate technical goal, but neither code review nor an automated test proves compliance.

### Strengths observed

- English document language, meaningful title, semantic main, nav, headings; skip link; visible text accompanying instructions and non-visual names for actionable icons.
- Native button keyboard operation, disabled gating, previous and restart, no time limits or drag-only tasks, clear lesson structure and progress attribute text, visible focus styles.
- Locally optional audio has a Speak control; all coaching appears in text. No autoplay on initial menu, no flashing or continuous animations in normal training.
- The main menu and lesson navigation buttons are large at the tested desktop size (lesson nav measured approximately 261 × 54 CSS pixels).
- At 1363 × 936 the tested Dashboard labels were about 15 CSS pixels with no overflow in measured elements. Dashboard controls are noninteractive review illustrations except the opening action.
- Warning meaning is also explained in the text. The icon is aria-hidden; no redundant spoken prefix.
- The new privacy page is semantic, readable without scripting, vertically scrollable and has accessible confirmation controls.

### Prioritized findings / improvements (not automatic conformance assertions)

| Priority | SC | Finding | Recommended fix |
|---|---|---|---|
| High | 1.4.3 Contrast (Minimum) | **Confirmed CSS contrast issue**: normal white on primary button hover #187be3 is 4.22:1, below 4.5:1 for typical 15–16px text. Normal #0969cd is 5.37:1. | Darken the hover blue to #116bcb (~5.26:1). **Resolved on Test:** global primary hover now uses #116bcb, including privacy actions. |
| High | 1.4.4 Resize Text, 1.4.10 Reflow, 1.4.12 Text Spacing, 2.4.11 Focus Not Obscured | Fixed viewport-height lesson shell, size-constrained coach/scene, nowrap simulation labels and hidden longest-page layout create a clipping/overlap risk at 200–400% zoom, text spacing overrides or 320px-wide view. Existing tests do not establish these criteria at all sizes. | **Implemented on Test:** switch to vertically scrolling, auto-height instructions and wrapping controls when the viewport is narrow/short or content exceeds the workspace. Text sizes respect relative units; chapter cards grow to fit content. Large equivalent practice buttons and readable tool lists appear in the scrolling layout. Browser tests for narrow widths and size/spacing overrides are included; actual browser zoom and assistive-technology verification remain pending. |
| High | 1.4.2 Audio Control | Default narration may compete with screen readers; Speak: Off stops it, but navigation places this control last in the lesson. | **Implemented on Test:** Speak stays on by default as established in the trainer. The existing button stops narration immediately, and Escape during lessons turns it off without navigating away. Shortcut description is exposed to assistive technology. No screen-reader detection; verify simultaneous screen reader/narration behavior on Windows. |
| High | 2.5.8 Target Size (Minimum) | Action controls inside a proportionally scaled simulator shrink with its width. The circular Dashboard action needs checking on every supported size; small labels and visual targets are difficult for eye-gaze. The minimum is generally 24×24 CSS px with exceptions; larger 44–56px targets are strongly preferred here. | **Implemented on Test:** transparent 44 CSS px hit extensions for both practice controls in fixed layout, without scaling the artwork. Narrow or cramped simulations use the existing large equivalent buttons (56 CSS px minimum height). Review icons remain noninteractive. Browser hit-testing and eye-gaze verification remain pending. |
| Medium | 1.4.1 Use of Color, 1.3.1 Info and Relationships | Yellow vs blue communicates selection/review. Instructions, Next gating and accessible labels also convey some of this, but the visual distinction relies heavily on color. | **Implemented on Test:** context-specific Select/Review text in both simulations, preserved matching blue/yellow rings, and forced-colors styles with dashed selection vs solid review rings. Windows high-contrast verification remains pending. |
| Medium | 4.1.2 Name, Role, Value; 4.1.3 Status Messages | AX tree shows toggles, labels and progress. Hidden chapter measurement nodes are suppressed. Progress is present but may not be announced after heading focus; the no-local-voice live message may remain visible to assistive technology when returning to the menu. | **Implemented on Test:** the focused lesson heading has a chapter/page description and action instruction when gated; disabled Next references the action instruction. Stable toggle names (Speak and Save Progress), pressed states, visible On/Off text, and cleared stale statuses. Completion and narration-stop messages use a polite status region. NVDA and Narrator verification remains pending. |
| Medium | 2.4.2 Page Titled; 2.4.6 Headings and Labels | Title always “TD Control Trainer” even while viewing different chapters. | **Implemented on Test:** titles reflect the current lesson and chapter, reset on return to menu, and the instruction region is named by the current heading. Focus returns to the visible heading after navigation. |
| Medium | 1.4.4 / usability | At narrow viewport, Dashboard labels can approach a 7.6px minimum; contrast alone does not make them readable. | **Implemented on Test for scrolling layout:** a larger visual list with tool names and highlighted state accompanies the review diagram. Normal-size dashboard remains unchanged. Verify readability and high zoom on devices. |
| Medium | 2.4.5 Multiple Ways / usability | Privacy currently accessible through chapter menu; the new standalone URL improves access without JS. | **Implemented on Test:** main-menu footer and privacy page link to a standalone Accessibility page, with keyboard and eye-gaze guidance, explicit testing limits and an email feedback method. The five lesson navigation buttons are unchanged. The Menu button returns to the footer links. |
| Medium | 1.3.4 Orientation / platform availability | No enforced screen orientation, but mobile OS user-agent check blocks training on iOS/Android regardless of input device. The supported platform constraint is deliberate, not itself a proven WCAG failure. | **Implemented on Test:** the intentional Windows-only interactive-training restriction remains, and the new accessibility information, feedback address and privacy page are readable on mobile or without JavaScript. Portrait Windows validation remains pending. |
| Low | 1.4.11 Non-text Contrast | Button border #6382a7 against #233a58 is ~2.91:1; border against surrounding #14283f is ~3.76:1. Some boundaries/glow depend on background. | **Implemented on Test:** raised shared control border to #86a8ce (4.68:1 on normal buttons, 3.62:1 on hover background); warning exclamation contrast now 4.59:1 on #d93838. Sampled contrast tests pass; complete rendered contrast audit remains pending. |
| Medium | General assistive technology | Automated checks and Chromium's accessibility tree are not end-to-end screen reader, switch, or eye-gaze tests. | Run NVDA + Chrome/Firefox, Narrator + Edge, keyboard-only, Windows high contrast, low-vision zoom, touch and Surface Pro + PCEye 5/TD Control. Test all pages of both chapters and privacy reset. |

### Contrast sample (WCAG relative luminance computation)

| Foreground / background | Ratio |
|---|---:|
| White on normal primary #0969cd | 5.37:1 |
| White on primary hover #187be3 | **4.22:1** |
| White on normal buttons #233a58 | 11.55:1 |
| Instruction text #dcecfb on panel #1b3150 | 10.88:1 |
| Callout #90d8ff on panel | 8.40:1 |
| Dashboard label #e9f3ff on brighter gradient endpoint #244c72 | 7.96:1 |
| Blue ring #50d9ff on same endpoint | 5.40:1 |
| Yellow ring #ffc94f on #17334f | 8.45:1 |
| White exclamation on red #ef4444 (decorative warning) | 3.76:1 |

For normal text, WCAG AA generally requires 4.5:1 (large text 3:1); meaningful graphical UI indicators generally require 3:1. These are sampled color pairs from the audited baseline, not a full rendered-pixel audit. The primary hover was subsequently changed on Test to #116bcb (5.26:1).

### Test limits

The live browser allowed DOM and accessibility tree inspection and keyboard navigation at one viewport, not response-header/cookie inspection or OS speech verification. Local Chromium executable was unavailable in the editing environment, so expanded browser tests are included but not claimed to have been run. The current Node tests cover chapter flow, data clearing, contrast samples, storage-error fallback, reflow switching, keyboard shortcut logic, progress announcements and static markup. Static tests verify local references, ID uniqueness and no remote active assets in all three HTML pages. The final Accessibility page expressly avoids a conformance claim. No real NVDA/Narrator/Tobii hardware test was performed.

## 4. Final release verification checklist (not yet signed off)

Source-level changes for the prioritized findings above are implemented; this does not establish that all accessibility defects have been found or resolved. Do not describe the site as fully WCAG AA or GDPR compliant until remaining checks are resolved and documented. The following checks must be performed on the actual Test build and repeated after production deployment.

| Check | How to verify | Status |
|---|---|---|
| Automated unit and source checks | Run `node --test tests/*.test.cjs`. | Passed in editing environment. |
| End-to-end browser | Install Playwright Chromium and run `python tests/browser_test.py`. Includes all 23 lesson screens, privacy reset, narrow viewports, keyboard flow, responsive geometry, hit areas and forced colors. | Cannot run in editing environment: browser binary missing. |
| Windows Edge/Chrome on Surface Pro | At ordinary zoom confirm no unintended scrolling or control movement at each lesson step; verify actual dwell selections and look below the screen. | Pending physical device. |
| 200% and 400% zoom and custom text spacing | Verify all menu cards, instruction text (including warnings), simulator labels, Next gating and navigation stay reachable with no horizontal page scrolling at 320 CSS px where applicable. | Pending rendered evaluation. |
| Keyboard-only | Tab and Shift+Tab through each actionable control, Enter/Space to activate, Escape to stop narration, visible focus and correct focus after page advances. | Logic tested; browser behavior pending. |
| NVDA and Windows Narrator | Read heading and chapter/page description, action requirement, button names and states, progress and completion. Confirm hidden measurement panels/warning icon are not read and narration can stop independently. | Pending assistive technology. |
| Forced colors and contrast | Test Windows light and dark contrast themes; check icon visibility, selection/review indicators, warning and focus in all screens; check rendered contrast on gradient backgrounds. | CSS and sample ratios tested; visual validation pending. |
| Privacy and hosting | Inspect production request/response headers, cookies, origin storage and hosting data settings. Confirm the default-on storage exemption or obtain consent before making a compliance claim. | Pending controller and host verification. |

The public `accessibility.html` page provides guidance and an existing contact address without inventing a response-time commitment. The storage notice reflects default-on saving and does not present it as consent.

## References

- GDPR (Articles 3, 5, 6, 12, 13, 15–22, 28, 32 and Chapter V): https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/
- EDPB territorial scope guidance: https://www.edpb.europa.eu/system/files/documents/files/file1/edpb_guidelines_3_2018_territorial_scope_after_public_consultation_en_1.pdf
- ePrivacy amendment Article 5(3): https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=celex%3A32009L0136
- ICO guidance on storage/access exceptions: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/
- ICO consent practices: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-we-manage-consent-in-practice/
- Hostinger access logs: https://www.hostinger.com/support/how-long-hostinger-keeps-website-access-logs/
- Hostinger DPA: https://www.hostinger.com/legal/dpa
- Hostinger privacy policy: https://www.hostinger.com/legal/privacy-policy
- MDN speech localService: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService
- W3C WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C Quick Reference: https://www.w3.org/WAI/WCAG22/quickref/
- DOJ ADA website accessibility guidance: https://www.ada.gov/resources/web-guidance/
- Parent site's public contact and privacy policy: https://alsresources.org/privacy-policy/

