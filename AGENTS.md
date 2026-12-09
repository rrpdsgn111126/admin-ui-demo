# AGENTS.md

This repository is an independent, static UX/UI sandbox. No shared Git history or automatic imports from a production repository.

- The only demo entry point is `index.html`; local UI scripts, styles, assets and synthetic fixtures are the only application content.
- Do not copy production source, internal documentation, real screenshots containing customer data, credentials, API addresses, authorization logic, backend or operational scripts. Only explicitly approved visual components may be adapted after review.
- All demo data must be invented. All operations must be simulated in browser memory or local storage. No login, network API, analytics, external fonts, or third-party scripts.
- HTML must include a restrictive Content Security Policy, including `connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`. Use relative local asset paths.
- Keep reusable UI components and tokens in one implementation. Mark unimplemented flows as unavailable.
- Before every UI commit, review all changed files for sensitive or internal material and run the Playwright offline check at desktop widths 1440 and 1024 in both themes. Also exercise the changed interactions. Report untested flows explicitly.
- Do not enable public hosting or transfer internal UI material until the repository is private for review and the material has been explicitly approved for public release by its owner. A secret scan alone is not publication approval.
