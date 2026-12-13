# Working-tree provenance record (13 December 2026 closeout)

Participant decision: leave the remediation working tree uncommitted and record its provenance instead of committing or stashing. This supersedes the 11 December snapshot.

| Item | Value |
|---|---|
| HEAD | `448a2527fa18719dd1d3912f4629658939931f18` |
| Branch | `main` (equal to `origin/main` at session start) |
| Dirty paths | 123 |
| Untracked files | 69 (the untracked manifest below excludes this record itself) |
| Tracked diff SHA-256 (`git diff HEAD --binary`) | `645fcc441c6d9e9d20c8ff008d2d38bc11714f3d4363e761370849c092cbd41f` |
| Tracked diff bytes | 1,075,601 |
| Untracked manifest SHA-256 (path + per-file SHA-256) | `80edf99d5556da66657eb81b521528dbb2b1156bcbc8f26434a1eec4a7d279d7` |

The manifest digest covers `git ls-files --others --exclude-standard` sorted by Git, one `path<TAB>sha256` line per file, with a trailing newline when non-empty. This record file is excluded so the hash is not self-referential; the raw untracked count including it is 68. Nothing was staged, committed, pushed, stashed, tagged, deployed, published, released or used to create a PR.

This snapshot is intentionally excluded from `MANIFEST.sha256` because it describes the same working tree that contains it; any edit invalidates the numbers. Recompute after further edits. The tracked diff includes the tracked `action/dist` and CLI bundle rebuilds; the untracked list includes the new routed UI modules, tests, ADRs and evidence files.
