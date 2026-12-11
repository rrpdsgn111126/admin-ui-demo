# Local UX / QA toolkit

Standalone testing for the synthetic demo. No production access, paid service, AI API, external test runner or network calls from the tested page. The tool does not alter the app or publish any reports.

## Requirements

- Python 3.10+ and Playwright for Python.
- Local Chromium or Chrome (Playwright Chromium is the default).
- Node.js 18+ only for the optional fast logic tests.
- Pillow only for optional screenshot comparison.
- An official local axe-core distribution (axe.min.js) only for optional accessibility checks.

If Playwright and its browser are already installed, no installation is needed. Otherwise, one-time setup (downloads public packages; test execution itself is offline):

    python -m pip install playwright pillow
    python -m playwright install chromium

For axe-core, use a local copy of the official package from https://github.com/dequelabs/axe-core (e.g. from an existing node_modules/axe-core/axe.min.js). No automatic download or injection into the application.

## Run from the repository root

Fast logic-only tests (fresh fixture and isolated JS environment each time):

    node tests/logic_audit.cjs

List browser test cases:

    python tests/ux_audit.py --list

Quick browser check, 1440 px/light:

    python tests/ux_audit.py --quick

Full regression, 1440/1024 px and light/dark (28 cases x 4 configurations):

    python tests/ux_audit.py

With bounded state explorer (up to 40 replay paths per configuration, depth 3):

    python tests/ux_audit.py --explore 40 --depth 3

Run a particular case group, visible browser optional:

    python tests/ux_audit.py --quick --match Journal --headed

Use local Chrome if Playwright Chromium is absent:

    python tests/ux_audit.py --quick --browser "C:\Program Files\Google\Chrome\Application\chrome.exe"

Accessibility (local axe.min.js):

    python tests/ux_audit.py --axe "C:\tools\axe.min.js"

Visual baseline (first review and explicitly approve screenshots; keep baseline outside repo):

    python tests/ux_audit.py --visual-baseline "C:\ux-baseline" --update-baseline

Compare a later iteration:

    python tests/ux_audit.py --visual-baseline "C:\ux-baseline"

Use the same browser, OS, fonts and scale for screenshots. Pixel differences are review candidates, not automatically UX defects.

## Reports

By default, each run writes to ~/admin-ui-ux-reports/<timestamp>, outside the repo:
- report.html: local readable summary; failure screenshots and trace ZIP links.
- report.json: structured results with browser errors, blocked external requests, exploration, accessibility and visual checks.
- failures.md: only unsuccessful scenario results; suitable for sharing with a coding agent.
- *.png / *.zip: evidence for failed browser tests, if capture succeeds.

Open a specific trace locally:

    python -m playwright show-trace "path-to-trace.zip"

Exit status 0 = scenario checks passed, 1 = one or more checks failed/blocked, 2 = browser launch blocked. Optional explorer/axe/visual findings are reported separately for review and do not change scenario exit status.

## Coverage and limitations

- End-to-end scenarios: staff search, sorting, filters, add/edit/validation, role assignment, disable/restore, invitations and keys, role comparison and lifecycle, dependent permissions, journal links/filter/reset, keyboard focus, page overflow.
- Explorer: reversible allowlisted clicks only, bounded depth and number of paths, clean browser context per replay. State deduplication uses visible text and control state. No-visible-change/replay candidates need human review; a no-op may be intended. This is not exhaustive coverage of every state or combination.
- Accessibility: automated subset of WCAG checks, not a WCAG conformance certification. Optional and explicitly marked skipped without axe.
- Visual: screenshot diff of staff, roles, journal and a staff card, not aesthetic evaluation or a full visual regression suite.
- Logic tests: verify selected JS invariants with stubs, not DOM events, real access control or production security.
- The fixtures and data-tact selectors are tied to the demo; update scenarios deliberately after approved changes. Never point tests at a production site.
- Review the report before creating any defect tickets or changing code. No automatic fixes or uploads.

Method: scripted end-to-end regression, boundary-value and negative cases, bounded exploratory navigation, keyboard checks and optional WCAG/visual audits. Cognitive walkthrough and usability judgments still require a human/expert review; no claims of actual user research.

## First use status

The 18 logic cases were executed against the source fixture from base commit aff12db; 15 passed and three found existing mismatches (role comparison coverage, inconsistent name length validation, same-day role sorting). The browser runner was authored against that commit and has not yet completed its first E2E run. Browser restrictions and unavailable repository checkout in the authoring environment prevented that run. Do not treat an unexecuted browser case as passed. Start with --quick on a local checkout.


## Persona Runner: local synthetic-user UX simulations

