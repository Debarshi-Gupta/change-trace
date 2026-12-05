# 08 — External References and Evidence-Structure Rationale

**Research date:** 6 December 2026 (Asia/Kolkata).

## Contest source

1. [GeeksforGeeks × OpenAI — Build with Codex](https://www.geeksforgeeks.org/build-with-codex) — official public event page. It describes a real project built with Codex through deployment, a month-long contest, and a live repository/public proof. It does **not** publish a formal Evidence Pack table of contents or file schema. Therefore this pack is a recommended participant format, not an official template. The participant should check the actual invitation/submission portal for any instructions not visible on the public page.

## OpenAI Codex documentation used for evidence practice

2. [OpenAI — Prompting Codex](https://learn.chatgpt.com/docs/prompting) — recommends prompts that state intended behavior, relevant code/reproduction context, constraints and verification. This pack preserves the prompts and maps them to outcomes and tests.
3. [OpenAI Developers — Run long-horizon tasks with Codex](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex) — describes an iterative loop of planning, editing, tool execution/tests, observing results, repairing failures, updating documentation/state and repeating. The session timeline and validation ledger use this lifecycle structure.
4. [OpenAI — Best practices](https://learn.chatgpt.com/guides/best-practices) — recommends goal, context, constraints and explicit “done when” conditions. This is reflected in the prompt register and acceptance evidence.
5. [OpenAI Help Center — Using Codex with your ChatGPT plan](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) — general product guidance on Codex access; not used as proof of this participant's usage telemetry.

## Evidence methods

This pack combines:

- Prompt provenance: exact prompt artifacts plus SHA-256 checksums.
- Decision records: concise rationale stated by Codex, not hidden reasoning.
- Change narrative: reported file/module-level changes and why they were made.
- Validation ledger: exact commands and results as reported, with failures/unverified checks retained.
- Requirements traceability: LLD FR/CT mapping and explicit gaps.
- Integrity metadata: source document fingerprints and pack manifest.

No external source is used to assert that GeeksforGeeks requires this exact folder structure. It is a transparent, auditable recommendation.
