# ADR 0004: Bounded migration classification

- **Status:** Accepted
- **Context:** The LLD requires database migration changes to contribute to review risk while explicitly refusing SQL dialect semantics, execution, and data-loss proof. The previous engine emitted a flat medium finding with a fixed +5 contribution.
- **Decision:**
  - Classification is a bounded, syntax-aware scan of at most 128 KiB per changed migration file, with comments and quoted string bodies removed before matching.
  - An unambiguous `DROP TABLE|COLUMN|SCHEMA|DATABASE|INDEX|CONSTRAINT|VIEW` or `TRUNCATE` is `DESTRUCTIVE` and contributes +20 (HIGH, CONFIRMED).
  - `ALTER COLUMN TYPE`, `SET NOT NULL`, `RENAME`, `ADD ... NOT NULL` without a default, and `DROP CONSTRAINT` are `UNCERTAIN` and contribute +8 (MEDIUM, PROBABLE).
  - Any other migration change remains `NONE` and contributes +5 as a migration review item, not as a `CONFIGURATION_CHANGE`.
  - Every classification is disclosed in change limitations; nothing is executed and no compatibility or data-loss claim is made.
- **Consequences:** Destructive SQL is visible in the risk index and review findings without pretending to understand dialect, data, or rollout order. An ambiguous statement is never reported as `CONFIRMED` destructive evidence.
