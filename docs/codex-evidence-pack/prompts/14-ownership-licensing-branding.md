# Prompt 14 — Introduce ownership, licensing, and branding

## Record metadata

- **Date:** 2026-12-14
- **Commit:** #13
- **Implementation environment:** Existing local ChangeTrace workspace
- **Project:** ChangeTrace
- **Repository:** [https://github.com/Debarshi-Gupta/change-trace](https://github.com/Debarshi-Gupta/change-trace)

## User prompt text

# 1. Mission

Introduce clear ownership, licensing and brand attribution for ChangeTrace while preserving the existing application's visual identity, navigation, functionality and architecture.

The project has reached a substantial level of technical maturity. It now has:

- A functioning React/Vite application.
- An evidence-based PR analysis engine.
- Multiple application routes.
- Live and sample analysis experiences.
- An interactive review workspace.
- Capability and About pages.
- Local report caching.
- JSON and Markdown exports.
- An established dark visual design.

The next requirement is to give the project a more identifiable independent-software identity and clearly communicate its usage and commercial licensing restrictions.

There are three primary deliverables:

1. Introduce a custom noncommercial license for original ChangeTrace project materials.
2. Add consistent ChangeTrace trademark presentation throughout the application's existing navigation and branding.
3. Introduce a persistent, professionally styled creator-attribution footer displayed across the entire application.

Also update the repository README so that the licensing terms are discoverable without requiring users to inspect the source files.

**This is a focused branding, licensing and presentation task. It must not change the analysis engine or introduce new product functionality.**

---

# 2. Workspace and implementation constraints

Continue in the existing repository.

Expected parent commit:

`36c7bef8df4908be88cdcd2c8075f5443418aaa8`

Before making changes, inspect:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Preserve existing modifications.

Do not:

- Recreate the frontend.
- Replace the existing design system.
- Change React Router architecture unnecessarily.
- Introduce a new UI framework.
- Add authentication.
- Add an external analytics provider.
- Modify the analysis engine.
- Modify report contracts.
- Modify CLI or GitHub Action behavior.
- Change the deployment architecture.

Keep the implementation limited to:

```text
README.md
license.md
apps/web/src/ui/App.tsx
apps/web/src/ui/ReportWorkspace.tsx
apps/web/src/ui/styles.css
```

The primary objective is to implement the branding and licensing requirements with minimal disruption to the existing application.

---

# 3. Workstream A — Introduce the authoritative custom project license

**Priority: Critical**

Create:

`license.md`

The repository currently needs an explicit licensing statement for original ChangeTrace project materials.

Use a custom noncommercial permission model.

Do not select MIT, Apache-2.0, GPL or another permissive open-source license as a substitute for the intended restrictions.

The license must clearly communicate:

- Copyright ownership.
- Scope of covered project materials.
- Noncommercial permissions.
- Restrictions on commercial use.
- Requirement for prior explicit written approval.
- Separate treatment of third-party materials.
- Branding restrictions.
- Warranty disclaimer.
- Applicable legal limitations.
- Contact route for commercial licensing inquiries.

## 3.1 Copyright and ownership scope

Start the document with:

```markdown
# ChangeTrace License

Copyright © 2026 Debarshi Gupta. All rights reserved.
```

Clarify that the license applies to the original ChangeTrace materials owned by Debarshi Gupta, including:

- Original source code.
- Original documentation.
- Other original project materials covered by the license.

Define these collectively as the "Project Materials".

Do not imply that this custom license replaces the licenses applicable to:

- Third-party dependencies.
- Fonts.
- Icons.
- Other externally supplied software.
- Independently licensed materials.

Those materials must remain subject to their respective licenses.

## 3.2 Noncommercial permission

Include a dedicated section:

```markdown
## Noncommercial permission
```

Grant permission to access, reproduce, modify and use the covered Project Materials solely for:

- Personal use.
- Educational purposes.
- Research.
- Other noncommercial purposes.

Specify that copies and modified versions shared for noncommercial purposes must:

- Retain the license notice.
- Identify their modifications.

The terms must be clear about the noncommercial restriction.

Do not describe the permission as unrestricted redistribution.

## 3.3 Commercial-use restriction

Create:

```markdown
## Commercial use requires prior written approval
```

State explicitly:

**Commercial use of the Project Materials is not permitted without prior, explicit written approval from Debarshi Gupta.**

Include representative examples of restricted commercial activity:

1. Selling, licensing or distributing the Project Materials as part of a paid product or service.
2. Offering ChangeTrace or a modified version as a hosted, managed or otherwise commercial service.
3. Using the Project Materials to provide paid consulting or services to third parties.
4. Using the Project Materials in the internal operations of a for-profit business.

State that approval must be obtained before the commercial use begins.

Clarify that commercial approval is not implied by:

- Repository access.
- A contribution to the repository.
- Availability of a source-code copy.

Do not create a misleading exception for hosted services simply because their underlying code is publicly accessible.

## 3.4 Conditions and limits

Include:

```markdown
## Conditions and limits
```

Address the following:

**Branding**

The license does not automatically grant permission to use ChangeTrace's name, logos or other branding in a way that suggests endorsement or affiliation.

Reserve the project's branding while permitting nominative references needed to identify the project.

**Warranty**

Provide the Project Materials as-is, without a warranty, to the extent permitted by applicable law.

**Legal limitations**

Clarify that the license cannot remove rights or exceptions that cannot lawfully be restricted under applicable copyright law.

**Severability**

If one provision is unenforceable, the remaining provisions continue to apply to the extent permitted by law.

## 3.5 Commercial licensing inquiries

End with a discoverable contact route:

```markdown
For commercial licensing inquiries, contact the project owner through the ChangeTrace project repository.
```

Link to:

https://github.com/Debarshi-Gupta/change-trace

Do not invent an email address or additional licensing portal.

## 3.6 License consistency and third-party boundaries

The custom license must apply only to the original project materials covered by its terms.

Do not claim ownership of third-party dependencies.

Do not replace or delete individual dependency licenses.

Do not add blanket licensing statements to bundled third-party packages.

Do not represent third-party fonts, icons or libraries as original ChangeTrace assets.

Do not add a standard SPDX identifier that inaccurately describes this custom license.

The README must not describe the project as freely available for unrestricted commercial use.

Do not claim formal legal enforceability or jurisdiction-specific legal review merely because the license file exists.

---

# 4. Workstream B — Consistent ChangeTrace trademark branding

**Priority: High**

Files:

- `apps/web/src/ui/App.tsx`
- `apps/web/src/ui/ReportWorkspace.tsx`
- `apps/web/src/ui/styles.css`

Introduce consistent trademark presentation across the existing application.

The brand should be displayed as:

**ChangeTrace™**

Use the trademark symbol `™`.

Do not use `®`.

Do not claim that the mark is registered.

## 4.1 Landing-page brand

Update the landing-page header.

Existing brand:

```tsx
<Link className="brand" to="/">
  <span className="brand-mark">
    <GitPullRequest size={19} />
  </span>
  ChangeTrace
</Link>
```

Update it so the trademark symbol is displayed consistently:

```tsx
<Link className="brand" to="/">
  <span className="brand-mark">
    <GitPullRequest size={19} />
  </span>
  <span>
    ChangeTrace<sup className="brand-trademark">™</sup>
  </span>
</Link>
```

Keep the existing navigation, icon and link behavior.

## 4.2 About page

Update the About page wordmark to use the same trademark presentation.

Preserve:

- Existing navigation.
- About-page content.
- Safety messaging.
- Product description.
- Provenance information.
- Shared-engine architecture description.

Do not change the actual content of these sections as part of the branding change.

## 4.3 Not-found page

Update the not-found page header.

Ensure the trademark is rendered correctly when the user visits an unknown route.

Preserve the existing:

- Not-found heading.
- Explanation.
- Return-home action.

## 4.4 Missing-report page

Update the header shown when a report deep link cannot be resolved from the browser-local cache.

This includes the unavailable/expired report state.

The ChangeTrace wordmark should consistently include `™`.

Preserve the explicit statement:

"Nothing is substituted."

Do not change the behavior that prevents missing reports from silently displaying synthetic samples.

## 4.5 Report workspace

Update:

`apps/web/src/ui/ReportWorkspace.tsx`

The result workspace has its own brand header.

Ensure it uses the same ChangeTrace trademark presentation.

Preserve:

- Home navigation.
- Download actions.
- Repository context.
- PR number.
- Live/sample indicator.
- Existing report interactions.

Do not create a visually unrelated brand variant for the report screen.

## 4.6 Trademark styling

Add:

```css
.brand-trademark {
  font: 600 9px 'DM Mono', monospace;
  vertical-align: top;
  margin-left: 2px;
  color: #a9b7ff;
  letter-spacing: 0;
}
```

The mark must be visually secondary to the product name.

It should not alter the header's baseline or cause unnecessary layout expansion.

Use the existing typography and color system.

---

# 5. Workstream C — Introduce a global creator-attribution footer

**Priority: High**

File:

`apps/web/src/ui/App.tsx`

The application currently does not provide a consistent creator attribution across its routes.

Create a reusable footer component:

```tsx
function SignatureFooter() {
  return (
    <footer
      className="creator-signature"
      aria-label="ChangeTrace creator attribution"
    >
      <div className="signature-inner">
        <span
          className="signature-emblem"
          aria-hidden="true"
        >
          <span>DG</span>
        </span>

        <div className="signature-copy">
          <span className="signature-kicker">
            CHANGETRACE™ · INDEPENDENT SOFTWARE
          </span>
          <strong>By Debarshi Gupta</strong>
        </div>

        <span className="signature-motto">
          Evidence for thoughtful engineering decisions.
        </span>
      </div>
    </footer>
  );
}
```

Maintain the exact wording and attribution hierarchy.

## 5.1 Global rendering

The footer must appear throughout the application.

Do not add separate footer copies to every page.

Render it once at the application-shell level, outside the route collection but inside the existing BrowserRouter.

Use the existing component structure:

```tsx
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/analyze" element={<Landing />} />
        <Route path="/sample" element={<SampleIndex />} />
        <Route
          path="/sample/:scenarioId"
          element={<SampleRoute />}
        />
        <Route
          path="/analysis/:reportId"
          element={<AnalysisRoute />}
        />
        <Route
          path="/capabilities"
          element={<Capabilities />}
        />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Routes>

      <SignatureFooter />
    </BrowserRouter>
  );
}
```

The footer must be visible on:

- Landing page.
- Analyze page.
- Sample index.
- Individual sample reports.
- Live report routes.
- Capabilities page.
- About page.
- Not-found page.
- Missing-report state.

Avoid implementing separate footer layouts for the sample and live report routes.

## 5.2 Footer identity hierarchy

The footer contains three distinct pieces of information.

**Creator emblem**

Display:

`DG`

This is a decorative initials emblem.

Set:

```tsx
aria-hidden="true"
```

so screen readers do not redundantly announce it as a meaningful separate label.

**Brand and category**

Display:

```text id="rmn8gs"
CHANGETRACE™ · INDEPENDENT SOFTWARE
```

This should be the small uppercase kicker.

**Creator attribution**

Display:

```text id="okz692"
By Debarshi Gupta
```

Use stronger typographic emphasis than the kicker.

**Product motto**

Display:

```text id="7nep8p"
Evidence for thoughtful engineering decisions.
```

Place this on the right side of the footer at desktop widths.

It should move to a second line on narrow screens.

## 5.3 Semantic and accessibility requirements

Use a native `<footer>` element.

Provide:

```tsx
aria-label="ChangeTrace creator attribution"
```

Keep the initials emblem hidden from assistive technology.

Ensure:

- Sufficient text contrast.
- Readable typography.
- No reliance on decorative color alone.
- Logical document flow.
- No keyboard traps.
- No unnecessary tab stops for decorative elements.

The footer must not interfere with navigation or existing controls.

---

# 6. Workstream D — Professional footer styling

**Priority: Medium**

File:

`apps/web/src/ui/styles.css`

Add a dedicated, scoped style section.

Maintain the application's existing visual language.

The footer should feel like a subtle signature rather than an advertising banner.

## 6.1 Main footer container

Use:

```css
.creator-signature {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  max-width: 1140px;
  margin: 32px auto 22px;
  padding: 17px 20px;
  border: 1px solid #303950;
  border-radius: 12px;
  background: linear-gradient(
    110deg,
    #111827 0%,
    #151a2b 52%,
    #111827 100%
  );
  box-shadow: 0 10px 32px #02051055;
}
```

Requirements:

- Align with the application's main content width.
- Preserve breathing room around the footer.
- Use a restrained dark background.
- Keep the element within the page flow.
- Avoid fixed/sticky positioning.

The footer must not obscure content or remain permanently attached to the viewport.

## 6.2 Decorative accent

Add a thin left-side gradient.

Use a pseudo-element with:

- A 3px width.
- Full height.
- A vertical color transition between blue, violet and teal.
- A position behind foreground content.

Add a subtle blurred decorative glow on the right.

The effects must remain purely decorative.

They must not affect layout measurement.

## 6.3 Inner layout

Use:

```css
.signature-inner {
  display: flex;
  align-items: center;
  gap: 13px;
  max-width: 1140px;
  margin: 0 auto;
}
```

The layout must have:

- Emblem on the left.
- Creator text in the middle-left.
- Motto aligned to the right.

Avoid oversized content.

## 6.4 Initials emblem

Use:

- 39px square.
- Rounded corners.
- Subtle gradient background.
- Thin border.
- DM Mono typography.
- Small spacing between initials.

Add a small teal decorative status dot using a pseudo-element.

The emblem should remain secondary to the attribution text.

## 6.5 Typography

Style:

```text id="tziitd"
signature-kicker
signature-copy strong
signature-motto
```

Use:

- DM Mono for the small technical kicker.
- Manrope for the creator attribution.
- Existing typography for the motto.

The creator name should be the most visually prominent footer text.

The motto should remain subdued.

Do not introduce new font downloads or external assets.

Use fonts already available in the application.

---

# 7. Workstream E — Responsive footer behavior

**Priority: Medium**

The footer must work at both desktop and mobile widths.

Use:

```css
@media (max-width: 700px) {
  .creator-signature {
    margin: 24px 16px 16px;
    padding: 14px;
  }

  .signature-inner {
    gap: 11px;
    flex-wrap: wrap;
  }

  .signature-emblem {
    width: 35px;
    height: 35px;
  }

  .signature-motto {
    width: 100%;
    margin: 2px 0 0 46px;
    font-size: 9px;
  }

  .signature-kicker {
    font-size: 7px;
    letter-spacing: 1px;
  }
}
```

At desktop width:

- Emblem, attribution and motto appear in one horizontal layout.
- Motto uses remaining horizontal space.
- Text remains vertically aligned.

At narrow widths:

- Footer content wraps naturally.
- Motto moves underneath the attribution.
- Emblem remains aligned with the primary attribution.
- No horizontal overflow occurs.
- No information disappears.

Do not reduce text size to the point where the attribution becomes unreadable.

Do not hide the footer on mobile.

---

# 8. Workstream F — README licensing disclosure

**Priority: High**

File:

`README.md`

The license should be discoverable from the project homepage.

Append a dedicated section after the existing safety and deployment section.

Add:

```markdown
## License

ChangeTrace's original project materials are available under the custom
noncommercial terms in [license.md](license.md). Commercial use requires
prior explicit written approval from Debarshi Gupta. Third-party components
remain subject to their own licenses.
```

Preserve the existing safety statement.

In particular, keep the current documentation stating that:

- Analyzed repository code is never executed.
- The Worker is an optional fixed-route archive proxy.
- There is no general hosted analysis backend.
- There is no database or login service.
- There is no required LLM key.
- No source-retention service is part of the implementation.
- Deployment and publication have not been performed.

Do not let the licensing change accidentally imply that the product has been published or commercially deployed.

The README link must resolve correctly from the repository root.

---

# 9. Workstream G — Cross-route consistency and regression validation

**Priority: Medium**

This task does not require new analysis-engine tests, but the frontend changes must be checked against the existing route and layout behavior.

## 9.1 Route validation

Verify that the shared footer appears exactly once on:

| Route | Expected footer |
|---|---|
| `/` | Yes |
| `/analyze` | Yes |
| `/sample` | Yes |
| `/sample/:scenarioId` | Yes |
| `/analysis/:reportId` | Yes |
| `/capabilities` | Yes |
| `/about` | Yes |
| Unknown route | Yes |
| Missing cached report | Yes |

The footer must not be duplicated if `ReportWorkspace` is reused.

## 9.2 Brand consistency

Check all existing product wordmarks.

Ensure the `™` mark appears consistently in:

- Landing header.
- About header.
- Not-found header.
- Missing-report header.
- Report workspace header.

Preserve the existing logo icons.

Do not introduce unrelated brand changes.

## 9.3 Footer layout validation

Inspect:

- Desktop width around 1440px.
- Intermediate width around 900px.
- Mobile width around 700px.
- Narrow mobile width around 375px.

Verify:

- No horizontal scrolling caused by the footer.
- No footer overlap.
- Correct wrapping.
- Text remains visible.
- Gradient decoration does not obscure text.
- Footer maintains content alignment.

## 9.4 License validation

Review the newly created license document against the intended terms.

Verify:

- Copyright statement exists.
- Project-material scope is explicit.
- Noncommercial permissions exist.
- Commercial restrictions exist.
- Prior written approval is required.
- Third-party license boundaries are clear.
- Branding restrictions are explicit.
- Warranty disclaimer exists.
- Legal limitations and severability are included.
- Inquiry route points to the actual repository.

Ensure the README points to the correct file.

Do not claim legal review has been performed unless it genuinely has.

## 9.5 Application validation

Use the repository's Node 24 and pinned pnpm version.

Run appropriate checks:

```powershell
pnpm lint
pnpm typecheck
pnpm build
```

Run frontend E2E tests where the existing test suite supports route and rendering checks.

Do not fabricate test results.

A successful build does not by itself establish that all footer layouts are visually correct.

---

# 10. Scope boundaries

Do not use this task to alter:

- Analysis-core.
- Source parser adapters.
- Dependency graph.
- Risk calculation.
- Coverage analysis.
- OpenAPI compatibility.
- Report contracts.
- GitHub client.
- CLI.
- GitHub Action.
- Archive streaming.
- IndexedDB.
- Browser analysis behavior.

Do not introduce:

- Authentication.
- Payment processing.
- A commercial licensing API.
- User accounts.
- A subscription system.
- External branding assets.
- New fonts.
- Tracking scripts.
- Analytics infrastructure.
- A new backend.

The license file is a static repository document.

The attribution footer is a presentational component.

Neither should add runtime services or network dependencies.

---

# 11. Final response requirements

Provide an implementation summary containing:

## A. License implementation

Explain the new `license.md` file and its sections.

List:

- Ownership scope.
- Noncommercial permissions.
- Commercial-use restriction.
- Written approval requirement.
- Third-party licensing boundary.
- Branding conditions.
- Warranty and legal conditions.
- Contact route.

## B. Brand implementation

List each updated wordmark and confirm the `™` presentation.

## C. Creator footer

Explain:

- Component location.
- Global rendering strategy.
- Exact attribution content.
- Semantic footer usage.
- Accessibility.
- Desktop design.
- Mobile layout.

## D. Documentation changes

Explain the README License section and its relationship to `license.md`.

## E. Validation

Report exact:

- Node version.
- pnpm version.
- Lint result.
- Typecheck result.
- Build result.
- E2E result, if executed.
- Responsive inspection status.
- License consistency review.

## F. Remaining limitations

Explicitly state any unverified visual or legal review requirements.

Do not claim that the custom license has undergone legal review simply because its text is present.

Do not claim the application was deployed or published.

## G. Git state

Provide:

```powershell
git status --short --branch
git rev-parse HEAD
git diff --stat
```

Confirm no staging, committing, pushing, tagging, publication or deployment occurred.

---

# Execution instruction

Start by reviewing the existing brand components and application route structure.

Create the custom license first and ensure its terms are complete and consistent.

Then introduce the reusable `SignatureFooter` at the application-shell level so that it appears across all existing routes.

Update all existing ChangeTrace wordmarks with the trademark symbol.

Add the responsive footer styling and update the README with a discoverable license reference.

Finally, inspect the application's layout at desktop and mobile widths and run the appropriate local validation.

Do not rewrite existing UI components unnecessarily.

Do not alter the product's analysis behavior.

**The final objective is to establish a consistent independent-software identity for ChangeTrace, clearly communicate the permitted and restricted uses of its original project materials, and provide a subtle creator attribution across the entire application without compromising usability, accessibility or existing functionality.**

## Archive notes

None.