This module adds AI-based **exploratory** sessions on top of the deterministic tests. The model only receives current visible text, labelled controls, scrolling information, its persona, task and recent action history. Optional vision mode adds screenshots. The model never receives app source, internal selectors, fixtures or task success predicates. The independent verifier reads synthetic state and visible evidence after actions.

### One-time setup on Windows

1. Use the official local Ollama app (https://ollama.com/). Install and download a supported local model once if not already available. No automatic downloads from the runner.
2. Disable Ollama cloud features before testing: quit Ollama, set the Windows user environment variable OLLAMA_NO_CLOUD=1, then restart it. Alternatively set disable_ollama_cloud to true in ~/.ollama/server.json. Confirm the server log says cloud disabled. See https://docs.ollama.com/faq.
3. Run ollama list and copy an exact locally installed model name. A text model with reliable JSON output is sufficient; vision is optional. Start with a smaller model if GPU memory is limited.
4. Python and the Playwright browser are the same as for ux_audit.py. The module adds no Python packages and no external API credentials.

Run from the repo root:

    D:\python\python.exe tests/persona_runner.py --self-test
    D:\python\python.exe tests/persona_runner.py --dry-run

Pilot a single scenario before running the full matrix (replace MODEL_NAME with the exact local tag):

    D:\python\python.exe tests/persona_runner.py --model MODEL_NAME --persona novice --task S01 --headed

Run all 15 sessions (3 personas x 5 tasks):

    D:\python\python.exe tests/persona_runner.py --model MODEL_NAME

Repeat with three independent clean sessions per persona/task:

    D:\python\python.exe tests/persona_runner.py --model MODEL_NAME --repeat 3

Select another configuration:

    D:\python\python.exe tests/persona_runner.py --model MODEL_NAME --persona expert --task S05 --width 1024 --theme dark

Optional screenshots sent to a locally installed model with advertised vision capability:

    D:\python\python.exe tests/persona_runner.py --model VISION_MODEL_NAME --vision --evidence all --persona novice --task S02

Default budget: 25 decision steps per session; each request has a timeout and a bounded structured output. Use --max-steps 12 for a cheaper pilot or --repeat 1 until model behavior is calibrated. Local model inference uses computer resources, not Codex tokens. Do not infer human task duration from model speed. Use the same model digest, viewport and task definition for comparisons.

### Config and reports

- persona_config.json: novice / experienced / expert, plus S01-S05 goals (add support employee, compare roles, disable staff, revoke a particular key, find an audit event).
- persona_runner.py: local-only Ollama client (127.0.0.1:11434), allowlisted UI actions, visible observation, independent state/evidence checks, repeated-state stop, session recording, matrix report and a pure self-test.
- Outputs outside the repo: ~/admin-ui-ux-reports/persona-<timestamp>/persona-report.html, persona-report.json, persona-findings.md, per-session JSON, screenshots and trace ZIPs if captured.
- SUCCESS: independently verified goal + explicit completion with no unexpected state changes.
- FALSE_SUCCESS: model declared completion without sufficient evidence or achieved state.
- GOAL_REACHED_NOT_CONFIRMED: target state reached but model did not complete.
- CRITICAL_SIDE_EFFECT: unexpected employee/role changes detected; the session stops.
- ABANDONED, STEP_LIMIT, LOOP: synthetic task remained incomplete.
- BLOCKED: environment, model, browser or resource failure; do not count it as a usability defect.

Review candidate problems against the trace. Comparison-answer matching is heuristic, and journal evidence checks visible rows rather than natural-language understanding. Native browser confirm dialogs are dismissed by the shared runner (not yet simulated); browser chrome, links, file uploads, horizontal scroll and OS dialogs are outside scope. Text mode is a semantic representation, not a human visual scan; use vision mode for targeted visual review. Different persona prompts are not empirically calibrated user behavior. Do not report results as real user success rates. Confirm important findings with deterministic tests and real users.

Initial implementation status: pure action-validation and oracle self-test code was executed in an isolated Python check; the exact observation code was tested in Chromium with a small synthetic DOM, including hidden controls, clipped content, row evidence and modal isolation. Full end-to-end sessions with Ollama have not been executed: authoring environment does not have Ollama and navigation to the offline demo origin returns ERR_BLOCKED_BY_ADMINISTRATOR. No application files were changed.


### Persona session review (v2)

Update your existing local checkout with git pull --ff-only origin ux-test-toolkit.
Run one scenario with step-by-step screenshots and a visible browser:

    D:\python\python.exe tests/persona_runner.py --model qwen3-vl:8b-instruct --persona novice --task S01 --vision --headed --evidence all

Optional WebM recording (including the pauses while the model generates a decision):

    D:\python\python.exe tests/persona_runner.py --model qwen3-vl:8b-instruct --persona novice --task S01 --vision --headed --evidence all --video

If the optional video feature reports a missing Playwright FFmpeg executable, install it once using:

    D:\python\python.exe -m playwright install ffmpeg

The console logs the current step, the model's stated expectation, target label, actual action, error, observed state change and separate model/action times. The HTML report displays step-by-step before/after screenshots and a video player when recording is enabled. The stated expectation is not evidence of a successful operation, and model generation time is not human UX task time. No eye tracking is performed. Screenshots are saved by default; use --evidence final for large batches. No reports are uploaded.

Custom comboboxes expose click/hover rather than native choose. If the agent requests choose for a visible custom combobox, the adapter opens the popup and records open-combobox, leaving the actual option selection to the next model decision. Consecutive protocol errors stop with AGENT_ACTION_LIMIT instead of treating them as user confusion. A LOOP result is still only a review candidate.

Existing report traces can be viewed using Playwright show-trace even without video recording. Full verification of the updated runner against the local Ollama model and the actual demo remains pending.


### Target revision (v3: always current main)

The toolkit branch is deliberately separate from the app branch. All three test commands now fetch origin/main once at the start of each actual run, pin the exact commit, and read only that commit's prototype. The Python browser runners extract a temporary Git archive and remove it at process exit; the JS logic runner reads the same pinned commit via git show. Neither switches branches nor modifies the user's working tree. Network access is used only for the explicit Git fetch before testing; all app requests remain intercepted and offline.

Update the toolkit once:

    cd D:\admin-ux-tests
    git pull --ff-only origin ux-test-toolkit

Then use existing launch commands as usual. Before every real test, the terminal prints the origin/main SHA. Reports record the SHA and fresh-main or cached-main mode. The target stays fixed within a run even if someone pushes a new main during it. If fetching or preparing the current build fails, execution stops instead of silently testing old files. --offline explicitly opts into the cached origin/main ref; it never means the toolkit's UI. --self-test, --dry-run and --list do not fetch.

The snapshot preparation was checked with a local Git repository: outdated toolkit checkout, a newer main commit, explicit cached mode, unchanged working tree, and a failed fetch that blocks execution. The URL identity check was stubbed only for the local fixture; fetch/archive/extraction were real. Live end-to-end Ollama/browser runs against the actual main still require the local Windows environment. Existing scenario assumptions may require adjustment when product behavior or synthetic fixtures change.


### Visual computer-use mode (recommended for observed sessions)

Use visual_agent.py rather than persona_runner.py when you want the model to find controls on the screenshot itself. No DOM tree, selectors, element list, hidden values, expected path or oracle result is passed to the model. It receives a screenshot, persona, task and its recent actions. Its output is normalized coordinates, clicks, pointer moves, scroll, focused text typing, allowed keyboard keys and a brief stated intent. The browser pointer is animated and marked in red; clicks flash yellow. This is a real Playwright browser pointer, not the Windows system mouse. Default starting point is the dashboard; --start-team starts inside the target section. Current main is fetched and pinned automatically as before.

    cd D:\admin-ux-tests
    git pull --ff-only origin ux-test-toolkit
    D:\python\python.exe tests/visual_agent.py --self-test
    D:\python\python.exe tests/visual_agent.py --task S01 --video

The last command runs all three existing personas sequentially on S01, with a fresh browser context each time. To run every persona and task (15 independent sessions):

    D:\python\python.exe tests/visual_agent.py --video

Options: --persona novice, --persona experienced, --persona expert; --task S01 through S05; --model qwen3-vl:8b-instruct (default); --pause 1000 for slower visible interaction; --max-steps 30; --start-team; --headless for unobserved runs. Video is optional; omit --video if FFmpeg is missing. Each session saves before/after screenshots regardless of video. The model is local only (Ollama with cloud disabled).

The visual agent can make a mistake and keep trying to recover; the independent verifier records historical unexpected mutations as well as final deviations. No test oracle tells the agent what to do. Native browser dialogs are not available in page screenshots; the shared runner dismisses them and the visual session flags this limitation rather than fabricating a decision. OS dialogs, file uploads, desktop control, gaze tracking and human time estimates are outside scope. The screenshot-only agent may misread small text or miss coordinates; distinguish model grounding failures from actual UX problems. Actual app navigation, Qwen grounding, all persona sessions and video still need a local end-to-end run. Pointer animation, coordinate clicks, modal cursor alignment, Cyrillic entry and screenshot capture were checked with Chromium on a synthetic fixture; no app files were modified.
