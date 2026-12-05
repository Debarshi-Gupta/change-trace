# ADR 0001: Static-first shared analysis engine

- **Status:** Accepted
- **Context:** The LLD requires anonymous bounded public PR analysis without hosted analysis compute or source retention, plus CLI/Action reuse.
- **Decision:** Keep analysis in a runtime-neutral TypeScript core. The browser and Node runtimes provide adapters for GitHub, archives, clocks, and cancellation. The archive Worker only streams a fixed allowlisted GitHub archive route.
- **Consequences:** Browser limits are stricter than local limits; every report must disclose incomplete or unsupported analysis. No deployment is part of this implementation.
