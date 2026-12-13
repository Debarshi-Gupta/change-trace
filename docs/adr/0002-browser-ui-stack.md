# ADR 0002: Browser UI stack and bundle budget

- **Status:** Accepted (participant decision, 11 December 2026)
- **Context:** The LLD recommends React Flow and Monaco, requires routes for the results experience, and requires the graph to have a synchronized accessible list. The earlier implementation kept a single hand-rolled results screen with a flat edge list and no deep-linkable routes.
- **Decision:**
  - Use React Router for `/`, `/sample/:scenarioId`, `/analyze`, `/analysis/:reportId`, `/capabilities`, and `/about`.
  - Use `@xyflow/react` for the impact graph: central changed node, filters, search, zoom/fit, path highlight, and a synchronized keyboard-accessible list/path alternative.
  - Lazy-load Monaco (`@monaco-editor/react`) only on the diff/report route. Keep a file-level "patch unavailable" state.
  - Retain the existing hand-written CSS instead of adopting Tailwind/shadcn. This is an explicit exception: the product surface and accessibility behaviour, not utility-class adoption, are the requirement.
  - Budget: the initial route bundle stays at or below 500 KiB gzip excluding lazily loaded graph and editor chunks; no fixture data may be imported into the live analysis path.
- **Consequences:** Routes become deep-linkable and the graph gains a real interaction surface. Three dependencies enter the browser bundle; the graph and editor remain lazy so the initial route stays bounded. If the budget is exceeded, the graph/editor chunking strategy is adjusted before new features are added, not waived.

Fallback if a dependency becomes unavailable: hand-roll the route switch and use the existing list/path view for the graph, with Monaco replaced by a bounded unified diff. The fallback must still meet FR-021/022/023 and NFR-011 and would supersede this ADR.

## Addendum 1 (12 December 2026): bounded patch viewer instead of Monaco

- **Context:** The frozen report contract intentionally excludes source excerpts (LLD §9). The browser receives immutable snapshots only to build the report; it does not retain full base/head file contents. The only code text available for display is the bounded PR patch returned by GitHub (256 KiB per file, 1 MiB total, 1,000 lines), which is not sufficient for a truthful full-file Monaco diff. Shipping Monaco would add a large chunk that could only display a synthetic or empty document.
- **Decision:** Use the documented fallback for the diff surface: a bounded unified/side-by-side patch viewer with file list, symbol summary, hunk navigation, and an explicit "patch unavailable" file-level state. Do not ship `@monaco-editor/react` or `monaco-editor`; the packages are removed. The graph decision, routes, retained CSS, and bundle budget are unchanged.
- **Consequences:** The diff surface shows exactly the evidence the report can support and never fabricates file content. Syntax highlighting is limited to line-kind colouring. If full base/head content retention becomes an approved product change, Monaco may be reintroduced behind the original lazy-load condition. The impact graph remains lazily imported: the initial production entry measured 136.15 KiB gzip and the graph chunk 90.11 KiB gzip, both inside the ADR budget.
