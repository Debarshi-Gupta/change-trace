# 06 — Integrity, Provenance and Git State

## 1. Reference document fingerprints

| File | SHA-256 | Status |
|---|---|---|
| `docs/changetrace-lld.md` | `35927063d230a301df2330ee439eece972ebe59458ca119e483f1b5c2029a3e7` | Current repository copy; original supplied SHA `2f575e4ad54b287b91135d0f74bd48648b1b51a426457018acd47b678a60a6b4` was verified before updating the companion-link filename |
| `docs/changetrace-free-deployment-plan.md` | `85c9af66160a6c5962b7bd2a47e7981cc28aef5b85159320121fce487607a7d7` | Current repository copy; original supplied SHA `14b4964e9ad31c403608a332de8902baccd51811942030df431cadf015209397` was verified before updating the companion-link filename |

The pack does not duplicate these large specifications. Keep the originals in the repository and make sure hashes match the copies used during implementation.

## 2. Prompt provenance

Five prompt files are preserved verbatim in `prompts/`. They are the implementation and continuation prompts provided to Codex during the recorded workstream. They were authored in the preceding ChatGPT conversation and then pasted/used by the participant in Codex, as described by the participant. Their SHA-256 values are listed in `MANIFEST.sha256`.

| Order | Preserved filename | Purpose | Qualification |
|---:|---|---|---|
| 1 | `01-master-implementation-prompt.md` | Empty-directory implementation mission; asks Codex to initialize project and write `AGENTS.md`; LLD authority, deployment plan informational | Initial implementation prompt |
| 2 | `02-first-remaining-scope-prompt.md` | Continue existing partial repository and implement remaining LLD P0/P1 | Continuation prompt; preserve existing work |
| 3 | `03-existing-repository-continuation-prompt.md` | Explicit same-session continuation, git/deploy restrictions, implementation gates | Continuation prompt |
| 4 | `04-historical-next-implementation-prompt.md` | Earlier prompt labelled LLD v1.0.0; contains the later-identified spec mismatch | Preserved for transparency; superseded, do not reuse as authority |
| 5 | `05-lld-v1-corrected-continuation-prompt.md` | Corrected to selected LLD v1.0, Tree-sitter and CT-001–CT-065 | Latest corrected continuation prompt in this prompt set |

## 3. Codex response provenance

`session-records/` contains response excerpts and progress updates copied from the participant's messages. They are not raw Codex event streams or tool JSON. The content is attributed as “Codex-reported” and should be corroborated with repository diffs, test logs and CI run artifacts where possible.

## 4. Git state

Recorded Git restrictions were consistent across continuation prompts: no staging, commits, pushes, tags, PRs, releases or deployments. Earlier Codex reports explicitly said no deployment, publication, staging, commit, push, PR, tag or release occurred.

This paragraph describes the pre-Session-05 local Git/cache continuation only; later sessions independently recorded their own final status below. The evidence pack generator itself did not stage/commit/push any project changes.

Before committing this pack, the participant should run:

```powershell
git status --short --branch
git diff --stat
git diff --check
```

and capture the output in a new session record. Do not assume the current local tree equals public GitHub `main`.

## 5. Privacy and redaction

No API keys, PATs, OAuth secrets, Cloudflare credentials, personal data or private repository source are included. Local Windows paths are retained only where relevant to explain the recorded workspace context. If future raw transcripts contain secrets or private source, redact before adding them and record that redaction occurred.

## 6. Session Record 05 provenance correction — 6 December 2026

Session Record 05 independently checked the local Git state before editing (HEAD `f29fb711d331b7acace95d364f87d7d781a040f0`, clean) and at the end (same HEAD, dirty unstaged working tree). The exact user prompt was copied verbatim into `prompts/06-master-implementation-prompt.md` and has SHA-256 `D061EC124ADCDD230FFAF119B794892970F1B24A2058909C7A262D1E98B428B3`. The supplied LLD hash was verified as `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`. The session did not stage, commit, push, deploy or publish.

## 7. Session Record 06 provenance — 6 December 2026

The exact user continuation prompt was copied byte-for-byte to `prompts/07-continuation-complete-remaining-lld-scope.md`; source and copy SHA-256 both equal `0225C7D685E8E769F20D460CD77E42843BBB634D138D40C67403253D792352EA`. Starting Git HEAD was `6435b5af05cc2025c669d767ae3cc67ed1147d08` with a clean working tree. At the end, HEAD remained the same and the working tree contained unstaged source, test, generated Action bundle, audit/status and prompt changes; no files were staged. No deployment, commit, push, publication, release or PR action occurred. The LLD hash remained `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`.

## 8. Session Record 07 provenance — 6 December 2026

The exact user request is preserved in `prompts/08-remaining-p0-p1-continuation.md` with SHA-256 `45F13291A4DB95323428DD2D7DAC8920D604C53DCC2410E30F35BEEF18ECC40C`. Starting and ending HEAD were both `00f6c86721d32f22f922176a4258522e9b69e65e`. At completion the source, tests, generated Action bundle and documentation were modified but unstaged; no commit, push, deployment, publication, release, branch or PR was made. Full lint, typecheck, unit suite, E2E rerun and build results are recorded in Session Record 07. The LLD hash remained `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`.

## 9. Session Record 08 provenance — 6 December 2026

The exact user request is preserved in `prompts/09-remaining-p0-p1-work.md` with SHA-256 `EC56B19F6A595750242F6853139B05838DC4DF1E774F1AB6151FABDD21C882DF`. Starting and ending HEAD were both `5205def707092b5dd757e70d1827212b56c2b3b1`. Source, runtime, UI, reporting, Action bundle and documentation changes remain unstaged. Pinned Node 24 build passed; tests, typecheck and E2E were not run. No commit, push, deployment, publication, release, branch or PR occurred. The LLD hash remained `2F575E4AD54B287B91135D0F74BD48648B1B51A426457018ACD47B678A60A6B4`.
