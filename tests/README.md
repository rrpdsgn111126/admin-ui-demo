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
